import express from "express";

const router = express.Router();

router.get("/api/health", (_req, res) => res.json({ ok: true, ts: Date.now() }));
router.get("/healthz", (_req, res) => res.status(200).send("ok"));

export default router;