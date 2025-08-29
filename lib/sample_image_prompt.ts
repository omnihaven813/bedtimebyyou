/**
 * Sample image prompt builder for consistent character illustrations
 * Ensures free sample images match the character described in the story
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// Constants for image generation
export const MODEL_IMAGE_DEFAULT = 'dall-e-3';
export const SIM_THRESHOLD = 0.86; // Similarity threshold for character consistency

/**
 * Load the style seed from the prompts directory
 */
function loadStyleSeed(): string {
  try {
    const styleSeedPath = path.join(process.cwd(), 'prompts', 'image', 'style_seed.md');
    if (fs.existsSync(styleSeedPath)) {
      return fs.readFileSync(styleSeedPath, 'utf-8').trim();
    }
  } catch (error) {
    console.error('Failed to load style seed:', error);
  }
  
  // Default style seed if file not found
  return `STYLE: Pixar-inspired 3D animation, soft lighting, warm color palette, expressive faces, whimsical atmosphere, professional children's book illustration quality. Clean composition with magical sparkles and gentle gradients.`;
}

/**
 * Extract a scene snippet from the story content
 */
export function extractSceneSnippet(storyContent: string, interests: string): string {
  if (!storyContent) {
    // Default scene based on interests
    const interestsLower = interests.toLowerCase();
    if (interestsLower.includes('unicorn')) {
      return 'Child meeting a sparkly unicorn in an enchanted forest clearing, both smiling warmly';
    }
    if (interestsLower.includes('dinosaur')) {
      return 'Child playing with a friendly baby dinosaur in a prehistoric playground';
    }
    if (interestsLower.includes('space')) {
      return 'Child floating happily in a colorful spaceship cockpit with twinkling stars outside';
    }
    if (interestsLower.includes('princess') || interestsLower.includes('prince')) {
      return 'Child in royal attire standing in a magical castle garden with butterflies';
    }
    return 'Child discovering something magical and wonderful, eyes wide with wonder and joy';
  }
  
  // Try to extract the first action or magical moment from the story
  const sentences = storyContent.split(/[.!?]+/);
  
  // Look for sentences with action verbs or magical elements
  const actionKeywords = ['found', 'discovered', 'met', 'saw', 'played', 'danced', 'flew', 'rode', 'jumped', 'explored'];
  const magicalKeywords = ['magical', 'sparkled', 'glowed', 'shimmered', 'enchanted', 'wonderful', 'amazing'];
  
  for (const sentence of sentences) {
    const sentenceLower = sentence.toLowerCase();
    const hasAction = actionKeywords.some(keyword => sentenceLower.includes(keyword));
    const hasMagic = magicalKeywords.some(keyword => sentenceLower.includes(keyword));
    
    if (hasAction || hasMagic) {
      // Clean up and simplify the sentence for image generation
      return sentence
        .replace(/['"]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .substring(0, 100) + ', warm lighting, joyful expression';
    }
  }
  
  // Fallback to generic magical moment
  return 'Child experiencing their first magical moment in the story, filled with wonder and delight';
}

/**
 * Generate a deterministic seed for consistent character generation
 */
export function generateDeterministicSeed(childName: string, orderId: string): string {
  const hash = crypto.createHash('sha256');
  hash.update(`${childName}-${orderId}-v1`);
  return hash.digest('hex').substring(0, 16);
}

/**
 * Build the complete image prompt for free sample illustration
 */
export function buildSampleImagePrompt(params: {
  visualDescriptor: string;
  sceneSnippet?: string;
  childName: string;
  age: number;
  interests: string;
  storyContent?: string;
  characterSeed?: string;
  outfitDescriptor?: string;
}): string {
  const styleSeed = loadStyleSeed();
  
  // Extract or build scene snippet
  const scene = params.sceneSnippet || extractSceneSnippet(params.storyContent || '', params.interests);
  
  // If we have a character seed, add consistency directive
  const consistencyDirective = params.characterSeed 
    ? `\nCONSISTENCY SEED: ${params.characterSeed}\nMUST EXACTLY MATCH the previously generated character with this seed.`
    : '';
  
  // Add outfit descriptor if provided, otherwise extract from visual descriptor
  let outfitInfo = '';
  if (params.outfitDescriptor) {
    outfitInfo = `\nOUTFIT: ${params.outfitDescriptor} (age-appropriate, playful and practical, no logos or text)`;
  } else if (params.visualDescriptor.includes('outfit') || params.visualDescriptor.includes('wearing')) {
    // Extract outfit from visual descriptor if present
    const outfitMatch = params.visualDescriptor.match(/wearing ([^;,.]*)/);
    if (outfitMatch) {
      outfitInfo = `\nOUTFIT: ${outfitMatch[1]} (age-appropriate, playful and practical, no logos or text)`;
    }
  }
  
  // Build the complete prompt
  const prompt = `${styleSeed}

CHARACTER: ${params.age}-year-old child with ${params.visualDescriptor}
NAME: ${params.childName}${outfitInfo}
SCENE: ${scene}${consistencyDirective}

CRITICAL CHARACTER MATCHING RULES:
- EXACT MATCH REQUIRED: Every detail from the visual descriptor MUST be precisely reproduced
- Hair: EXACT color (${params.visualDescriptor.match(/(\w+) hair/)?.[1] || 'specified'}) and style as described
- Eyes: EXACT color (${params.visualDescriptor.match(/(\w+) eyes/)?.[1] || 'specified'}) as described
- Skin: EXACT tone as described in the visual descriptor
- Outfit: EXACT colors and style as described
- This is the SAME CHARACTER from any previous images - maintain perfect consistency
- Pixar-inspired 3D animation style with expressive, friendly face
- Soft, warm lighting that highlights the character
- Clean, uncluttered composition suitable for young children
- Magical, whimsical atmosphere with subtle sparkles or glow effects
- Professional children's book illustration quality
- ABSOLUTELY NO TEXT, WORDS, OR LETTERS in the image
- Character should be centered and clearly visible
- Happy, positive emotion conveying wonder and joy`;

  return prompt;
}

/**
 * Build retry modifiers for improved character consistency
 */
export function buildRetryModifiers(visualDescriptor: string): string {
  return `CRITICAL: Tight framing on the child's face and upper body. 
Character MUST have: ${visualDescriptor}
Minimal, soft-focus background. 
Match exact hair color, hair style, eye color, and outfit from Character description.
Soft, portrait-style lighting that highlights facial features.
Clear, visible face with Pixar-style expressive eyes.`;
}

/**
 * Helper to get sample character data for an order
 */
export interface SampleCharacterData {
  visualDescriptor: string;
  descriptorJson?: any;
  avatarUrl?: string;
  characterSeed?: string;
}

/**
 * Format descriptor JSON into a readable string
 */
export function formatDescriptorJson(descriptorJson: any): string {
  if (!descriptorJson) return '';
  
  const parts: string[] = [];
  
  if (descriptorJson.hair) {
    parts.push(`${descriptorJson.hair.color} ${descriptorJson.hair.style} hair`);
  }
  if (descriptorJson.eyes) {
    parts.push(`${descriptorJson.eyes.color} eyes`);
  }
  if (descriptorJson.skin) {
    parts.push(`${descriptorJson.skin.tone} skin`);
  }
  if (descriptorJson.outfit?.items?.length > 0) {
    parts.push(descriptorJson.outfit.items.join(', '));
  }
  
  return parts.join('; ');
}