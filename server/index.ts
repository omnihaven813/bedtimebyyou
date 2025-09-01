import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import cookieParser from "cookie-parser";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { initEmail } from "../lib/email";
import stripe from "../lib/stripe";
import type Stripe from 'stripe';
import { startWorkers } from "./worker";
import { stripeWebhook } from "./stripeWebhook";
import MemoryStore from "memorystore";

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

// Mount Stripe webhook BEFORE express.json() for raw body access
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

// Configure memory session store with TTL (better than default MemoryStore)
const memorySessionStore = MemoryStore(session);

// Session configuration with secure cookies and improved memory store
app.use(session({
  name: "sess",
  secret: process.env.SESSION_SECRET || 'bedtime-by-you-secret-key-development',
  resave: false,
  saveUninitialized: true, // Save uninitialized sessions to persist customer ID
  store: new memorySessionStore({
    checkPeriod: 86400000, // Cleanup expired sessions every 24 hours
    ttl: 1000 * 60 * 60 * 24 * 30, // 30 days TTL
  }),
  cookie: {
    secure: process.env.NODE_ENV === 'production', // Only secure in production
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 1000 * 60 * 60 * 24 * 30 // 30 days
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
