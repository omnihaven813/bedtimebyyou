// server/routes/elevenDev.ts
import express from "express";
import { listVoices } from "../lib/eleven";
const router = express.Router();

// DEV-ONLY: list voices (remove before prod)
router.get("/dev/voices", async (_req, res) => {
  try {
    const v = await listVoices();
    res.json({ count: v.length, voices: v.map((x:any)=>({ id:x.voice_id, name:x.name })) });
  } catch (e:any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;