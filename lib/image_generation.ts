/**
 * Enhanced image generation system for lifestyle Pixar illustrations
 * Supports 5-image sets for premium stories
 */

import fs from 'fs';
import path from 'path';

export interface ImageRole {
  cover: string;
  lifestyle: string;
  conflict: string;
  resolution: string;
  drift: string;
}

export interface ImageConfig {
  sample: number;
  oneoff: number;
  pack: number;
  subscription_default: number;
  subscription_milestone: number;
  subscription_milestone_days: number[];
}

// Default image counts
import { appConfig } from "../server/lib/config";

export const IMAGE_CONFIG: ImageConfig = {
  sample: appConfig.illustrations.free,
  oneoff: appConfig.illustrations.paid,
  pack: appConfig.illustrations.paid,
  subscription_default: 2,
  subscription_milestone: appConfig.illustrations.paid,
  subscription_milestone_days: [7, 14, 21, 30]
};

/**
 * Load image role prompts from prompts/image/roles.json
 */
export function loadImageRoles(): ImageRole {
  try {
    const rolesPath = path.join(process.cwd(), 'prompts', 'image', 'roles.json');
    if (fs.existsSync(rolesPath)) {
      const rolesData = JSON.parse(fs.readFileSync(rolesPath, 'utf-8'));
      return rolesData as ImageRole;
    }
  } catch (error) {
    console.error('Failed to load image roles:', error);
  }
  
  // Fallback roles
  return {
    cover: "Pixar-style portrait of {{childName}} with {{visualDescriptor}}. Head-and-shoulders close-up, expressive face, warm smile. Background softly blurred, dreamy lighting. No text.",
    lifestyle: "Pixar-style illustration of {{childName}} with {{visualDescriptor}}. Scene: {{sceneSnippet}}. Full body or ¾ view, playful action, environment/props. Cinematic, soft whimsical lighting. No text.",
    conflict: "Pixar-style illustration of {{childName}} with {{visualDescriptor}}. Scene: safe conflict moment (e.g., ball stuck, toy missing, silly obstacle). Determined/curious expression, props show challenge. No text.",
    resolution: "Pixar-style illustration of {{childName}} with {{visualDescriptor}}. Scene: solving the problem with kindness, courage, patience, or gratitude. Joyful body language; environment reflects harmony. Soft glow. No text.",
    drift: "Pixar-style illustration of {{childName}} with {{visualDescriptor}}. Scene: cozy nighttime wind-down (relaxing, stars, lamp light). Calm and peaceful. Warm pastel palette. No text."
  };
}

/**
 * Generate scene snippet based on story content or interests
 */
export function generateSceneSnippet(interests: string, storyContent?: string): string {
  // If we have story content, try to extract a scene
  if (storyContent) {
    // Look for action words and scenes in the story
    const scenes = storyContent.match(/[^.!?]*(?:playing|running|exploring|discovering|finding|building|creating)[^.!?]*[.!?]/gi);
    if (scenes && scenes.length > 0) {
      return scenes[0].trim().replace(/[.!?]+$/, '');
    }
  }
  
  // Generate based on interests
  const interestsLower = interests.toLowerCase();
  if (interestsLower.includes('golf')) return 'playing golf on a magical course with a shimmering golf ball';
  if (interestsLower.includes('soccer')) return 'kicking a colorful soccer ball in an enchanted meadow';
  if (interestsLower.includes('art')) return 'painting on an easel with magical floating colors and brushes';
  if (interestsLower.includes('dinosaur')) return 'exploring with friendly dinosaurs in a prehistoric wonderland';
  if (interestsLower.includes('unicorn')) return 'riding or playing with sparkling unicorns in an enchanted forest';
  if (interestsLower.includes('music')) return 'playing musical instruments with magical notes floating around';
  if (interestsLower.includes('dance')) return 'dancing gracefully with sparkles and motion lines';
  if (interestsLower.includes('cooking')) return 'cooking in a magical kitchen with floating ingredients';
  if (interestsLower.includes('space')) return 'exploring the cosmos with friendly aliens and twinkling stars';
  if (interestsLower.includes('ocean')) return 'swimming with dolphins and colorful fish in crystal-clear waters';
  
  return `engaging in magical activities related to ${interests}`;
}

/**
 * Compile image prompt with template variables
 */
export function compileImagePrompt(
  template: string,
  variables: {
    childName: string;
    visualDescriptor: string;
    sceneSnippet?: string;
  }
): string {
  let prompt = template
    .replace(/{{childName}}/g, variables.childName)
    .replace(/{{visualDescriptor}}/g, variables.visualDescriptor);
  
  if (variables.sceneSnippet) {
    prompt = prompt.replace(/{{sceneSnippet}}/g, variables.sceneSnippet);
  }
  
  return prompt;
}

/**
 * Get image count for story type and day
 */
export function getImageCount(
  storyType: 'sample' | 'oneoff' | 'pack' | 'subscription',
  dayNumber?: number
): number {
  switch (storyType) {
    case 'sample':
      return IMAGE_CONFIG.sample;
    case 'oneoff':
    case 'pack':
      return IMAGE_CONFIG.oneoff;
    case 'subscription':
      if (dayNumber && IMAGE_CONFIG.subscription_milestone_days.includes(dayNumber)) {
        return IMAGE_CONFIG.subscription_milestone;
      }
      return IMAGE_CONFIG.subscription_default;
    default:
      return 1;
  }
}

/**
 * Get image roles for story type
 */
export function getImageRoles(
  storyType: 'sample' | 'oneoff' | 'pack' | 'subscription',
  imageCount: number
): (keyof ImageRole)[] {
  if (imageCount === 1) {
    return ['lifestyle']; // Single lifestyle image for samples
  }
  
  if (imageCount === 2) {
    return ['lifestyle', 'drift']; // Subscription default
  }
  
  if (imageCount === 5) {
    return ['cover', 'lifestyle', 'conflict', 'resolution', 'drift']; // Full premium set
  }
  
  // Fallback for other counts
  return ['lifestyle'];
}

/**
 * Validate if image is headshot-only (for retry logic)
 */
export function isHeadshotOnly(imageUrl: string): Promise<boolean> {
  // This would typically use computer vision to detect if image shows full body
  // For now, return false (assume all images are lifestyle)
  return Promise.resolve(false);
}

/**
 * Calculate image similarity score against baseline
 */
export function calculateImageSimilarity(imageUrl: string, baselineUrl: string): Promise<number> {
  // This would typically use computer vision similarity comparison
  // For now, return a default score
  return Promise.resolve(0.85);
}