import { buildCharacterSheet, scenePrompt } from "./consistency";
import OpenAI from "openai";

const backend = (process.env.IMAGE_BACKEND || "openai").toLowerCase();

async function genOpenAIImage(prompt: {positive:string, negative:string}) {
  // OpenAI Images does not accept negative/seed directly; bake negatives into prompt:
  const full = `${prompt.positive}. Avoid: ${prompt.negative}. Consistent character across scenes.`;
  
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
  const resp = await openai.images.generate({
    model: process.env.OPENAI_IMAGE_MODEL || "dall-e-3",
    prompt: full,
    size: "1024x1024",
    // NOTE: OpenAI images don't support seed; consistency comes from repeating sheet details
  });
  
  const url = resp.data?.[0]?.url;
  if (!url) throw new Error("No image returned");
  return url;
}

// Placeholder SD/FLUX caller — wire your API here
async function genSDImage(prompt: {positive:string, negative:string, seed:number}) {
  // Replace with your SD server/Replicate call; must pass seed for consistency.
  // For now, just return a placeholder with the scene text for dev:
  const label = encodeURIComponent(prompt.positive.slice(0, 60));
  return `https://placehold.co/1024x1024?text=${label}`;
}

export async function generateIllustrations(finalStoryJson: any, briefs: any[], spec?: any) {
  const sheet = buildCharacterSheet(finalStoryJson);
  const urls: string[] = [];
  
  // Get the character intro from the story JSON
  const intro = finalStoryJson?.character_intro || {};
  
  // Use spec from params or extract from finalStoryJson
  const finalSpec = spec || finalStoryJson?.spec || {};
  
  for (const brief of briefs) {
    try {
      // Pass spec, intro, and outfit_override if present
      const p = scenePrompt(brief, sheet, finalSpec, intro, brief.outfit_override || brief.outfit);
      const url = backend === "sd" ? await genSDImage(p) : await genOpenAIImage(p);
      urls.push(url);
    } catch (error) {
      console.error(`Failed to generate illustration for brief:`, brief, error);
      // Continue with other images even if one fails
    }
  }
  
  return { urls, sheet };
}