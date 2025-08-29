import outfitTemplates from '../prompts/image/outfit_templates.json';

// Gender pronouns mapping
export const genderPronouns = {
  girl: { subj: "she", obj: "her", possAdj: "her", poss: "hers" },
  boy: { subj: "he", obj: "him", possAdj: "his", poss: "his" },
  "non-binary": { subj: "they", obj: "them", possAdj: "their", poss: "theirs" },
  "prefer-not-to-say": { subj: "they", obj: "them", possAdj: "their", poss: "theirs" },
  unknown: { subj: "they", obj: "them", possAdj: "their", poss: "theirs" }
};

// Get pronouns based on gender selection
export function getPronouns(gender?: string) {
  if (!gender) return genderPronouns.unknown;
  return genderPronouns[gender as keyof typeof genderPronouns] || genderPronouns.unknown;
}

// Extract keywords from interests string
function extractInterestKeywords(interests: string): string[] {
  const normalized = interests.toLowerCase();
  const keywords: string[] = [];
  
  // Check each template keyword against the interests
  Object.keys(outfitTemplates).forEach(keyword => {
    if (keyword !== 'default' && normalized.includes(keyword)) {
      keywords.push(keyword);
    }
  });
  
  return keywords;
}

// Get outfit descriptor based on interests and scene
export function getOutfitDescriptor(
  interests: string,
  sceneSnippet?: string,
  age?: number
): string {
  // First try to match scene-specific outfit
  if (sceneSnippet) {
    const sceneKeywords = extractInterestKeywords(sceneSnippet);
    if (sceneKeywords.length > 0) {
      // Use the first matching scene keyword
      const sceneOutfit = outfitTemplates[sceneKeywords[0] as keyof typeof outfitTemplates];
      if (sceneOutfit) {
        return addAgeAppropriateNote(sceneOutfit, age);
      }
    }
  }
  
  // Then try to match interests
  const interestKeywords = extractInterestKeywords(interests);
  if (interestKeywords.length > 0) {
    // Pick the first matching interest or rotate for variety
    const interestOutfit = outfitTemplates[interestKeywords[0] as keyof typeof outfitTemplates];
    if (interestOutfit) {
      return addAgeAppropriateNote(interestOutfit, age);
    }
  }
  
  // Default fallback
  return addAgeAppropriateNote(outfitTemplates.default, age);
}

// Add age-appropriate note to outfit
function addAgeAppropriateNote(outfit: string, age?: number): string {
  const ageNote = age && age <= 6 ? " (toddler-friendly)" : age && age >= 10 ? " (tween style)" : "";
  return outfit + ageNote;
}

// Check outfit descriptor for inappropriate content
export function validateOutfitSafety(outfitDescriptor: string): string {
  const denylist = [
    'revealing', 'sexy', 'tight', 'short skirt', 'crop top', 
    'bikini', 'underwear', 'lingerie', 'bare', 'exposed'
  ];
  
  const lowerOutfit = outfitDescriptor.toLowerCase();
  for (const term of denylist) {
    if (lowerOutfit.includes(term)) {
      console.warn(`Unsafe outfit term detected: ${term}, using default`);
      return outfitTemplates.default;
    }
  }
  
  return outfitDescriptor;
}

// Build complete outfit descriptor for image prompts
export function buildOutfitPrompt(
  interests: string,
  sceneSnippet?: string,
  age?: number,
  gender?: string
): string {
  let outfitDescriptor = getOutfitDescriptor(interests, sceneSnippet, age);
  outfitDescriptor = validateOutfitSafety(outfitDescriptor);
  
  // Add gender-neutral style hints if needed
  const styleHint = gender === "non-binary" || gender === "prefer-not-to-say" 
    ? " (gender-neutral style)" 
    : "";
  
  return `Outfit: ${outfitDescriptor}${styleHint} (age-appropriate; playful and practical; no logos or text).`;
}

// Create character descriptor with outfit
export function enhanceDescriptorWithOutfit(
  descriptor: string,
  interests: string,
  sceneSnippet?: string,
  age?: number
): string {
  const outfitDescriptor = getOutfitDescriptor(interests, sceneSnippet, age);
  const safeOutfit = validateOutfitSafety(outfitDescriptor);
  
  // If descriptor already mentions outfit, replace it
  if (descriptor.includes('outfit') || descriptor.includes('wearing')) {
    // Find and replace outfit portion
    return descriptor.replace(/wearing[^;,.]*/gi, `wearing ${safeOutfit}`);
  }
  
  // Otherwise append outfit
  return `${descriptor}; wearing ${safeOutfit}`;
}