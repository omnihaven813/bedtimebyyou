import express from "express";
import { checkDatabaseHealth } from "../lib/dbHealth";

const router = express.Router();

// Immediate readiness check for deployment health probes - responds instantly
router.get("/readiness", (_req, res) => {
  res.status(200).type('text/plain').send('ready');
});

// Simple health check for deployment - minimal response
router.get("/healthz", (_req, res) => {
  res.status(200).type('text/plain').send('ok');
});

// Detailed health check with database status - may be slower
router.get("/api/health", async (_req, res) => {
  try {
    const dbHealth = await checkDatabaseHealth();
    
    res.json({
      ok: dbHealth.healthy,
      ts: Date.now(),
      database: dbHealth.healthy ? "healthy" : "unhealthy",
      service: "bedtimebyyou",
      environment: process.env.NODE_ENV || "development",
      ...(dbHealth.error && { error: dbHealth.error })
    });
  } catch (error: any) {
    res.status(500).json({
      ok: false,
      ts: Date.now(),
      database: "unhealthy",
      service: "bedtimebyyou",
      environment: process.env.NODE_ENV || "development",
      error: error.message || "Health check failed"
    });
  }
});

export default router;