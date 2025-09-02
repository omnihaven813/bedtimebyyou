// server/lib/eleven.ts (hardened)
import axios from "axios";
import { appConfig } from "../lib/config";

const ELEVEN_API = "https://api.elevenlabs.io/v1";

function getKey() {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY missing");
  return key;
}

function headers() {
  return { "xi-api-key": getKey(), "Content-Type": "application/json" };
}

export async function listVoices() {
  const url = `${ELEVEN_API}/voices`;
  const res = await axios.get(url, { headers: headers() });
  return res.data?.voices || [];
}

type TTSOptions = {
  text: string;
  voiceId?: string;
  modelId?: string;
  stability?: number;
  similarityBoost?: number;
  style?: number;
  useSSML?: boolean;
};

export async function synthesizeTTS(opts: TTSOptions): Promise<Buffer> {
  const voiceId =
    opts.voiceId ||
    appConfig.narration?.default_voice_id ||
    process.env.ELEVENLABS_DEFAULT_VOICE_ID;

  if (!voiceId) {
    throw new Error(
      "No ElevenLabs voiceId provided. Set appConfig.narration.default_voice_id or ELEVENLABS_DEFAULT_VOICE_ID."
    );
  }

  const modelId = opts.modelId || appConfig.narration?.default_model || "eleven_multilingual_v2";
  const body: any = {
    model_id: modelId,
    text: opts.text,
    voice_settings: {
      stability: opts.stability ?? appConfig.narration?.stability ?? 0.45,
      similarity_boost: opts.similarityBoost ?? appConfig.narration?.similarityBoost ?? 0.75,
      style: opts.style ?? appConfig.narration?.style ?? 0.25
    }
  };
  if (opts.useSSML) {
    body.input_text_format = "ssml";
    body.apply_text_normalization = "none";
  }

  const url = `${ELEVEN_API}/text-to-speech/${voiceId}/stream`;
  try {
    const res = await axios.post(url, body, { headers: headers(), responseType: "arraybuffer" });
    const buf = Buffer.from(res.data);
    if (!buf || buf.length < 2048) {
      throw new Error(`ElevenLabs returned tiny payload: ${buf?.length || 0} bytes`);
    }
    return buf;
  } catch (err: any) {
    const code = err?.response?.status;
    const msg = err?.response?.data?.message || err.message;
    // surface the likely causes explicitly
    throw new Error(`ElevenLabs TTS failed (${code || "no-status"}): ${msg}. 
Check ELEVENLABS_API_KEY, voiceId validity, and model access.`);
  }
}