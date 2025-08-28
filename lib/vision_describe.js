/**
 * Vision-based character descriptor extraction
 * Uses GPT-4 Vision to extract structured visual characteristics
 */

import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Extract structured visual descriptor from image
 * @param {string} imageUrl - URL or base64 image data
 * @returns {Promise<Object>} Structured descriptor with confidence scores
 */
export async function extractVisualDescriptor(imageUrl) {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a precise visual analysis system. Extract character features in a deterministic, structured way. Always use consistent terminology and confidence scoring (0.0-1.0).`
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this character image and extract visual features. Return a JSON object with this exact structure:
{
  "hair": {
    "color": "specific color name (e.g., dark brown, blonde, black)",
    "style": "specific style (e.g., wavy shoulder-length, short curly, straight bob)",
    "confidence": 0.0-1.0
  },
  "eyes": {
    "color": "specific color (e.g., hazel, blue, brown)",
    "shape": "shape descriptor (e.g., almond, round, hooded)",
    "confidence": 0.0-1.0
  },
  "skinTone": {
    "paletteName": "descriptive tone (e.g., fair, medium olive, deep brown)",
    "confidence": 0.0-1.0
  },
  "outfit": {
    "colors": ["primary color", "secondary color"],
    "items": ["item1", "item2"],
    "confidence": 0.0-1.0
  },
  "accessories": [
    {"type": "accessory type", "color": "color"}
  ],
  "ageGuess": {
    "years": estimated age as number,
    "confidence": 0.0-1.0
  },
  "overallStyle": {
    "keywords": ["keyword1", "keyword2", "keyword3"],
    "confidence": 0.0-1.0
  },
  "summaryText": "One concise sentence capturing the overall appearance.",
  "confidenceOverall": 0.0-1.0
}`
            },
            {
              type: "image_url",
              image_url: {
                url: imageUrl,
                detail: "high"
              }
            }
          ]
        }
      ],
      temperature: 0.1, // Low temperature for consistency
      max_tokens: 1000,
    });

    const content = response.choices[0].message.content;
    // Parse JSON response
    const descriptor = JSON.parse(content);
    
    // Validate structure
    if (!descriptor.hair || !descriptor.eyes || !descriptor.skinTone) {
      throw new Error('Invalid descriptor structure');
    }

    return descriptor;
  } catch (error) {
    console.error('Vision descriptor extraction failed:', error);
    // Return default descriptor on error
    return {
      hair: { color: "brown", style: "medium length", confidence: 0.5 },
      eyes: { color: "brown", shape: "almond", confidence: 0.5 },
      skinTone: { paletteName: "medium", confidence: 0.5 },
      outfit: { colors: ["blue"], items: ["shirt"], confidence: 0.5 },
      accessories: [],
      ageGuess: { years: 8, confidence: 0.5 },
      overallStyle: { keywords: ["friendly", "casual"], confidence: 0.5 },
      summaryText: "A friendly character with casual appearance.",
      confidenceOverall: 0.5
    };
  }
}

/**
 * Build a single-line descriptor string from structured data
 * @param {Object} descriptor - Structured descriptor object
 * @returns {string} Single-line prompt-ready descriptor
 */
export function buildCharacterDescriptor(descriptor) {
  const parts = [];
  
  // Hair
  if (descriptor.hair) {
    parts.push(`${descriptor.hair.color} ${descriptor.hair.style} hair`);
  }
  
  // Eyes
  if (descriptor.eyes) {
    parts.push(`${descriptor.eyes.color} eyes`);
  }
  
  // Skin tone
  if (descriptor.skinTone) {
    parts.push(`${descriptor.skinTone.paletteName} skin`);
  }
  
  // Outfit
  if (descriptor.outfit && descriptor.outfit.items.length > 0) {
    const outfitStr = descriptor.outfit.items.map((item, i) => {
      const color = descriptor.outfit.colors[i] || descriptor.outfit.colors[0];
      return color ? `${color} ${item}` : item;
    }).join(' + ');
    parts.push(outfitStr);
  }
  
  // Accessories
  if (descriptor.accessories && descriptor.accessories.length > 0) {
    const accessoryStr = descriptor.accessories
      .map(acc => `${acc.color || ''} ${acc.type}`.trim())
      .join(', ');
    parts.push(accessoryStr);
  }
  
  // Style keywords
  if (descriptor.overallStyle && descriptor.overallStyle.keywords.length > 0) {
    parts.push(descriptor.overallStyle.keywords.join(', '));
  }
  
  return parts.filter(p => p).join('; ');
}

/**
 * Estimate face confidence and background clutter from image
 * @param {string} imageUrl - Image to analyze
 * @returns {Promise<{faceConfidence: number, backgroundClutterScore: number}>}
 */
export async function analyzeImageQuality(imageUrl) {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this image quality. Return JSON:
{
  "faceConfidence": 0.0-1.0 (how clear/prominent is the face),
  "backgroundClutterScore": 0.0-1.0 (0=clean, 1=very cluttered)
}`
            },
            {
              type: "image_url",
              image_url: { url: imageUrl }
            }
          ]
        }
      ],
      temperature: 0.1,
      max_tokens: 100,
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error('Image quality analysis failed:', error);
    return { faceConfidence: 0.7, backgroundClutterScore: 0.3 };
  }
}

export default {
  extractVisualDescriptor,
  buildCharacterDescriptor,
  analyzeImageQuality
};