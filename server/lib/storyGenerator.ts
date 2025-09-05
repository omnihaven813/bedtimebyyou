// server/lib/storyGenerator.ts
import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

/**
 * Strong system prompt: structure, length, dialogue, show-don't-tell, and pronoun rules.
 */
const STORY_SYSTEM_PROMPT = `
You are a world-class children's bedtime storyteller.

Rules:
- Always use the child's name with the correct singular pronouns. If gender is "boy", use he/him; if "girl", use she/her. Never use "they/their" for a single named child.
- Target 500–700 words with a clear flow: Hook → Challenge → Resolution → Cliffhanger.
- Include at least 3–4 lines of dialogue. Give magical characters distinct voices and personalities.
- Weave the lesson into the actions (show, don't tell).
- Use playful, imaginative sensory details (sounds, sights, feelings) that spark curiosity and delight.
- Keep the language simple but vivid — perfect for ages 4–8.
- End with a mini cliffhanger that hints at the next night's adventure.
`;

/**
 * Build a focused user prompt so the model has the right context without rambling.
 */
function buildUserPrompt(opts: {
  childName: string;
  childGender: "boy" | "girl";
  interests?: string[];         // e.g., ["cars", "sharks", "space"]
  setting?: string;             // e.g., "bedroom at night with glowing stars"
  themeOrLesson?: string;       // e.g., "being proactive", "kindness", "bravery"
  antagonistOrChallenge?: string; // e.g., "the cars are out of control", "the shark is nervous"
}) {
  const interests = (opts.interests?.length ? opts.interests : ["surprise"]).join(", ");
  const setting = opts.setting || "a cozy bedtime setting";
  const lesson = opts.themeOrLesson || "a small act of courage and kindness";
  const challenge =
    opts.antagonistOrChallenge ||
    "a playful challenge the child must solve with calm, clever thinking";

  return `
Child: ${opts.childName} (${opts.childGender})
Setting: ${setting}
Interests: ${interests}
Core lesson/theme: ${lesson}
Conflict/challenge: ${challenge}

Write a single cohesive bedtime story following the rules. Do not use bullet points. Do not break the fourth wall. Keep a gentle, reassuring tone with lively moments.
`;
}

/**
 * Choose model with a hard default to GPT-5 and graceful fallbacks.
 * You can still override via OPENAI_MODEL in your Deployment Secrets.
 */
const MODEL_PREFERENCE = [
  process.env.OPENAI_MODEL?.trim(),
  "gpt-5",
  "gpt-4.1",
  "gpt-4o",
  "gpt-4o-mini"
].filter(Boolean) as string[];

/**
 * Generate the story. Returns plain text (no markdown fences).
 */
export async function generateStory(opts: {
  childName: string;
  childGender: "boy" | "girl";
  interests?: string[];
  setting?: string;
  themeOrLesson?: string;
  antagonistOrChallenge?: string;
  temperature?: number;  // default 0.8
  maxTokens?: number;    // default 1100
}) {
  const userPrompt = buildUserPrompt(opts);
  const temperature = opts.temperature ?? 0.8;
  const max_tokens = opts.maxTokens ?? 1100;

  let lastError: unknown;

  for (const model of MODEL_PREFERENCE) {
    try {
      console.log("[story] Using model:", model);
      // Use max_completion_tokens for GPT-5, max_tokens for older models
      const requestOptions: any = {
        model,
        temperature,
        messages: [
          { role: "system", content: STORY_SYSTEM_PROMPT },
          {
            role: "user",
            content: userPrompt
          }
        ]
      };
      
      // GPT-5 requires max_completion_tokens, older models use max_tokens
      if (model.includes('gpt-5')) {
        requestOptions.max_completion_tokens = max_tokens;
      } else {
        requestOptions.max_tokens = max_tokens;
      }
      
      const resp = await client.chat.completions.create(requestOptions);

      let text = resp.choices?.[0]?.message?.content ?? "";
      // Strip accidental code fences if any
      text = text.replace(/^```(markdown|md)?\s*/i, "").replace(/```$/i, "").trim();

      // Lightweight post-check to guard pronouns if model drifted
      if (opts.childGender === "boy") {
        // discourage singular-they leakage for the named child
        text = text.replace(new RegExp(`\\b${opts.childName}\\b[^.?!]*\\bthey\\b`, "gi"), (m) =>
          m.replace(/\bthey\b/gi, "he")
        );
        text = text.replace(new RegExp(`\\b${opts.childName}\\b[^.?!]*\\btheir\\b`, "gi"), (m) =>
          m.replace(/\btheir\b/gi, "his")
        );
        text = text.replace(new RegExp(`\\b${opts.childName}\\b[^.?!]*\\bthem\\b`, "gi"), (m) =>
          m.replace(/\bthem\b/gi, "him")
        );
      } else if (opts.childGender === "girl") {
        text = text.replace(new RegExp(`\\b${opts.childName}\\b[^.?!]*\\bthey\\b`, "gi"), (m) =>
          m.replace(/\bthey\b/gi, "she")
        );
        text = text.replace(new RegExp(`\\b${opts.childName}\\b[^.?!]*\\btheir\\b`, "gi"), (m) =>
          m.replace(/\btheir\b/gi, "her")
        );
        text = text.replace(new RegExp(`\\b${opts.childName}\\b[^.?!]*\\bthem\\b`, "gi"), (m) =>
          m.replace(/\bthem\b/gi, "her")
        );
      }

      return { modelUsed: model, story: text };
    } catch (err) {
      lastError = err;
      console.warn(`[story] Model ${model} failed, trying next…`, err);
      continue;
    }
  }

  // If all models failed:
  throw new Error(
    `[story] All model attempts failed. Last error: ${String(lastError)}`
  );
}

/**
 * Example:
 * const result = await generateStory({
 *   childName: "David",
 *   childGender: "boy",
 *   interests: ["cars", "sharks"],
 *   setting: "bedroom at night with glowing star stickers",
 *   themeOrLesson: "being proactive and staying calm",
 *   antagonistOrChallenge: "the toy cars race out of control and the shark is nervous to swim",
 * });
 * console.log(result.modelUsed, result.story);
 */