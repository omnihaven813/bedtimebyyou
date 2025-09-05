import express from "express";
import { checkDatabaseHealth } from "../lib/dbHealth";

const router = express.Router();

router.get("/api/health", async (_req, res) => {
  const dbHealth = await checkDatabaseHealth();
  
  res.json({
    ok: dbHealth.healthy,
    ts: Date.now(),
    database: dbHealth.healthy ? "healthy" : "unhealthy",
    ...(dbHealth.error && { error: dbHealth.error })
  });
});

router.get("/healthz", (_req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "bedtimebyyou",
    environment: process.env.NODE_ENV || "development"
  });
});

export default router;