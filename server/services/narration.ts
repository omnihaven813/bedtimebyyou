import { synthesizeTTS } from "../lib/eleven";
import { appConfig } from "../lib/config";

export async function narrateStory({ storyText, ssml, voiceId }: {
  storyText?: string; 
  ssml?: string; 
  voiceId?: string; 
}) {
  if (!appConfig.narration.enabled) return null;
  
  const text = ssml || storyText || "";
  const useSSML = Boolean(ssml);
  const data = await synthesizeTTS({ text, voiceId, useSSML });
  
  return { mime: "audio/mpeg", data };
}