import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";
import pgSession from "connect-pg-simple";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { initEmail } from "../lib/email";
import stripe from "../lib/stripe";
import type Stripe from 'stripe';
import { startWorkers } from "./worker";
import { stripeWebhook } from "./stripeWebhook";
import { db, pool } from "./db";
import healthRouter from "./routes/health";
import stripeWebhookRouter from "./routes/stripeWebhook";

// Startup sanity check for Stripe configuration
if (!process.env.STRIPE_SECRET_KEY?.startsWith("sk_")) {
  console.warn("WARN: STRIPE_SECRET_KEY missing or not a secret (sk_...)");
}

// Supabase integration check
if (!process.env.SUPABASE_URL) {
  console.log("Supabase not configured - running without auth provider integration");
}

// Webhook secret check
if (!process.env.STRIPE_WEBHOOK_SECRET) {
  console.warn("Warning: STRIPE_WEBHOOK_SECRET not set - webhook signature verification disabled");
}

const app = express();

// Trust proxy for secure cookies behind reverse proxy
app.set("trust proxy", 1);

// Security and performance middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());

// Rate limiting for API routes
const apiLimiter = rateLimit({ 
  windowMs: 60_000, 
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api", apiLimiter);

// Mount Stripe webhook BEFORE express.json() for raw body access  
app.use("/api/stripe/webhook", express.raw({ type: "application/json" }));
app.use(stripeWebhook);

// Debug endpoint for webhook configuration
app.get("/debug/stripe", (_req, res) => {
  res.json({
    hasWebhookSecret: !!process.env.STRIPE_WEBHOOK_SECRET,
  });
});

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// Production-safe PostgreSQL session store
const PgSession = pgSession(session);

// Session configuration with PostgreSQL store and secure cookies
app.use(session({
  name: "sess",
  secret: process.env.SESSION_SECRET || "change-me-in-env",
  resave: false,
  saveUninitialized: false,
  store: new PgSession({
    pool,
    tableName: "user_sessions",
    createTableIfMissing: true
  }),
  cookie: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 24 * 30
  }
}));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // Check if we should run in worker mode
  if (process.env.WORKER === '1' || process.env.WORKER === 'true') {
    console.log('🔧 Starting in WORKER mode...');
    await startWorkers();
    return; // Don't start web server in worker mode
  }
  
  // Normal web server mode
  console.log('🌐 Starting in WEB mode...');
  
  // Start workers in development mode for story processing
  if (app.get("env") === "development") {
    console.log('🔧 Starting workers in development mode...');
    await startWorkers();
  }
  
  // Initialize email service
  initEmail();
  
  // Add health routes
  app.use(healthRouter);
  app.use(stripeWebhookRouter);
  
  // Import and mount order routes
  const { default: orderRoutes } = await import("./routes/orders");
  app.use(orderRoutes);
  
  // DEV-ONLY: ElevenLabs sanity check
  app.get("/dev/tts-check", async (_req, res) => {
    try {
      const { narrateStory } = await import("./services/narration");
      const { listVoices } = await import("./lib/eleven");
      
      // First check if we can list voices (API key validation)
      const voices = await listVoices();
      console.log(`Found ${voices.length} ElevenLabs voices`);
      
      // Use first available voice as fallback
      const fallbackVoiceId = voices[0]?.voice_id;
      if (!fallbackVoiceId) {
        throw new Error("No voices available in ElevenLabs account");
      }
      
      const ssml = `<speak>
        <p><emphasis level="moderate">Tonight</emphasis>, a tiny hero tiptoed into the moonlight.</p>
        <p><break time="400ms"/>They whispered, <prosody rate="90%">we've got this.</prosody></p>
      </speak>`;
      
      const out = await narrateStory({ ssml, voiceId: fallbackVoiceId });
      res.setHeader("Content-Type", out?.mime || "audio/mpeg");
      return res.send(out?.data || Buffer.alloc(0));
    } catch (e: any) {
      return res.status(500).send(e.message);
    }
  });

  // DEV-ONLY: List available voices
  app.get("/dev/voices", async (_req, res) => {
    try {
      const { listVoices } = await import("./lib/eleven");
      const voices = await listVoices();
      res.json({
        count: voices.length,
        voices: voices.map((v: any) => ({
          id: v.voice_id,
          name: v.name,
          category: v.category,
          preview_url: v.preview_url
        }))
      });
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });
  
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
