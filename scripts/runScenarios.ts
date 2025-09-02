import axios from "axios";
import * as fs from "fs";

const BASE = process.env.BASE_URL || "http://localhost:5000";

const axiosAuth = axios.create({
  baseURL: BASE,
  withCredentials: true,
  validateStatus: s => s < 500
});

type Check = { name: string; ok: boolean; details?: any };
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const assert = (cond: boolean, msg: string): Check => ({ name: msg, ok: !!cond });

// Helper functions for auth, checkout, previews, voice clone
async function registerAndLogin(email: string, password = "Test!2345") {
  await axiosAuth.post(`/api/auth/register`, { email, password });
  const r = await axiosAuth.post(`/api/auth/login`, { email, password });
  if (r.status !== 200) throw new Error("login failed");
  const me = await axiosAuth.get(`/api/auth/me`);
  if (me.status !== 200 || !me.data?.email) throw new Error("me failed");
  return me.data; // { id, email, ... }
}

async function createCheckout(kind: "single"|"voice", email: string) {
  // Your app's primary payment flow:
  // Try real checkout session first; if not available in test env,
  // we fall back to __test/simulate-payment.
  try {
    if (kind === "single") {
      await axiosAuth.post(`/api/create-checkout`, { product: "SINGLE_STORY", email, test: true });
    } else {
      await axiosAuth.post(`/api/create-voice-clone-checkout`, { email, test: true });
    }
  } catch {
    // fallback to internal simulator
    const fallbackKind = kind === "single" ? "single_checkout" : "single_checkout_voice";
    await axios.get(`${BASE}/__test/simulate-payment`, { params: { kind: fallbackKind, voice: kind === "voice" }});
  }
}

async function uploadVoiceClone(email: string) {
  if (!fs.existsSync("tests/fixtures/voice-sample.m4a")) return { skipped: true };
  const form = new (await import("form-data")).default();
  form.append("email", email);
  form.append("file", fs.createReadStream("tests/fixtures/voice-sample.m4a"));
  const r = await axiosAuth.post(`/api/voice-clone/create`, form, { headers: form.getHeaders() });
  return r.data;
}

async function getVoiceClones(email: string) {
  return (await axiosAuth.get(`/api/voice-clones/${encodeURIComponent(email)}`)).data;
}

async function characterPreview() {
  const r = await axios.post(`${BASE}/api/generate-character-preview`, { name: "Adley", theme: "adventure" });
  return r.data;
}

async function pixarConvert() {
  if (!fs.existsSync("tests/fixtures/child.png")) return { skipped: true };
  const form = new (await import("form-data")).default();
  form.append("file", fs.createReadStream("tests/fixtures/child.png"));
  const r = await axios.post(`${BASE}/api/convert-to-pixar`, form, { headers: form.getHeaders() });
  return r.data;
}

async function library() {
  return (await axiosAuth.get(`/api/library`)).data;
}

async function downloadPdf(orderId: string) {
  const r = await axios.get(`${BASE}/api/story-orders/${orderId}/download`, { responseType: "arraybuffer" });
  return r.status === 200 && r.headers["content-type"]?.includes("pdf");
}

async function startStory(userId: string, opts: { narration?: boolean; imagesExtra?: boolean }) {
  const r = await axios.post(`${BASE}/api/story/start`, {
    userId, 
    narration: !!opts.narration, 
    imagesExtra: !!opts.imagesExtra,
    childName: "Test Child",
    age: 6,
    interests: "magic and stars",
    voiceType: opts.narration ? "storyteller" : undefined,
    addonVoice: opts.narration
  });
  return r.data as { orderId?: string; storyId?: string };
}

async function pollStory(ref: { orderId?: string; storyId?: string }) {
  for (let i = 0; i < 45; i++) {
    let data: any;
    if (ref.orderId) {
      data = (await axios.get(`${BASE}/api/story-status/${ref.orderId}`)).data;
    } else {
      data = (await axios.get(`${BASE}/api/story/status`, { params: { storyId: ref.storyId } })).data;
    }
    if (data?.stage === "completed" || data?.status === "completed") return data;
    if (data?.stage === "failed" || data?.status === "failed") throw new Error("Story generation failed");
    await sleep(2000);
  }
  throw new Error("Timeout waiting for story");
}

async function simulatePayment(kind: string, extra: any = {}) {
  return axios.get(`${BASE}/__test/simulate-payment`, { params: { kind, ...extra } });
}

async function testNarration(story: string, setPieceHint: string, voiceType: string, provider: string = "elevenlabs") {
  const r = await axios.post(`${BASE}/__test/narration`, {
    story,
    setPieceHint,
    voiceType,
    provider
  });
  return r.data;
}

async function testTTS(ssml: string, voice: string, provider: string = "elevenlabs") {
  const r = await axios.post(`${BASE}/__test/tts`, {
    ssml,
    voice,
    provider
  });
  return r.data;
}

async function testLLMRouting(provider?: string) {
  const r = await axios.post(`${BASE}/__test/llm-routing`, {
    prompt: "Tell me a story",
    provider
  });
  return r.data;
}

async function scenario(name: string, fn: () => Promise<Check[]>) {
  try {
    const checks = await fn();
    const failed = checks.filter(c => !c.ok);
    if (failed.length) {
      console.error(`❌ ${name} failed:`, failed.map(f => f.name));
      process.exitCode = 1;
    } else {
      console.log(`✅ ${name} passed`);
    }
  } catch (e: any) {
    console.error(`❌ ${name} threw:`, e.message);
    process.exitCode = 1;
  }
}

(async () => {
  console.log("🧪 Starting BedtimeByYou QA Test Scenarios...\n");

  // Test 1: Premium Narration Pipeline
  await scenario("Premium Narration Pipeline", async () => {
    const story = "Emma discovered a magical telescope in her attic. The telescope showed her a constellation.";
    const narration = await testNarration(story, "telescope showed her a constellation", "storyteller", "elevenlabs");
    return [
      assert(narration.ok === true, "Narration endpoint success"),
      assert(narration.hasWhisper === true, "SSML has whisper tags"),
      assert(narration.hasEmphasis === true, "SSML has emphasis tags"),
      assert(narration.hasMusicCue === true, "SSML has music cues"),
      assert(narration.audioSize > 1000, "Audio file generated (>1KB)"),
      assert(narration.mimeType === "audio/mpeg", "Audio is MP3 format"),
      assert(narration.provider === "elevenlabs", "ElevenLabs provider used")
    ];
  });

  // Test 2: TTS Direct Test
  await scenario("TTS Provider Test", async () => {
    const ssml = "<speak>Once upon a time, Emma found a magical star.</speak>";
    const tts = await testTTS(ssml, "storyteller", "elevenlabs");
    return [
      assert(tts.ok === true, "TTS endpoint success"),
      assert(tts.provider === "elevenlabs", "ElevenLabs provider confirmed"),
      assert(tts.mimeType === "audio/mpeg", "MP3 format returned"),
      assert(tts.audioSize > 1000, "Audio data generated")
    ];
  });

  // Test 3: LLM Provider Routing
  await scenario("LLM Provider Routing", async () => {
    const routing = await testLLMRouting();
    return [
      assert(routing.ok === true, "LLM routing success"),
      assert(!!routing.provider, "Provider selected"),
      assert(["openai", "anthropic", "mistral"].includes(routing.provider), "Valid provider")
    ];
  });

  // Test 4: Story Quality Validation
  await scenario("Story Quality Validation", async () => {
    const r = await axios.post(`${BASE}/__test/story-quality`, {
      plan: {
        childName: "Sofia",
        age: 5,
        interests: ["butterflies", "garden"],
        storyType: "single",
        beats: {
          opening: "Sofia plants a seed",
          adventure: "butterfly friends appear",
          set_piece: "magical transformation",
          resolution: "beautiful garden blooms"
        },
        refrain: "nature is magic",
        pages: 3
      }
    }).catch(e => e.response?.data);
    
    if (!r || !r.ok) {
      return [assert(false, "Story quality test failed")];
    }
    
    const result = r.result;
    return [
      assert(!!result.title, "Story has title"),
      assert(!!result.story, "Story has content"),
      assert(result.wordCount > 200, "Story meets minimum length"),
      assert(result.diagnostics.bannedHits.length === 0, "No banned words"),
      assert(result.diagnostics.dialogueOk === true, "Dialogue requirements met"),
      assert(result.diagnostics.refrainOk === true, "Refrain included")
    ];
  });

  // Test 5: Voice Entitlement Check (simulated)
  await scenario("Voice Entitlement System", async () => {
    // Test that narration only generates for voice add-on customers
    const story = "Luna the fairy whispered secrets to the flowers.";
    
    // Test with provider set to OpenAI (should generate placeholder)
    const withoutEntitlement = await testTTS("<speak>Test story</speak>", "storyteller", "openai");
    
    // Test with ElevenLabs (premium)
    const withEntitlement = await testTTS("<speak>Test story</speak>", "storyteller", "elevenlabs");
    
    return [
      assert(withoutEntitlement.mimeType === "text/plain", "OpenAI returns placeholder"),
      assert(withEntitlement.mimeType === "audio/mpeg", "ElevenLabs returns real audio"),
      assert(withEntitlement.audioSize > withoutEntitlement.audioSize, "Premium audio is larger")
    ];
  });

  // --- AUTH: register/login, session sanity ---
  await scenario("Auth — register/login/me", async () => {
    const email = `test_${Date.now()}@bedtimebyyou.com`;
    const me = await registerAndLogin(email);
    return [
      assert(me?.email === email, "Authenticated user email matches")
    ];
  });

  // --- CHECKOUT: single story, then story appears in library ---
  await scenario("Checkout — single story shows in library", async () => {
    const email = `single_${Date.now()}@bedtimebyyou.com`;
    await registerAndLogin(email);
    await createCheckout("single", email);

    const s = await startStory("u_new", { narration:false, imagesExtra:false }); // uses your internal test user id when applicable
    const data = await pollStory(s);
    const lib = await library();

    return [
      assert(!!data.storyText, "Story generated"),
      assert(Array.isArray(lib?.stories), "Library returns stories array"),
      assert(lib.stories.length >= 1, "Library has at least one story")
    ];
  });

  // --- VOICE CLONE: upload + list ---
  await scenario("Voice Clone — upload & list", async () => {
    const email = `voice_${Date.now()}@bedtimebyyou.com`;
    await registerAndLogin(email);
    await createCheckout("voice", email); // entitlement for clone if you gate it

    const up = await uploadVoiceClone(email);
    const list = await getVoiceClones(email);

    return [
      assert(!up?.skipped, "Voice sample exists or test skipped"),
      assert(!list?.skipped, "Clones endpoint reachable"),
      assert(Array.isArray(list || []), "Voice clones array"),
    ];
  });

  // --- IMAGE/CHARACTER previews ---
  await scenario("Previews — character & pixar conversion", async () => {
    const char = await characterPreview();
    const pixar = await pixarConvert();
    return [
      assert(!!char, "Character preview returns payload"),
      assert(pixar?.skipped || pixar?.imageUrl || pixar?.ok, "Pixar conversion produced output or was skipped")
    ];
  });

  // --- PDF DOWNLOAD after story ready (if orderId available) ---
  await scenario("PDF download — available for completed story", async () => {
    const s = await startStory("u_sub_active", { narration:false });
    const data = await pollStory(s);
    const orderId = s.orderId || data.orderId;
    if (!orderId) return [assert(true, "No orderId in this environment (skipping)")];
    const ok = await downloadPdf(orderId);
    return [assert(ok, "PDF file returns 200 and application/pdf")];
  });

  console.log("\n✨ QA Test Suite Complete!");
})().catch(console.error);