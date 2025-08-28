import { createHash } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';

interface CharacterDescriptor {
  hair: {
    color: string;
    style: string;
    texture?: string;
  };
  eyes: {
    color: string;
    expression?: string;
  };
  skin: {
    tone: string;
  };
  outfit: {
    colors: string[];
    style?: string;
  };
  accessories?: string[];
  age?: string;
  personality?: string[];
}

/**
 * Extract structured character descriptor from vision analysis text
 */
export function extractCharacterDescriptor(analysisText: string, fallbackData?: any): string {
  // Basic extraction logic - could be enhanced with NLP
  const descriptor: CharacterDescriptor = {
    hair: { color: 'brown', style: 'medium' },
    eyes: { color: 'brown' },
    skin: { tone: 'medium' },
    outfit: { colors: ['blue', 'casual'] },
  };

  // Extract hair information
  const hairColors = ['blonde', 'brown', 'black', 'red', 'auburn', 'gray', 'white'];
  const hairStyles = ['short', 'medium', 'long', 'ponytail', 'braids', 'curly', 'straight'];
  
  for (const color of hairColors) {
    if (analysisText.toLowerCase().includes(color)) {
      descriptor.hair.color = color;
      break;
    }
  }
  
  for (const style of hairStyles) {
    if (analysisText.toLowerCase().includes(style)) {
      descriptor.hair.style = style;
      break;
    }
  }

  // Extract eye color
  const eyeColors = ['brown', 'blue', 'green', 'hazel', 'gray', 'amber'];
  for (const color of eyeColors) {
    if (analysisText.toLowerCase().includes(color + ' eye')) {
      descriptor.eyes.color = color;
      break;
    }
  }

  // Extract clothing colors
  const colors = ['red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink', 'white', 'black'];
  const foundColors: string[] = [];
  for (const color of colors) {
    if (analysisText.toLowerCase().includes(color)) {
      foundColors.push(color);
    }
  }
  if (foundColors.length > 0) {
    descriptor.outfit.colors = foundColors.slice(0, 2); // Take first 2 colors
  }

  // Create concise descriptor string
  return `Hair: ${descriptor.hair.color} ${descriptor.hair.style}; Eyes: ${descriptor.eyes.color}; Outfit: ${descriptor.outfit.colors.join(', ')}`;
}

/**
 * Generate deterministic seed for user/series consistency
 */
export function generateDeterministicSeed(userId: string, seriesId?: string, childName?: string): string {
  const saltEnv = process.env.IMAGE_SEED_SALT || 'bedtime-by-you-default-salt-2025';
  const baseString = `${userId}:${seriesId || 'single'}:${childName || 'child'}:${saltEnv}`;
  
  // Create a hash and convert to a large number for seeding
  const hash = createHash('sha256').update(baseString).digest('hex');
  
  // Convert first 8 characters to a number (should be sufficient for deterministic seeding)
  return parseInt(hash.substring(0, 8), 16).toString();
}

/**
 * Load Pixar style seed template
 */
export async function loadPixarStyleSeed(): Promise<string> {
  try {
    const styleSeedPath = path.join(process.cwd(), 'prompts', 'image', 'style_seed.md');
    const content = await fs.readFile(styleSeedPath, 'utf-8');
    
    // Extract the core style content (skip markdown headers)
    const sections = content.split('\n## ');
    let styleContent = '';
    
    for (const section of sections) {
      if (section.includes('Core Visual Style') || 
          section.includes('Lighting & Atmosphere') ||
          section.includes('Color Palette') ||
          section.includes('Facial Expression')) {
        styleContent += section.replace(/^[^]*?\n/, '') + '\n\n';
      }
    }
    
    return styleContent.trim();
  } catch (error) {
    console.warn('Failed to load style seed, using fallback:', error);
    
    // Fallback style seed
    return `Ultra-premium Pixar 3D animation style with soft, diffused studio lighting and warm golden hour ambiance. 
    Warm pastel palette with rich, saturated colors and smooth gradient transitions. 
    Clean, smooth surface definitions with rounded, organic forms and gentle curves.
    Bright, expressive eyes that sparkle with life and curiosity, gentle genuine smile that radiates warmth.
    Professional studio-grade composition with perfect centering and balanced visual weight.
    Clean, simple backgrounds that don't compete with character.`;
  }
}

/**
 * Create character sheet for series bible
 */
export function createCharacterSheet(data: {
  descriptor: string;
  uploadedImageUrl?: string;
  pixarImageUrl?: string;
  imageSeed?: string;
  referenceImageUrl?: string;
  childName: string;
  interests: string[];
  tone: string;
}) {
  return {
    visual: {
      descriptor: data.descriptor,
      uploadedImageUrl: data.uploadedImageUrl,
      pixarImageUrl: data.pixarImageUrl,
      imageSeed: data.imageSeed,
      referenceImageUrl: data.referenceImageUrl,
    },
    personality: {
      traits: ['curious', 'kind', 'adventurous', 'imaginative'],
      interests: data.interests,
      tone: data.tone,
    },
    consistency: {
      lastUsedSeed: data.imageSeed,
      generationSettings: {
        model: 'dall-e-3',
        size: '1024x1024',
        quality: 'hd',
        style: 'vivid',
      },
    },
  };
}

/**
 * Helper to get character descriptor from series bible
 */
export function getCharacterDescriptor(seriesId: string): Promise<string | null> {
  // This will be implemented in the storage layer
  // For now, return null to maintain existing behavior
  return Promise.resolve(null);
}

/**
 * Build final prompt with style seed + descriptor + scene
 */
export function buildImagePrompt(options: {
  styleSeed: string;
  characterDescriptor: string;
  sceneContext?: string;
  orientation?: 'portrait' | 'landscape';
  imageType?: 'cover' | 'story' | 'episode';
}) {
  const { styleSeed, characterDescriptor, sceneContext, orientation = 'portrait', imageType = 'cover' } = options;
  
  let compositionGuidance = '';
  if (orientation === 'portrait') {
    compositionGuidance = 'Portrait orientation showing head and shoulders, character perfectly centered in frame';
  } else {
    compositionGuidance = 'Landscape orientation with full scene composition, character integrated naturally in environment';
  }
  
  let typeSpecificGuidance = '';
  switch (imageType) {
    case 'cover':
      typeSpecificGuidance = 'Premium cover illustration quality suitable for children\'s books';
      break;
    case 'story':
      typeSpecificGuidance = 'Story illustration showing character in action or interaction';
      break;
    case 'episode':
      typeSpecificGuidance = 'Episode scene illustration with rich environmental detail';
      break;
  }
  
  return `${styleSeed}

CHARACTER DETAILS:
${characterDescriptor}

${sceneContext ? `SCENE CONTEXT:\n${sceneContext}\n\n` : ''}

COMPOSITION:
${compositionGuidance}
${typeSpecificGuidance}

CRITICAL REQUIREMENTS:
- Maintain exact character consistency from the descriptor
- NO TEXT, NO WORDS, NO LETTERS, NO WATERMARKS anywhere
- Professional children's book illustration quality
- Clean, engaging, and age-appropriate for bedtime stories`;
}