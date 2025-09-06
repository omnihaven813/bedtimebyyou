import path from "node:path";
import express, { type Request, Response, NextFunction } from "express";
import { Pool } from "pg";
import jwt from "jsonwebtoken";
import session from "express-session";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";
import cors from "cors";
import pino from "pino";
import pinoHttp from "pino-http";
import pgSession from "connect-pg-simple";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { initEmail } from "../lib/email";
import { stripe } from "../lib/stripe";
import type Stripe from 'stripe';
import { startWorkers } from "./worker";
import { stripeWebhook } from "./stripeWebhook";
import { db } from "./db";
import stripeWebhookRouter from "./routes/stripeWebhook";
import { assertEnv } from "./lib/requiredEnv";

console.log("🚀 Starting Bedtime by You server...");
console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
console.log(`🔧 Node version: ${process.version}`);

// Validate required environment variables
console.log("✅ Validating required environment variables...");
assertEnv();
console.log("✅ Environment validation complete");

// Dev routes control
const DEV_ENABLED = process.env.NODE_ENV !== "production" && process.env.ENABLE_DEV_ROUTES !== "false";
console.log(`🔒 Dev routes: ${DEV_ENABLED ? 'ENABLED' : 'DISABLED'}`);

// Startup sanity check for configurations
console.log("🔍 Checking optional integrations...");

// Stripe configuration
if (!process.env.STRIPE_SECRET_KEY?.startsWith("sk_")) {
  console.warn("⚠️ STRIPE_SECRET_KEY missing or not a secret (sk_...)");
} else {
  console.log("✅ Stripe configuration detected");
}

// Supabase integration check
if (!process.env.SUPABASE_URL) {
  console.log("⚠️ Supabase not configured - running without auth provider integration");
} else {
  console.log("✅ Supabase configuration detected");
}

// Webhook secret check
if (!process.env.STRIPE_WEBHOOK_SECRET) {
  console.warn("⚠️ STRIPE_WEBHOOK_SECRET not set - webhook signature verification disabled");
} else {
  console.log("✅ Stripe webhook secret configured");
}

// Object storage check
if (!process.env.PRIVATE_OBJECT_DIR && !process.env.PUBLIC_OBJECT_SEARCH_PATHS) {
  console.warn("⚠️ Object storage not configured - file upload features will be limited");
} else {
  console.log("✅ Object storage configuration detected");
}

console.log("🌐 Creating Express app...");
const app = express();

console.log("🗄️ Initializing database pool...");
const dbPool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });

// Mount health endpoints FIRST - before any middleware that could cause delays
console.log("❤️ Mounting health check endpoints (before middleware)...");
import healthRouter from "./routes/health";
app.use(healthRouter);

async function ensureTables() {
  try {
    console.log("📊 Ensuring database tables exist...");
    await dbPool.query('create table if not exists users (email text primary key, created_at timestamptz default now())');
    await dbPool.query('create table if not exists orders (id text primary key, email text not null, created_at timestamptz default now())');
    console.log("✅ Database tables verified");
  } catch (e: any) { 
    console.warn("⚠️ Database table creation error:", e.message); 
  }
}
ensureTables();

const COOKIE_NAME = "bbysess";
function setUserSession(res: express.Response, email: string) {
  const token = jwt.sign({ sub: email, email }, process.env.SESSION_SECRET!, { expiresIn: "30d" });
  res.cookie(COOKIE_NAME, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/" });
}
function getUserSession(req: express.Request): { sub: string; email: string } | null {
  const t = (req.cookies && req.cookies[COOKIE_NAME]) || null;
  if (!t) return null;
  try { return jwt.verify(t, process.env.SESSION_SECRET!) as { sub: string; email: string }; } catch { return null; }
}


// Set up structured logging
console.log("📝 Setting up structured logging...");
const logger = pino({ level: process.env.LOG_LEVEL || "info" });
app.use(pinoHttp({ logger }));

// Trust proxy for secure cookies behind reverse proxy
console.log("🔗 Configuring proxy trust...");
app.set("trust proxy", 1);

// CORS configuration
console.log("🌐 Setting up CORS...");
app.use(cors({ 
  origin: [/bedtimebyyou\.com$/, /localhost:\d+$/], 
  credentials: true 
}));

// Security and performance middleware
console.log("🛡️ Setting up security middleware...");
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());

// Rate limiting for API routes
console.log("⏱️ Setting up rate limiting...");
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
    pool: dbPool,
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
  console.log("🎯 Initializing server mode...");
  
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
  
  // Health routes already mounted at the top before middleware
  app.use(stripeWebhookRouter);
  
  // Import and mount order routes
  const { default: orderRoutes } = await import("./routes/orders");
  app.use(orderRoutes);
  
  // Import and mount Stripe mock routes (dev only)
  if (DEV_ENABLED) {
    const { default: stripeMockRouter } = await import("./routes/stripeMock");
    app.use(stripeMockRouter);
  }
  
  // Import and mount ElevenLabs dev routes (dev only)
  if (DEV_ENABLED) {
    const { default: elevenDev } = await import("./routes/elevenDev");
    app.use(elevenDev);
  }
  
  // DEV-ONLY: ElevenLabs sanity check
  if (DEV_ENABLED) {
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
  }
  
  const server = await registerRoutes(app);

  // 404 handler
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith("/api")) {
      return res.status(404).json({ error: "Not found" });
    }
    // Will be handled by SPA fallback below
    next();
  });

  // 500 error handler
  app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    logger.error({ err, path: req.path }, "❌ Unhandled error");
    if (req.path.startsWith("/api")) {
      return res.status(500).json({ error: "Server error" });
    }
    return res.status(500).send("Something went wrong.");
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    // Static serving for SPA build
    const clientDist = path.join(process.cwd(), "dist", "public");
    console.log(`📁 Static assets path: ${clientDist}`);
    console.log(`✅ SPA fallback: ACTIVE`);
    // --- AUTOLOGIN_POSTCHECKOUT: set session from Stripe session_id ---
app.get('/post-checkout', async (req, res, next) => {
  const sid = req.query.session_id;
  if (!sid) return next();
  try {
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    const sess = await stripe.checkout.sessions.retrieve(String(sid));
    const email = (sess.customer_details && sess.customer_details.email) || sess.customer_email;
    if (email) {
      await dbPool.query('insert into users(email) values($1) on conflict (email) do nothing', [email]);
      await dbPool.query('insert into orders(id, email) values($1, $2) on conflict (id) do nothing', [String(sid), email]);
      setUserSession(res, email);
    }
  } catch (e: any) {
    console.warn("post-checkout autologin error:", e.message);
  }
  return next();
});
// --- END AUTOLOGIN_POSTCHECKOUT ---
app.use(express.static(clientDist, { maxAge: "30d", etag: true }));
    
    // SPA fallback — after ALL API routes
    
// --- autologin endpoints (must be before SPA/static fallback) ---
app.get('/api/me', (req, res) => {
  const u = getUserSession(req);
  if (!u) return res.status(401).json({ ok: false });
  res.json({ ok: true, email: u.email });
});
app.get('/api/autologin', async (req, res) => {
  const sid = String(req.query.session_id || '');
  if (!sid) return res.status(400).json({ ok:false, error:'missing session_id' });
  try {
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    const sess = await stripe.checkout.sessions.retrieve(sid);
    const email = (sess.customer_details && sess.customer_details.email) || sess.customer_email;
    if (!email) return res.status(400).json({ ok:false, error:'no email on session' });
    await dbPool.query('insert into users(email) values($1) on conflict (email) do nothing', [email]);
    await dbPool.query('insert into orders(id, email) values($1, $2) on conflict (id) do nothing', [sid, email]);
    setUserSession(res, email);
    return res.json({ ok:true, email });
  } catch (e: any) {
    return res.status(500).json({ ok:false, error:String(e.message || e) });
  }
});
// --- end autologin endpoints ---
app.get("*", (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith("/api")) return next();
      return res.sendFile(path.join(clientDist, "index.html"));
    });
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
    console.log(`🚀 Server started on PORT ${port}`);
    console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔒 Dev routes: ${DEV_ENABLED ? 'ENABLED' : 'DISABLED'}`);
    logger.info({ 
      env: process.env.NODE_ENV, 
      devRoutes: DEV_ENABLED,
      port 
    }, "🚀 Boot complete");
    log(`serving on port ${port}`);
  });
})();
