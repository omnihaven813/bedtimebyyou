import { synthesizeTTS } from "../lib/eleven";
import { appConfig } from "../lib/config";
import { toSSML } from "../lib/ssml";

export async function narrateStory({ storyText, ssml, voiceId }: {
  storyText?: string; 
  ssml?: string; 
  voiceId?: string; 
}) {
  if (!appConfig.narration.enabled) return null;
  
  const finalSSML = ssml || toSSML(storyText || "");
  const data = await synthesizeTTS({ 
    text: finalSSML, 
    voiceId, 
    useSSML: true 
  });
  
  return { mime: "audio/mpeg", data };
}