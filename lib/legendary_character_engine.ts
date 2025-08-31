/**
 * Legendary Character Engine (LCE) for consistent character appearance
 * Provides stable character locking and visual consistency across all story modes
 */

import crypto from 'crypto';

export interface LCEInput {
  child_name: string;
  age: number;
  gender: "boy" | "girl" | "non-binary" | "skip";
  pronouns: { subject: string; object: string; possessive: string };
  skin_tone: string;
  hair: { color: string; style: string; length: string };
  eye_color: string;
  outfit: {
    top: { type: string; color: string; pattern: string };
    bottom: { type: string; color: string };
    shoes: { type: string; color: string };
  };
  interests: string[];
  setting: string;
  lesson_focus?: string;
  story_mode: "sample" | "single" | "pack" | "monthly";
  story_length_pages?: number;
  ending_mode: "resolution" | "cliffhanger";
  addon_images: "none" | "dense";
  addon_voice: boolean;
}

export interface VisualLock {
  skin_tone: string;
  hair: { color: string; style: string; length: string };
  eyes: string;
  outfit: {
    top: { type: string; color: string; pattern: string };
    bottom: { type: string; color: string };
    shoes: { type: string; color: string };
  };
  accessories: string[];
  props: string[];
  environment: { scene: string; time_of_day: string; palette_notes: string };
}

export interface LCECharacter {
  character_id: string;
  visual_lock: VisualLock;
}

export interface SevenHabitsMapping {
  habit1: string;
  habit2: string;
  habit3: string;
  habit4: string;
  habit5: string;
  habit6: string;
  habit7: string;
}

/**
 * 7 Habits of Highly Effective People - Child-friendly mapping
 */
export const SEVEN_HABITS: SevenHabitsMapping = {
  habit1: "Be Proactive — take initiative, choose calm",
  habit2: "Begin with the End in Mind — picture the goal", 
  habit3: "Put First Things First — focus on what matters now",
  habit4: "Think Win-Win — kindness & fairness together",
  habit5: "Seek First to Understand — listen first",
  habit6: "Synergize — teamwork makes it easier",
  habit7: "Sharpen the Saw — rest, practice, healthy habits"
};

/**
 * Generate a stable character ID based on key traits
 */
export function generateCharacterId(input: LCEInput): string {
  const keyData = `${input.child_name}-${input.age}-${input.hair.color}-${input.hair.style}-${input.outfit.top.color}-${input.outfit.top.pattern}-${input.setting}`;
  return crypto.createHash('sha256').update(keyData).digest('hex').substring(0, 16);
}

/**
 * Generate a stable seed for consistent image generation
 */
export function generateSeed(characterId: string, storyId: string, pageRef: string): number {
  const seedData = `${characterId}-${storyId}-${pageRef}`;
  const hash = crypto.createHash('sha256').update(seedData).digest('hex');
  return parseInt(hash.substring(0, 8), 16) % 1000000;
}

/**
 * Create LCE character from input with visual lock
 */
export function createLCECharacter(input: LCEInput): LCECharacter {
  const character_id = generateCharacterId(input);
  
  // Generate environmental context from setting and interests
  const environment = generateEnvironmentContext(input.setting, input.interests);
  
  const visual_lock: VisualLock = {
    skin_tone: input.skin_tone,
    hair: {
      color: input.hair.color,
      style: input.hair.style,
      length: input.hair.length
    },
    eyes: input.eye_color,
    outfit: {
      top: {
        type: input.outfit.top.type,
        color: input.outfit.top.color,
        pattern: input.outfit.top.pattern
      },
      bottom: {
        type: input.outfit.bottom.type,
        color: input.outfit.bottom.color
      },
      shoes: {
        type: input.outfit.shoes.type,
        color: input.outfit.shoes.color
      }
    },
    accessories: generateAccessoriesFromInterests(input.interests),
    props: generatePropsFromInterests(input.interests),
    environment
  };

  return {
    character_id,
    visual_lock
  };
}

/**
 * Generate environment context from setting and interests
 */
function generateEnvironmentContext(setting: string, interests: string[]): { scene: string; time_of_day: string; palette_notes: string } {
  // Default to magical bedtime setting if no specific setting provided
  const scene = setting || "cozy bedroom with starlight streaming through window";
  
  // Determine time of day based on setting
  let time_of_day = "evening";
  if (setting.includes("sunset") || setting.includes("dusk")) {
    time_of_day = "sunset";
  } else if (setting.includes("morning") || setting.includes("dawn")) {
    time_of_day = "morning";
  } else if (setting.includes("night") || setting.includes("stars")) {
    time_of_day = "night";
  }
  
  // Generate palette notes based on interests and setting
  const palette_notes = generatePaletteNotes(interests, setting);
  
  return { scene, time_of_day, palette_notes };
}

/**
 * Generate palette notes based on interests and setting
 */
function generatePaletteNotes(interests: string[], setting: string): string {
  const interestColors: { [key: string]: string } = {
    unicorn: "soft pastels with sparkly accents",
    dinosaur: "earth tones with jungle greens",
    space: "deep blues with starlight silver",
    princess: "royal purples and golden highlights",
    robot: "metallic silvers with neon blue accents",
    ocean: "aqua blues with seafoam greens",
    forest: "woodland greens with warm browns",
    magic: "mystical purples with golden sparkles"
  };
  
  // Find matching colors for interests
  for (const interest of interests) {
    const lowerInterest = interest.toLowerCase();
    for (const [key, colors] of Object.entries(interestColors)) {
      if (lowerInterest.includes(key)) {
        return colors;
      }
    }
  }
  
  // Default bedtime palette
  return "warm bedtime palette with soft blues and gentle golden accents";
}

/**
 * Generate accessories based on interests
 */
function generateAccessoriesFromInterests(interests: string[]): string[] {
  const accessories: string[] = [];
  
  interests.forEach(interest => {
    const lowerInterest = interest.toLowerCase();
    if (lowerInterest.includes('space')) {
      accessories.push('astronaut helmet', 'space badge');
    } else if (lowerInterest.includes('princess') || lowerInterest.includes('prince')) {
      accessories.push('sparkly tiara', 'royal cape');
    } else if (lowerInterest.includes('dinosaur')) {
      accessories.push('explorer hat', 'adventure backpack');
    } else if (lowerInterest.includes('unicorn')) {
      accessories.push('magical bracelet', 'star necklace');
    }
  });
  
  return accessories.length > 0 ? accessories : ['favorite stuffed animal'];
}

/**
 * Generate props based on interests
 */
function generatePropsFromInterests(interests: string[]): string[] {
  const props: string[] = [];
  
  interests.forEach(interest => {
    const lowerInterest = interest.toLowerCase();
    if (lowerInterest.includes('space')) {
      props.push('toy spaceship', 'glowing star map');
    } else if (lowerInterest.includes('princess') || lowerInterest.includes('prince')) {
      props.push('magic wand', 'royal scepter');
    } else if (lowerInterest.includes('dinosaur')) {
      props.push('fossil collection', 'dino figurine');
    } else if (lowerInterest.includes('unicorn')) {
      props.push('rainbow brush', 'magic crystal');
    }
  });
  
  return props.length > 0 ? props : ['bedtime book', 'night light'];
}

/**
 * Calculate required illustration count based on story mode and add-ons
 */
export function calculateIllustrationCount(
  storyMode: string,
  totalPages: number,
  addonImages: string
): number {
  if (storyMode === 'sample') {
    return 1;
  }
  
  // Base density: 1 illustration per 2 pages (round up)
  const baseDensity = Math.ceil(totalPages / 2);
  
  if (addonImages === 'dense') {
    // Dense mode: 1 per page OR base + 3 (use 1 per page as default)
    return totalPages;
  }
  
  return baseDensity;
}

/**
 * Get habit lesson text by ID
 */
export function getHabitLesson(habitId: string): string {
  const habitKey = habitId as keyof SevenHabitsMapping;
  return SEVEN_HABITS[habitKey] || SEVEN_HABITS.habit1;
}

/**
 * Rotate habits for pack mode to ensure variety
 */
export function rotateHabitsForPack(): string[] {
  // Return 3 different habits for pack stories
  return ['habit1', 'habit4', 'habit7']; // Spread across the range
}

/**
 * Generate character fingerprint for image prompts
 */
export function generateCharacterFingerprint(lceCharacter: LCECharacter, childName: string): string {
  const lock = lceCharacter.visual_lock;
  return `${childName}, age ${lceCharacter.character_id.substring(0, 2)}, ${lock.skin_tone}, ${lock.eyes}, ${lock.hair.style} ${lock.hair.color} hair, wearing ${lock.outfit.top.color} ${lock.outfit.top.type} with ${lock.outfit.top.pattern} pattern and ${lock.outfit.bottom.color} ${lock.outfit.bottom.type}`;
}

/**
 * Validate visual consistency between story text and visual lock
 */
export function validateVisualConsistency(storyText: string, visualLock: VisualLock): {
  consistent: boolean;
  mismatches: string[];
} {
  const mismatches: string[] = [];
  const lowerText = storyText.toLowerCase();
  
  // Check hair color consistency
  if (lowerText.includes('hair') && !lowerText.includes(visualLock.hair.color.toLowerCase())) {
    mismatches.push(`Hair color mismatch: story mentions hair but not ${visualLock.hair.color}`);
  }
  
  // Check outfit consistency
  if (lowerText.includes(visualLock.outfit.top.type.toLowerCase()) && 
      !lowerText.includes(visualLock.outfit.top.color.toLowerCase())) {
    mismatches.push(`Outfit color mismatch: ${visualLock.outfit.top.type} should be ${visualLock.outfit.top.color}`);
  }
  
  return {
    consistent: mismatches.length === 0,
    mismatches
  };
}

/**
 * Generate sample cap message based on usage count
 */
export function generateSampleCapMessage(samplesUsed: number): string {
  if (samplesUsed < 2) {
    return `Try another free sample (${2 - samplesUsed} remaining)`;
  } else {
    return "You've used your 2 free samples. Unlock unlimited adventures with Monthly Unlimited.";
  }
}