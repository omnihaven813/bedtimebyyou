import crypto from "crypto";
import { PIXAR_STYLE } from "./presets";

export type CharacterSheet = {
  key: string;          // stable story key
  seed: number;         // stable seed derived from key
  name: string;         // child name
  age: number;
  gender: string;
  coreTraits: string[]; // interests -> visual hints
  baseOutfit: string;   // default outfit if scene doesn't override
  palette: string[];    // 3-5 colors
  style: typeof PIXAR_STYLE;
};

/**
 * Generate a single-sentence character fingerprint for consistent identity
 */
export function characterFingerprint(spec: any, intro: any): string {
  const name = intro?.name || spec?.child?.name || "Hero";
  const age = intro?.age || spec?.child?.age || 8;
  const skinTone = intro?.physical_traits?.skin_tone || spec?.skinTone || "medium-light skin";
  const eyeColor = intro?.physical_traits?.eye_color || spec?.eyeColor || "blue eyes";
  const hairColor = intro?.physical_traits?.hair_color || spec?.hairColor || "blonde";
  const hairStyle = intro?.physical_traits?.hair_style || spec?.hairStyle || "short";
  const outfit = intro?.signature_outfit?.description || spec?.baseOutfit || "moon pajamas (striped teal top, matching pants, brown slippers)";
  const favoriteItem = intro?.favorite_items?.[0] || spec?.interests?.[0] || "tiny moon-car";
  
  return `${name}, ${age}, ${skinTone}, ${eyeColor}, ${hairStyle} ${hairColor} hair, wearing ${outfit}; favorite item: ${favoriteItem}.`;
}

export function stableKeyFromStory(storyJson: any) {
  const name = storyJson?.title || "";
  const child = storyJson?.chapters?.length || 0;
  const hash = crypto.createHash("sha1").update(JSON.stringify({name, child})).digest("hex");
  return hash;
}

export function seedFromKey(key: string) {
  // 32-bit deterministic seed
  return parseInt(key.slice(0,8), 16) >>> 0;
}

export function buildCharacterSheet(storyJson: any): CharacterSheet {
  const spec = storyJson?.spec || {}; // allow passing spec if available
  const child = spec.child || {};
  const name = child.name || "Hero";
  const age = Number(child.age || 6);
  const gender = child.gender || "unspecified";
  const interests: string[] = (child.interests || []).slice(0,3);
  const key = stableKeyFromStory(storyJson);
  const seed = seedFromKey(key);

  const outfitFromType = (t: string) => {
    switch ((t||"").toLowerCase()) {
      case "science": return "cozy lab coat over pajamas + fun goggles";
      case "adventure": return "soft hooded adventure jacket + comfy joggers + sneakers";
      case "magical": return "comfy starry pajamas + soft cloak";
      case "family": return "cozy sweater + jeans";
      default: return "cozy pajamas + favorite slippers";
    }
  };
  const baseOutfit = outfitFromType(storyJson?.story?.type || spec?.story?.type || "adventure");
  const palette = ["midnight blue", "soft lavender", "warm amber", "forest green", "cloud white"];

  return { key, seed, name, age, gender, coreTraits: interests, baseOutfit, palette, style: PIXAR_STYLE };
}

export function scenePrompt(scene: any, sheet: CharacterSheet, spec?: any, intro?: any, overrideOutfit?: string) {
  // Get the character fingerprint for consistency
  const fingerprint = characterFingerprint(spec || {}, intro || {});
  
  // Only allow outfit changes if explicitly provided in scene
  const outfit = scene?.outfit_override || overrideOutfit || intro?.signature_outfit?.description || sheet.baseOutfit;
  const setting = scene?.setting || "cozy bedroom";
  const shot = scene?.shot || "medium";

  const style = sheet.style;
  const paletteTxt = sheet.palette.join(", ");

  // Prepend fingerprint and enforce single frame
  const positive =
    `Single cinematic frame. One child only. Same face and proportions across all scenes. ` +
    `${fingerprint} ` +
    `${style.positive}. ` +
    `Current scene outfit: ${outfit}. Setting: ${setting}. Shot: ${shot}. Color palette: ${paletteTxt}. ` +
    `Facial consistency across scenes, same character identity, same proportions.`;

  // Expand negative to block moodboards/collages/text
  const negative = style.negative + 
    ", collage, mood board, grid, reference sheet, color swatches, inset frames, UI text, labels, watermarks, " +
    "multiple panels, split screen, comparison chart, style guide, character sheet";

  return { positive, negative, seed: sheet.seed };
}