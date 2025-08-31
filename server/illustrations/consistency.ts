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

export function scenePrompt(scene: any, sheet: CharacterSheet, overrideOutfit?: string) {
  const outfit = overrideOutfit || scene?.outfit || sheet.baseOutfit;
  const setting = scene?.setting || "cozy bedroom";
  const shot = scene?.shot || "medium";

  const style = sheet.style;
  const paletteTxt = sheet.palette.join(", ");

  const positive =
    `${style.positive}. Consistent character: ${sheet.name}, age ${sheet.age}, ${sheet.gender}. ` +
    `Outfit: ${outfit}. Setting: ${setting}. Shot: ${shot}. Color palette: ${paletteTxt}. ` +
    `Facial consistency across scenes, same character identity, same proportions.`;

  return { positive, negative: style.negative, seed: sheet.seed };
}