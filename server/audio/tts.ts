// server/audio/tts.ts
// Provider-agnostic TTS. Implement one or more backends; choose via env.

export type TtsInput = { ssml: string; voice?: string };
export type TtsResult = { audioBuffer: Buffer; mimeType: string };

export async function synthesizeTTS(input: TtsInput): Promise<TtsResult> {
  const provider = (process.env.TTS_PROVIDER || "openai").toLowerCase();

  if (provider === "openai") {
    // Example OpenAI TTS (replace with actual SDK if desired)
    // Here we just return SSML as a placeholder Buffer to avoid breaking builds.
    // TODO: integrate real provider (OpenAI TTS, Azure, ElevenLabs, Polly, etc.)
    return {
      audioBuffer: Buffer.from(`SSML_PLACEHOLDER\n${input.ssml}`, "utf8"),
      mimeType: "text/plain"
    };
  }

  if (provider === "azure") {
    // TODO: Add Azure Cognitive Services TTS call here.
    throw new Error("Azure TTS not implemented");
  }

  if (provider === "elevenlabs") {
    const voiceId = getElevenLabsVoiceId(input.voice || "warm_parent");
    
    // Use SSML for professional prosody control, but clean for ElevenLabs
    const cleanText = input.ssml.replace(/<[^>]+>/g, ''); // Strip SSML tags for ElevenLabs
    
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: {
        "Accept": "audio/mpeg",
        "xi-api-key": process.env.ELEVENLABS_API_KEY || "",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        text: cleanText,
        model_id: "eleven_multilingual_v2", // High-quality model
        voice_settings: {
          stability: 0.6,        // Consistent voice
          similarity_boost: 0.8, // Voice cloning accuracy
          style: 0.2,           // Subtle emotional expression
          use_speaker_boost: true
        }
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`ElevenLabs TTS failed (${response.status}): ${errorText}`);
    }
    
    const audioBuffer = Buffer.from(await response.arrayBuffer());
    console.log(`[ElevenLabs TTS] Generated ${audioBuffer.length} bytes with voice ${voiceId}`);
    
    return { audioBuffer, mimeType: "audio/mpeg" };
  }

  if (provider === "polly") {
    // TODO: Add AWS Polly call.
    throw new Error("Polly TTS not implemented");
  }

  throw new Error(`Unknown TTS_PROVIDER: ${provider}`);
}

/**
 * Map logical voice names to ElevenLabs voice IDs
 * Premium voices for bedtime stories
 */
function getElevenLabsVoiceId(voice?: string): string {
  const voiceMap: Record<string, string> = {
    // Premium narrator voices
    "warm_parent": "21m00Tcm4TlvDq8ikWAM",     // Rachel - warm, motherly
    "storyteller": "AZnzlk1XvdvUeBnXmlld",     // Domi - expressive storyteller  
    "gentle_male": "VR6AewLTigWG4xSOukaG",     // Josh - calm, fatherly
    "british_narrator": "Xb7hH8MSUJpSbSDYk0k2", // Alice - British accent
    "child_friendly": "21m00Tcm4TlvDq8ikWAM",   // Rachel - child-appropriate
    
    // Character voices (for different story characters)
    "wizard": "pNInz6obpgDQGcFmaJgB",          // Adam - wise character
    "fairy": "EXAVITQu4vr4xnSDxMaL",          // Bella - magical character
    "hero": "VR6AewLTigWG4xSOukaG",           // Josh - brave character
    
    // Fallback voices
    "professional": "21m00Tcm4TlvDq8ikWAM",    // Rachel
    "alloy": "21m00Tcm4TlvDq8ikWAM",          // Map OpenAI voice to ElevenLabs
    "nova": "EXAVITQu4vr4xnSDxMaL",           // Map to Bella
    "onyx": "VR6AewLTigWG4xSOukaG"            // Map to Josh
  };
  
  return voiceMap[voice || "warm_parent"] || voiceMap["warm_parent"];
}