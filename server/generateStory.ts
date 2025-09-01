import OpenAI from 'openai';
import { getTextModelFor } from '../lib/model_routing';
import { compileStoryPrompt } from '../lib/prompt_compiler';
import { buildVisualDescriptor } from '../lib/quality';
import { compileImagePrompt, generateSceneSnippet, loadImageRoles } from '../lib/image_generation';
import { costTracker } from './costTracker';
import { STORY_SYSTEM, ILLUST_GUIDE } from './llm/prompts';
import { characterFingerprint } from './illustrations/consistency';
import { writeStoryWithQuality, type StoryPlan, type StoryType } from './llm/storyWriter';
import { callLLM } from './llm/model';
import { storyToSsml } from './llm/ssml';
import { synthesizeTTS } from './audio/tts';
import { 
  createLCECharacter, 
  calculateIllustrationCount, 
  generateSeed, 
  generateSampleCapMessage,
  type LCEInput
} from '../lib/legendary_character_engine';

/**
 * Generate story content and images for a story order
 */
export async function generateStoryAsync(
  orderId: string, 
  storyOrder: any, 
  storage: any,
  openai: OpenAI
) {
  const startTime = Date.now();
  
  try {
    console.log(`[Story + Art Orchestrator] Starting for order ${orderId}`);
    console.log(`[Story + Art Orchestrator] Order details:`, {
      childName: storyOrder.childName,
      age: storyOrder.age,
      storyType: storyOrder.storyType,
      storyLength: storyOrder.storyLength,
      hasIllustration: storyOrder.hasIllustration,
      includeAudio: storyOrder.includeAudio
    });
    
    // Create LCE character from story order
    const lceInput: LCEInput = {
      child_name: storyOrder.childName,
      age: storyOrder.age,
      gender: storyOrder.gender || "skip",
      pronouns: storyOrder.pronouns || { subject: "they", object: "them", possessive: "their" },
      skin_tone: storyOrder.skinTone || "medium skin",
      hair: {
        color: storyOrder.hairColor || "brown",
        style: storyOrder.hairStyle || "wavy",
        length: storyOrder.hairLength || "shoulder-length"
      },
      eye_color: storyOrder.eyeColor || "brown",
      outfit: {
        top: {
          type: storyOrder.outfitTop || "t-shirt",
          color: storyOrder.outfitTopColor || "blue",
          pattern: storyOrder.outfitTopPattern || "solid"
        },
        bottom: {
          type: storyOrder.outfitBottom || "pants",
          color: storyOrder.outfitBottomColor || "dark blue"
        },
        shoes: {
          type: storyOrder.shoesType || "sneakers",
          color: storyOrder.shoesColor || "white"
        }
      },
      interests: Array.isArray(storyOrder.interests) ? storyOrder.interests : [storyOrder.interests],
      setting: storyOrder.setting || "magical bedroom adventure",
      lesson_focus: storyOrder.lessonFocus || "habit1",
      story_mode: storyOrder.storyMode || "single",
      story_length_pages: storyOrder.pages || 4,
      ending_mode: storyOrder.endingMode || "resolution",
      addon_images: storyOrder.addonImages || "none",
      addon_voice: storyOrder.includeAudio || false
    };
    
    // Create LCE character with visual lock
    const lceCharacter = createLCECharacter(lceInput);
    console.log(`[LCE] Character locked with ID: ${lceCharacter.character_id}`);
    
    // Convert LCE input to StoryPlan for quality wrapper
    const storyPlan: StoryPlan = convertLCEToStoryPlan(lceInput, lceCharacter);
    
    // Use quality wrapper for story generation with story type specific guardrails
    console.log(`[Story + Art Orchestrator] Using quality wrapper for ${storyPlan.storyType || 'single'} story generation`);
    const { title, story, wordCount, diagnostics } = await writeStoryWithQuality(storyPlan, {
      callLLM,
      // Let story type determine appropriate quality guardrails
    });
    
    console.log(`[Story + Art Orchestrator] Quality story generated: ${wordCount} words`);
    console.log(`[Story + Art Orchestrator] Story diagnostics:`, diagnostics);
    
    // Create story JSON structure compatible with existing system
    const storyJson = {
      title,
      story_full: {
        title,
        sections: [{ text: story }]
      },
      lce_character: lceCharacter,
      illustrations: generateIllustrationPlaceholders(lceInput.story_length_pages || 4),
      word_count: wordCount,
      state: "paywall_ready"
    };
    
    // Track cost for story generation  
    costTracker.logTextGeneration({
      model: process.env.MODEL_TEXT_PROSE || "gpt-4o",
      inputTokens: 150, // Estimate
      outputTokens: story.length / 4, // Rough estimate
      purpose: `Story generation (${lceInput.story_mode} mode)`
    });
    
    // Generate illustration briefs using the new ILLUST_GUIDE system
    const illustrationBriefs = await makeIllustrationBriefs(storyJson, openai);
    console.log(`[LEGENDARY] Generated ${illustrationBriefs.length} illustration briefs`);
    
    // Convert story JSON to readable format with character intro card
    const formattedStoryContent = formatStoryWithCharacterIntro(storyJson);
    
    // Build visual descriptor from LCE character
    const visualDescriptor = buildVisualDescriptorFromLCE(storyJson.lce_character);
    
    // Update story order with enhanced content
    await storage.updateStoryOrder(orderId, {
      storyContent: formattedStoryContent,
      storyJson: JSON.stringify(storyJson), // Save full JSON for later use
      visualDescriptor,
      characterDescription: visualDescriptor,
      lceCharacter: JSON.stringify(storyJson.lce_character),
      status: 'generating_images'
    });
    
    // Generate scene-by-scene illustrations using LCE consistency
    const imageUrls = [];
    const illustrations = storyJson.illustrations || [];
    console.log(`[Story + Art Orchestrator] Generating ${illustrations.length} LCE-consistent images`);
    
    // Use LCE character for consistent image generation
    const lceChar = storyJson.lce_character;
    
    // Generate images for each illustration from the story JSON
    for (let i = 0; i < illustrations.length; i++) {
      const illustration = illustrations[i];
      
      // Generate stable seed for this specific illustration
      const seed = generateSeed(lceChar.character_id, orderId, `p${illustration.for_pages[0]}`);
      
      // Build LCE-enhanced prompt
      const enhancedPrompt = buildLCEImagePrompt(illustration, lceChar, seed);
      
      console.log(`[Story + Art Orchestrator] Generating scene ${i + 1}: ${illustration.scene ? illustration.scene.substring(0, 50) : `Pages ${illustration.for_pages.join('-')}`}...`);
      console.log(`[LCE] Using seed ${seed} for character consistency`);
      
      try {
        const imageResponse = await openai.images.generate({
          model: 'dall-e-3',
          prompt: enhancedPrompt,
          n: 1,
          size: '1024x1024',
          quality: 'hd'
        });
        
        const imageUrl = imageResponse.data?.[0]?.url;
        if (imageUrl) {
          imageUrls.push(imageUrl);
          costTracker.logImageGeneration({
            model: 'dall-e-3',
            size: '1024x1024',
            quality: 'hd',
            prompt: enhancedPrompt
          });
        }
      } catch (imageError) {
        console.error(`[Story + Art Orchestrator] Failed to generate scene ${i + 1} image:`, imageError);
      }
    }
    
    console.log(`[Story Generation] Generated ${imageUrls.length} images`);
    
    // Update with images
    await storage.updateStoryOrder(orderId, {
      illustrationUrl: imageUrls[0], // Cover image
      illustrationPages: imageUrls.slice(1), // Other images
      status: storyOrder.includeAudio ? 'generating_audio' : 'completed'
    });
    
    // Generate premium narration if voice add-on purchased
    if (storyOrder.includeAudio && storyOrder.voiceType) {
      console.log(`[Story Generation] Generating premium SSML narration with voice: ${storyOrder.voiceType}`);
      
      try {
        const setPieceHint = storyPlan.beats?.set_piece || "";
        const audioInfo = await maybeGenerateNarration(story, setPieceHint, storyOrder.voiceType);
        
        // Update order with narration URL if successfully generated
        if (audioInfo.url) {
          await storage.updateStoryOrder(orderId, { 
            audioUrl: audioInfo.url,
            ssmlContent: audioInfo.ssml
          });
        }
      } catch (audioError) {
        console.error(`[Story Generation] Premium narration failed for order ${orderId}:`, audioError);
        // Continue without failing the whole order
      }
    }
    
    // Legacy audio fallback if needed
    if (storyOrder.includeAudio && storyOrder.voiceType && !storyOrder.audioUrl) {
      console.log(`[Story Generation] Fallback to legacy audio generation`);
      try {
        // Map voice types to OpenAI voices
        const voiceMap: Record<string, string> = {
          'professional': 'alloy',
          'american-male': 'onyx',
          'american-female': 'nova',
          'british-male': 'onyx',
          'british-female': 'fable',
          'child': 'nova'
        };
        
        const voice = voiceMap[storyOrder.voiceType] || 'alloy';
        
        const audioResponse = await openai.audio.speech.create({
          model: 'tts-1-hd',
          voice: voice as any,
          input: formattedStoryContent,
          speed: 0.95 // Slightly slower for bedtime stories
        });
        
        // Convert to buffer and save
        const buffer = Buffer.from(await audioResponse.arrayBuffer());
        const audioFileName = `${orderId}.mp3`;
        
        // In production, this would save to cloud storage
        // For now, we'll store a placeholder URL
        const audioUrl = `/api/audio/${audioFileName}`;
        
        await storage.updateStoryOrder(orderId, { 
          audioUrl,
          status: 'completed'
        });
        
        costTracker.logTTSGeneration({
          model: 'tts-1-hd',
          characters: formattedStoryContent.length
        });
        console.log(`[Story Generation] Audio generated successfully`);
      } catch (audioError) {
        console.error('[Story Generation] Audio generation failed:', audioError);
        // Don't fail the whole order if audio fails
        await storage.updateStoryOrder(orderId, { status: 'completed' });
      }
    }
    
    const elapsedMs = Date.now() - startTime;
    console.log(`[Story Generation] Completed successfully for order ${orderId} in ${elapsedMs}ms`);
    
  } catch (error) {
    const elapsedMs = Date.now() - startTime;
    console.error(`[Story Generation] Failed for order ${orderId} after ${elapsedMs}ms:`, error);
    console.error(`[Story Generation] Error stack:`, error instanceof Error ? error.stack : 'No stack trace');
    
    await storage.updateStoryOrder(orderId, {
      status: 'failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Generate premium SSML narration with voice synthesis
 * Wired to voice add-on entitlement
 */
async function maybeGenerateNarration(
  storyText: string, 
  setPieceHint?: string,
  voiceType?: string
): Promise<{ url?: string; ssml: string; placeholder?: boolean }> {
  try {
    console.log(`[Premium Narration] Generating SSML with set-piece hint: "${setPieceHint}"`);
    
    // Generate premium SSML with whispers, emphasis, and music cues
    const ssml = storyToSsml(storyText, { 
      setPieceHint, 
      musicCue: true,
      rate: "medium",
      volume: "medium"
    });
    
    console.log(`[Premium Narration] SSML generated (${ssml.length} chars, has whisper: ${ssml.includes('whispered')})`);
    
    // Synthesize audio using provider-agnostic TTS
    const ttsVoice = voiceType || process.env.TTS_VOICE || "warm_parent";
    const audio = await synthesizeTTS({ ssml, voice: ttsVoice });
    
    console.log(`[Premium Narration] Audio synthesized (${audio.audioBuffer.length} bytes, ${audio.mimeType})`);
    
    // TODO: Persist audioBuffer to storage (S3, GCS, etc.) and save URL on the order
    // Example:
    // const url = await storage.saveAudio(orderId, audio.audioBuffer, audio.mimeType);
    // return { url, ssml };
    
    // For now, return placeholder indicating narration was generated
    return { 
      ssml,
      placeholder: true 
    };
    
  } catch (error) {
    console.error('[Premium Narration] Generation failed:', error);
    throw error;
  }
}

/**
 * Generate illustration briefs from story JSON using enhanced ILLUST_GUIDE
 */
async function makeIllustrationBriefs(storyJson: any, openai: OpenAI): Promise<any[]> {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: ILLUST_GUIDE },
        { role: 'user', content: `STORY_JSON:\n${JSON.stringify(storyJson)}` }
      ],
      max_completion_tokens: 800, // Updated for consistency with GPT-5 compatibility
      response_format: { type: "json_object" }
    });

    const content = response.choices[0]?.message?.content?.trim() || '';
    try {
      const briefs = JSON.parse(content);
      return Array.isArray(briefs) ? briefs : [];
    } catch (parseError) {
      console.error('[LEGENDARY] Failed to parse illustration briefs JSON:', parseError);
      return [];
    }
  } catch (error) {
    console.error('[LEGENDARY] Failed to generate illustration briefs:', error);
    return [];
  }
}

/**
 * Format story JSON into readable content with character intro card
 * Handles both new prompt format and legacy format
 */
export function formatStoryWithCharacterIntro(storyJson: any): string {
  let title = '';
  let logline = '';
  let storyText = '';
  
  // Handle new prompt formats
  if (storyJson.story_sample) {
    // Sample mode format
    title = storyJson.title || 'Untitled Story';
    logline = storyJson.logline || '';
    storyText = storyJson.story_sample.text || '';
  } else if (storyJson.story_full) {
    // Single/full story mode format
    title = storyJson.story_full.title || storyJson.title || 'Untitled Story';
    logline = storyJson.logline || '';
    
    // Combine sections into story text
    if (storyJson.story_full.sections && Array.isArray(storyJson.story_full.sections)) {
      storyText = storyJson.story_full.sections.map((section: any) => section.text || '').join('\n\n');
    }
  } else {
    // Legacy format fallback
    title = storyJson.title || 'Untitled Story';
    logline = storyJson.logline || '';
    
    const chapters = storyJson.chapters || [];
    storyText = chapters.map((chapter: any) => {
      let chapterText = '';
      if (chapter.heading) {
        chapterText += `## ${chapter.heading}\n\n`;
      }
      chapterText += chapter.text || '';
      return chapterText;
    }).join('\n\n');
    
    if (storyJson.closing) {
      storyText += `\n\n${storyJson.closing}`;
    }
  }
  
  let formatted = `# ${title}\n\n`;
  
  if (logline) {
    formatted += `*${logline}*\n\n`;
  }
  
  // Add character intro card (legacy format)
  const intro = storyJson.character_intro;
  if (intro) {
    formatted += `## Meet ${intro.name}!\n\n`;
    formatted += `**Age:** ${intro.age}\n\n`;
    if (intro.traits && intro.traits.length > 0) {
      formatted += `**Traits:** ${intro.traits.join(', ')}\n\n`;
    }
    if (intro.signature_outfit) {
      formatted += `**Signature outfit:** ${intro.signature_outfit}\n\n`;
    }
    if (intro.favorite_items && intro.favorite_items.length > 0) {
      formatted += `**Favorite items:** ${intro.favorite_items.join(', ')}\n\n`;
    }
    formatted += `---\n\n`;
  }
  
  // Add the main story content
  if (storyText) {
    formatted += `${storyText}\n\n`;
  }
  
  formatted += `*The End.*`;
  
  return formatted;
}

/**
 * Build scene-specific prompt with character consistency using fingerprint
 */
function buildScenePrompt(brief: any, characterIntro: any, visualDescriptor: string, styleSeed: number, spec?: any): string {
  // Get the character fingerprint for absolute consistency
  const fingerprint = characterFingerprint(spec || {}, characterIntro || {});
  
  // Only use outfit_override if explicitly provided
  const outfit = brief.outfit_override || brief.outfit || characterIntro.signature_outfit || 'their favorite outfit';
  const setting = brief.setting || 'magical adventure setting';
  const shot = brief.shot || 'medium shot';
  
  // Enhanced negative prompts to block collages/moodboards
  const negativePrompts = brief.negative || 
    "blurry, text artifacts, extra limbs, inconsistent character, distorted face, scary elements, " +
    "collage, mood board, grid, reference sheet, color swatches, inset frames, UI text, labels, watermarks, " +
    "multiple panels, split screen, comparison chart, style guide, character sheet";
  
  return `Single cinematic frame. One child only. Same face and proportions across all scenes.

${fingerprint}

${brief.scene}. 

CURRENT SCENE:
- Outfit for this scene: ${outfit}
- Setting: ${setting}
- Shot type: ${shot}
- Style: Pixar-inspired, bedtime palette, soft rim lighting, expressive eyes
- Style seed: ${styleSeed} (for character consistency)

CHARACTER MUST MATCH: ${fingerprint}

NEGATIVE PROMPTS: ${negativePrompts}

Create a warm, magical illustration that maintains perfect character consistency.`;
}

// Simple hash function for consistent seeds
export function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash;
}

/**
 * Build story specification for the new LCE system
 */
export function buildStorySpecification(lceInput: LCEInput, lceCharacter: any): string {
  const samplesUsed = 0; // TODO: Get from storage/session
  const sampleCapMessage = generateSampleCapMessage(samplesUsed);
  
  return `
STORY_ORCHESTRATOR_REQUEST:
{
  "lce_input": ${JSON.stringify(lceInput)},
  "character_locked": ${JSON.stringify(lceCharacter)},
  "samples_used": ${samplesUsed},
  "required_state": "paywall_ready"
}

Generate a ${lceInput.story_mode} story following the complete Story + Art Orchestrator specification.
Use the exact output contract for "${lceInput.story_mode}" mode.
Ensure proper illustration density and LCE consistency.
Sample cap message should be: "${sampleCapMessage}"
  `.trim();
}

/**
 * Map story mode to story plan for model selection
 */
export function determineStoryPlan(storyMode: string): 'sample' | 'paid_oneoff' | 'subscriber' | 'default' {
  switch (storyMode) {
    case 'sample':
      return 'sample';
    case 'single':
    case 'pack':
      return 'paid_oneoff';
    case 'monthly':
      return 'subscriber';
    default:
      return 'default';
  }
}

/**
 * Build visual descriptor from LCE character for backwards compatibility
 */
function buildVisualDescriptorFromLCE(lceCharacter: any): string {
  if (!lceCharacter || !lceCharacter.visual_lock) {
    return 'a curious child with bright eyes and a warm smile';
  }
  
  const lock = lceCharacter.visual_lock;
  const hairDesc = `${lock.hair.style} ${lock.hair.color} hair`;
  const outfitDesc = `${lock.outfit.top.color} ${lock.outfit.top.type} with ${lock.outfit.top.pattern} pattern`;
  const shoesDesc = `${lock.outfit.shoes.color} ${lock.outfit.shoes.type}`;
  
  return `a child with ${lock.skin_tone}, ${lock.eyes}, ${hairDesc}, wearing ${outfitDesc} and ${shoesDesc}`;
}

/**
 * Convert LCE input to StoryPlan for quality wrapper
 */
function convertLCEToStoryPlan(lceInput: any, lceCharacter: any): StoryPlan {
  const interests = Array.isArray(lceInput.interests) ? lceInput.interests.join(", ") : lceInput.interests || "adventure";
  
  // Map story_mode to storyType for quality wrapper
  const storyTypeMap: Record<string, StoryType> = {
    'sample': 'sample',
    'preview': 'preview', 
    'single': 'single',
    'pack': 'single', // Pack stories are essentially single stories
    'monthly': 'monthly',
    'subscription': 'subscription'
  };
  
  const storyType = storyTypeMap[lceInput.story_mode] || 'single';
  
  return {
    title: `${lceInput.child_name} and the Magical Adventure`,
    child: { 
      name: lceInput.child_name,
      age: lceInput.age 
    },
    preferences: {
      loves: [interests],
      tone: { wonder: "high", humor: "medium", cozy: "high" }
    },
    beats: {
      cold_open: `${lceInput.child_name} discovers something amazing related to ${interests}`,
      promise: `A wonderful adventure awaits with ${interests}`,
      call: `${lceInput.child_name} decides to explore and learn`,
      two_obstacles: [
        `A small challenge that makes ${lceInput.child_name} think creatively`,
        `A moment where ${lceInput.child_name} shows kindness and courage`
      ],
      mentor: `A wise friend helps ${lceInput.child_name} understand something important`,
      set_piece: `The most exciting part of the adventure with ${interests}`,
      soft_landing: `${lceInput.child_name} feels peaceful and ready for sleep`
    },
    refrain: `${lceInput.child_name} smiled, knowing every dream can come true`,
    storyType: storyType,
    episodeNumber: lceInput.episode_number,
    isFinale: lceInput.is_finale
  };
}

/**
 * Generate illustration placeholders for compatibility with existing system
 */
function generateIllustrationPlaceholders(pageCount: number) {
  const illustrations = [];
  const illustrationCount = Math.max(1, Math.floor(pageCount / 2));
  
  for (let i = 0; i < illustrationCount; i++) {
    const startPage = (i * 2) + 1;
    const endPage = Math.min(startPage + 1, pageCount);
    
    illustrations.push({
      for_pages: [startPage, endPage],
      scene: `Illustration for pages ${startPage}-${endPage}`,
      character_pose: "engaging with the story elements",
      environment: "magical adventure setting",
      style: "pixar-like, warm cinematic lighting",
      framing: "compose safe for 16:9 and 4:5 crops"
    });
  }
  
  return illustrations;
}

/**
 * Build LCE-enhanced image prompt with perfect character consistency
 */
export function buildLCEImagePrompt(illustration: any, lceCharacter: any, seed: number): string {
  const lock = lceCharacter.visual_lock;
  const childName = lceCharacter.character_id.substring(0, 8); // Use character ID as name fallback
  
  // Build character fingerprint
  const fingerprint = `${childName}, ${lock.skin_tone}, ${lock.eyes}, ${lock.hair.style} ${lock.hair.color} hair`;
  
  // Build outfit description
  const outfitDesc = `${lock.outfit.top.color} ${lock.outfit.top.type} with ${lock.outfit.top.pattern} pattern, ${lock.outfit.bottom.color} ${lock.outfit.bottom.type}, ${lock.outfit.shoes.color} ${lock.outfit.shoes.type}`;
  
  // Get scene and environment
  const scene = illustration.scene || illustration.character_pose || "child in a magical moment";
  const environment = illustration.environment || lock.environment.scene;
  
  return `Single cinematic frame. One child only. Same face and proportions.

LOCKED CHARACTER: ${fingerprint}, wearing ${outfitDesc}

SCENE: ${scene}

ENVIRONMENT: ${environment}
- Time: ${lock.environment.time_of_day}
- Palette: ${lock.environment.palette_notes}
- Shot: medium shot, ${illustration.framing || "compose safe for 16:9 and 4:5 crops"}

STYLE: Pixar-inspired, warm cinematic lighting, soft depth-of-field, expressive eyes, magical sparkles
CHARACTER CONSISTENCY SEED: ${seed}

NEGATIVE PROMPTS: blurry, text artifacts, extra limbs, inconsistent character, distorted face, collage, mood board, grid, reference sheet, color swatches, inset frames, UI text, labels, watermarks, multiple panels, split screen, style guide, pattern mismatch, wrong colors, logos/brands, age-inappropriate, extra fingers

Create a warm, magical illustration maintaining perfect LCE character consistency.`;
}