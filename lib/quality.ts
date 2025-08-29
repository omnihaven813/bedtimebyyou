/**
 * Quality assurance module for story generation
 * Ensures stories meet specific criteria for visual mentions, length, and tone
 */

interface VisualDescriptor {
  skinTone?: string;
  hairColor?: string;
  hairStyle?: string;
  eyeColor?: string;
  outfit?: string;
  descriptor?: string; // Full descriptor string
}

/**
 * Count visual detail mentions in the story text
 * @param text - The story text to analyze
 * @param visualDescriptor - The visual descriptor object or string
 * @returns Number of visual details mentioned
 */
export function visualMentionCount(text: string, visualDescriptor: VisualDescriptor | string): number {
  if (!text || !visualDescriptor) return 0;
  
  const textLower = text.toLowerCase();
  let mentionCount = 0;
  
  // Parse descriptor if it's a string
  if (typeof visualDescriptor === 'string') {
    const descriptor = visualDescriptor.toLowerCase();
    
    // Extract visual tokens from descriptor string
    const visualTokens = [
      // Hair colors
      'blonde', 'brown', 'black', 'red', 'auburn', 'ginger', 'dark', 'light',
      // Hair styles
      'ponytail', 'pigtails', 'braids', 'curly', 'straight', 'wavy', 'short', 'long',
      // Eye colors
      'blue', 'green', 'brown', 'hazel', 'gray', 'grey', 'amber',
      // Skin tones (careful matching)
      'fair', 'light', 'medium', 'olive', 'tan', 'dark', 'warm', 'golden',
      // Outfit items
      'dress', 'shirt', 'pants', 'shorts', 'skirt', 'sweater', 'jacket', 'uniform',
      'sporty', 'casual', 'colorful', 'bright'
    ];
    
    // Count matches
    visualTokens.forEach(token => {
      if (descriptor.includes(token) && textLower.includes(token)) {
        mentionCount++;
      }
    });
    
    // Also check for compound phrases
    const compoundPhrases = [
      'brown hair', 'blonde hair', 'blue eyes', 'green eyes', 'brown eyes',
      'ponytail', 'pig tails', 'curly hair', 'straight hair'
    ];
    
    compoundPhrases.forEach(phrase => {
      if (descriptor.includes(phrase) && textLower.includes(phrase)) {
        mentionCount++;
      }
    });
  } else {
    // Handle structured descriptor object
    const checkMention = (value: string | undefined, synonyms: string[] = []) => {
      if (!value) return false;
      const valueLower = value.toLowerCase();
      
      // Check direct mention
      if (textLower.includes(valueLower)) return true;
      
      // Check synonyms
      return synonyms.some(syn => textLower.includes(syn.toLowerCase()));
    };
    
    // Check hair color
    if (visualDescriptor.hairColor) {
      if (checkMention(visualDescriptor.hairColor, ['hair'])) {
        mentionCount++;
      }
    }
    
    // Check hair style
    if (visualDescriptor.hairStyle) {
      const hairStyleSynonyms: { [key: string]: string[] } = {
        'ponytail': ['pony tail', 'tied back'],
        'pigtails': ['pig tails', 'twin tails'],
        'braids': ['braided', 'plaits'],
        'curly': ['curls', 'ringlets'],
        'straight': ['sleek']
      };
      if (checkMention(visualDescriptor.hairStyle, hairStyleSynonyms[visualDescriptor.hairStyle.toLowerCase()] || [])) {
        mentionCount++;
      }
    }
    
    // Check eye color
    if (visualDescriptor.eyeColor) {
      if (checkMention(visualDescriptor.eyeColor, ['eyes', 'gaze', 'looked'])) {
        mentionCount++;
      }
    }
    
    // Check outfit
    if (visualDescriptor.outfit) {
      const outfitTokens = visualDescriptor.outfit.toLowerCase().split(/\s+/);
      outfitTokens.forEach(token => {
        if (textLower.includes(token)) {
          mentionCount++;
        }
      });
    }
  }
  
  return mentionCount;
}

/**
 * Detect presence of safe conflict in story
 * @param text - The story text to analyze
 * @returns True if conflict detected
 */
export function detectConflict(text: string): boolean {
  if (!text) return false;
  
  const textLower = text.toLowerCase();
  const conflictKeywords = [
    'lost', 'stuck', 'problem', 'solve', 'fix', 'find', 'tricky', 'puzzle',
    'missing', 'disappeared', 'broken', 'trouble', 'difficulty', 'challenge',
    'mix-up', 'confused', 'wrong', 'mistake', 'obstacle', 'blocked'
  ];
  
  return conflictKeywords.some(keyword => textLower.includes(keyword));
}

/**
 * Check if story meets quality criteria for free samples
 * @param text - The story text
 * @param criteria - Quality criteria to check
 * @returns Object with validation results
 */
export function validateSampleQuality(
  text: string,
  criteria: {
    minWords?: number;
    maxWords?: number;
    minNameMentions?: number;
    childName?: string;
    visualDescriptor?: VisualDescriptor | string;
    minVisualMentions?: number;
  }
): {
  valid: boolean;
  wordCount: number;
  nameMentions: number;
  visualMentions: number;
  issues: string[];
} {
  const issues: string[] = [];
  
  // Count words
  const wordCount = text.split(/\s+/).filter(word => word.length > 0).length;
  
  // Check word count
  if (criteria.minWords && wordCount < criteria.minWords) {
    issues.push(`Story too short: ${wordCount} words (min: ${criteria.minWords})`);
  }
  if (criteria.maxWords && wordCount > criteria.maxWords) {
    issues.push(`Story too long: ${wordCount} words (max: ${criteria.maxWords})`);
  }
  
  // Count name mentions
  let nameMentions = 0;
  if (criteria.childName) {
    const nameRegex = new RegExp(criteria.childName, 'gi');
    const matches = text.match(nameRegex);
    nameMentions = matches ? matches.length : 0;
    
    if (criteria.minNameMentions && nameMentions < criteria.minNameMentions) {
      issues.push(`Not enough name mentions: ${nameMentions} (min: ${criteria.minNameMentions})`);
    }
  }
  
  // Count visual mentions
  const visualMentions = criteria.visualDescriptor 
    ? visualMentionCount(text, criteria.visualDescriptor)
    : 0;
  
  if (criteria.minVisualMentions && visualMentions < criteria.minVisualMentions) {
    issues.push(`Not enough visual details: ${visualMentions} (min: ${criteria.minVisualMentions})`);
  }
  
  return {
    valid: issues.length === 0,
    wordCount,
    nameMentions,
    visualMentions,
    issues
  };
}

/**
 * Build a single-line visual descriptor from appearance traits
 * @param traits - Appearance traits object
 * @returns Single-line descriptor string
 */
export function buildVisualDescriptor(traits: {
  skinTone?: string;
  hairColor?: string;
  hairStyle?: string;
  eyeColor?: string;
  outfit?: string;
}): string {
  const parts: string[] = [];
  
  if (traits.skinTone) {
    parts.push(`${traits.skinTone} skin`);
  }
  
  if (traits.hairColor || traits.hairStyle) {
    const hairParts: string[] = [];
    if (traits.hairColor) hairParts.push(traits.hairColor);
    if (traits.hairStyle) hairParts.push(traits.hairStyle);
    parts.push(`${hairParts.join(' ')} hair`);
  }
  
  if (traits.eyeColor) {
    parts.push(`${traits.eyeColor} eyes`);
  }
  
  if (traits.outfit) {
    parts.push(traits.outfit);
  }
  
  return parts.join('; ') || 'friendly appearance';
}

/**
 * Enhanced quality validation for master children's author standards
 */
export interface EnhancedQualityResult {
  valid: boolean;
  wordCount: number;
  nameMentions: number;
  visualMentions: number;
  hasLifeLesson: boolean;
  hasProperEnding: boolean;
  ageAppropriate: boolean;
  issues: string[];
  score: number; // 0-100 quality score
  modelUsed?: string;
}

/**
 * Check if story contains a life lesson
 */
export function detectLifeLesson(text: string): boolean {
  const lessonKeywords = [
    // Kindness
    'kind', 'kindness', 'gentle', 'caring', 'helping', 'share', 'sharing', 'generous',
    // Courage  
    'brave', 'courage', 'fear', 'scared', 'try', 'trying', 'attempt',
    // Patience
    'patient', 'patience', 'wait', 'waiting', 'calm', 'slowly', 'careful',
    // Gratitude
    'thank', 'grateful', 'appreciate', 'lucky', 'blessed', 'thankful',
    // Friendship
    'friend', 'friendship', 'together', 'help', 'support', 'care',
    // Learning/Growth
    'learn', 'learned', 'practice', 'mistake', 'better', 'improve', 'grow',
    // General positive values
    'lesson', 'important', 'special', 'wonderful', 'love', 'heart'
  ];
  
  const textLower = text.toLowerCase();
  return lessonKeywords.some(keyword => textLower.includes(keyword));
}

/**
 * Check if story has proper ending
 */
export function validateEnding(text: string, isSample: boolean = false): boolean {
  if (isSample) {
    return text.includes('The End. To be continued') || text.includes('To be continued... Unlock');
  }
  return text.trim().endsWith('The End.') || text.trim().endsWith('The End');
}

/**
 * Check age appropriateness based on vocabulary complexity
 */
export function checkAgeAppropriateness(text: string, age: number): boolean {
  const words = text.toLowerCase().split(/\s+/);
  const complexWords = words.filter(word => word.length > 7).length;
  const totalWords = words.length;
  const complexRatio = complexWords / totalWords;
  
  // Age-based complexity thresholds
  const maxComplexity = age <= 5 ? 0.05 : age <= 8 ? 0.15 : 0.25;
  
  return complexRatio <= maxComplexity;
}

/**
 * Calculate overall quality score (0-100)
 */
export function calculateQualityScore(params: {
  wordCountInRange: boolean;
  nameMentionsOk: boolean;
  visualMentionsOk: boolean;
  hasLifeLesson: boolean;
  hasProperEnding: boolean;
  ageAppropriate: boolean;
}): number {
  let score = 0;
  
  if (params.wordCountInRange) score += 20;
  if (params.nameMentionsOk) score += 15;
  if (params.visualMentionsOk) score += 20;
  if (params.hasLifeLesson) score += 20;
  if (params.hasProperEnding) score += 15;
  if (params.ageAppropriate) score += 10;
  
  return score;
}

/**
 * Enhanced validation for master children's author quality
 */
export function validateStoryQuality(
  text: string,
  criteria: {
    minWords?: number;
    maxWords?: number;
    minNameMentions?: number;
    childName?: string;
    visualDescriptor?: VisualDescriptor | string;
    minVisualMentions?: number;
    age: number;
    isSample?: boolean;
    modelUsed?: string;
  }
): EnhancedQualityResult {
  const issues: string[] = [];
  
  // Count words
  const wordCount = text.split(/\s+/).filter(word => word.length > 0).length;
  
  // Check word count
  const wordCountInRange = (!criteria.minWords || wordCount >= criteria.minWords) && 
                          (!criteria.maxWords || wordCount <= criteria.maxWords);
  if (!wordCountInRange) {
    if (criteria.minWords && wordCount < criteria.minWords) {
      issues.push(`Story too short: ${wordCount} words (min: ${criteria.minWords})`);
    }
    if (criteria.maxWords && wordCount > criteria.maxWords) {
      issues.push(`Story too long: ${wordCount} words (max: ${criteria.maxWords})`);
    }
  }
  
  // Count name mentions
  let nameMentions = 0;
  let nameMentionsOk = true;
  if (criteria.childName) {
    const nameRegex = new RegExp(criteria.childName, 'gi');
    const matches = text.match(nameRegex);
    nameMentions = matches ? matches.length : 0;
    
    nameMentionsOk = !criteria.minNameMentions || nameMentions >= criteria.minNameMentions;
    if (!nameMentionsOk) {
      issues.push(`Not enough name mentions: ${nameMentions} (min: ${criteria.minNameMentions})`);
    }
  }
  
  // Count visual mentions
  const visualMentions = criteria.visualDescriptor 
    ? visualMentionCount(text, criteria.visualDescriptor)
    : 0;
  
  const visualMentionsOk = !criteria.minVisualMentions || visualMentions >= criteria.minVisualMentions;
  if (!visualMentionsOk) {
    issues.push(`Not enough visual details: ${visualMentions} (min: ${criteria.minVisualMentions})`);
  }
  
  // Check life lesson
  const hasLifeLesson = detectLifeLesson(text);
  if (!hasLifeLesson) {
    issues.push('Story missing clear life lesson');
  }
  
  // Check proper ending
  const hasProperEnding = validateEnding(text, criteria.isSample);
  if (!hasProperEnding) {
    const expectedEnding = criteria.isSample ? '"The End. To be continued..."' : '"The End."';
    issues.push(`Story missing proper ending: ${expectedEnding}`);
  }
  
  // Check age appropriateness
  const ageAppropriate = checkAgeAppropriateness(text, criteria.age);
  if (!ageAppropriate) {
    issues.push(`Vocabulary too complex for age ${criteria.age}`);
  }
  
  // Calculate quality score
  const score = calculateQualityScore({
    wordCountInRange,
    nameMentionsOk,
    visualMentionsOk,
    hasLifeLesson,
    hasProperEnding,
    ageAppropriate
  });
  
  return {
    valid: issues.length === 0,
    wordCount,
    nameMentions,
    visualMentions,
    hasLifeLesson,
    hasProperEnding,
    ageAppropriate,
    issues,
    score,
    modelUsed: criteria.modelUsed
  };
}