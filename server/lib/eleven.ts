import axios from "axios";
import { appConfig } from "../lib/config";

const ELEVEN_API = "https://api.elevenlabs.io/v1";

function headers() {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY missing");
  return { "xi-api-key": key, "Content-Type": "application/json" };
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
  const voiceId = opts.voiceId || appConfig.narration.default_voice_id || process.env.ELEVENLABS_DEFAULT_VOICE_ID;
  const modelId = opts.modelId || appConfig.narration.default_model;

  const body: any = {
    model_id: modelId,
    text: opts.text,
    voice_settings: {
      stability: opts.stability ?? appConfig.narration.stability,
      similarity_boost: opts.similarityBoost ?? appConfig.narration.similarityBoost,
      style: opts.style ?? appConfig.narration.style
    }
  };

  if (opts.useSSML) {
    body.input_text_format = "ssml";
    body.apply_text_normalization = "none";
  }

  const url = `${ELEVEN_API}/text-to-speech/${voiceId}/stream`;
  const res = await axios.post(url, body, { 
    headers: headers(), 
    responseType: "arraybuffer" 
  });
  return Buffer.from(res.data);
}