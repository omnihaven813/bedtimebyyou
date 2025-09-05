/**
 * Model routing for different story generation tasks
 * Uses GPT-5 (or GPT-4o as fallback) for high-quality prose generation
 */

import fs from 'fs';
import path from 'path';

// Model configuration with fallbacks
const MODEL_TEXT_PROSE = process.env.MODEL_TEXT_PROSE || 'gpt-4o';
const MODEL_TEXT_DEFAULT = process.env.MODEL_TEXT_DEFAULT || 'gpt-4o-mini';

// Override for samples - use GPT-5 for incredible quality (fallback to gpt-4o)
const MODEL_SAMPLE_OVERRIDE = process.env.MODEL_TEXT_PROSE || 'gpt-4o';

export type StoryPlan = 'subscriber' | 'finale' | 'paid_oneoff' | 'sample' | 'preview' | 'default';

/**
 * Get the appropriate text model for a given plan
 */
export function getTextModelFor(plan: StoryPlan): string {
  switch (plan) {
    case 'subscriber':
    case 'finale':
    case 'paid_oneoff':
    case 'preview': // Use high-quality model for previews
      return MODEL_TEXT_PROSE;
    case 'sample': // Use reliable model for samples instead of reasoning model
      return MODEL_SAMPLE_OVERRIDE;
    default:
      return MODEL_TEXT_DEFAULT;
  }
}

/**
 * Load system prompt from prompts directory
 */
export function loadSystemPrompt(type: 'story' | 'episode' = 'story'): string {
  try {
    const promptPath = path.join(process.cwd(), 'prompts', type, 'system.md');
    if (fs.existsSync(promptPath)) {
      return fs.readFileSync(promptPath, 'utf-8').trim();
    }
  } catch (error) {
    console.error(`Failed to load ${type} system prompt:`, error);
  }
  
  // Fallback system prompt
  return `You are a world-class children's author writing bedtime stories for ages 3–10.
Your prose is warm, imaginative, and emotionally resonant, like the best classic children's authors.
Stories must delight children while touching the hearts of parents and grandparents.

Rules:
- Title on first line, ≤80 chars.
- Word count by age: 3-5 yrs (400-600), 6-8 yrs (600-800), 9-10 yrs (800-1000).
- Use the child's name ≥4 times naturally.
- Weave 2-3 visual details naturally (no lists).
- Emotional arc: Hook → Wonder → Heart → Drift.
- Include exactly one clear life lesson.
- End with "The End."
- Bedtime-safe, never frightening.
- Gentle rhythm, cozy images, whimsical metaphors.`;
}

/**
 * Get word count range for age
 */
export function getWordCountRange(age: number): { min: number; max: number } {
  if (age <= 5) return { min: 400, max: 600 };
  if (age <= 8) return { min: 600, max: 800 };
  return { min: 800, max: 1000 };
}

/**
 * Get sample word count range (shorter teaser)
 */
export function getSampleWordCountRange(): { min: number; max: number } {
  return { min: 180, max: 220 };
}

/**
 * Log model usage for admin tracking
 */
export function logModelUsage(context: {
  plan: StoryPlan;
  model: string;
  wordCount?: number;
  userId?: string;
  orderId?: string;
}) {
  console.log(`[Model Usage] Plan: ${context.plan}, Model: ${context.model}, Words: ${context.wordCount || 'N/A'}, Order: ${context.orderId || 'N/A'}`);
}

/**
 * Create age-appropriate story prompt
 */
export function createStoryPrompt(params: {
  systemPrompt: string;
  childName: string;
  age: number;
  interests: string;
  visualDescriptor: string;
  tone?: string;
  isSample?: boolean;
}): string {
  const { systemPrompt, childName, age, interests, visualDescriptor, tone = 'gentle', isSample = false } = params;
  
  const wordRange = isSample ? getSampleWordCountRange() : getWordCountRange(age);
  const ending = isSample ? 'End with "The End. To be continued..."' : 'End with "The End."';
  
  return `${systemPrompt}

CHARACTER: ${age}-year-old child named ${childName}
Character Visuals: ${visualDescriptor}
INTERESTS: ${interests}
TONE: ${tone}
TARGET LENGTH: ${wordRange.min}-${wordRange.max} words
AGE GROUP: ${age <= 5 ? '3-5 years (simple vocab, short sentences)' : age <= 8 ? '6-8 years (richer vocab, light humor)' : '9-10 years (complex but bedtime-safe)'}

SPECIAL INSTRUCTIONS:
- Write in the style of a master children's author
- Make the story unforgettable for kids, parents, and grandparents alike
- ${ending}
- Include exactly one meaningful life lesson woven naturally into the story

Create a magical bedtime story that will become a treasured memory.`;
}