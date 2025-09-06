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
import { generateStory } from './lib/storyGenerator';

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
    
    // Convert gender field for new generator
    const childGender = storyOrder.gender === "girl" ? "girl" : 
                       storyOrder.gender === "boy" ? "boy" : "boy"; // Default to boy for non-binary/prefer-not-to-say
    
    // Parse interests from string or array
    const interests = Array.isArray(storyOrder.interests) 
      ? storyOrder.interests 
      : storyOrder.interests ? storyOrder.interests.split(',').map((s: string) => s.trim()) : [];
    
    // Map tone and generate story using new simplified generator
    const lessonMap: Record<string, string> = {
      gentle: "kindness and peaceful problem-solving",
      adventurous: "courage and exploration", 
      funny: "joy and laughter through friendship",
      educational: "learning and discovery"
    };
    
    console.log(`[New Story Generator] Generating story for ${storyOrder.childName} (${childGender})`);
    const { modelUsed, story } = await generateStory({
      childName: storyOrder.childName,
      childGender,
      interests,
      setting: storyOrder.setting || "a cozy magical bedroom where dreams come alive",
      themeOrLesson: lessonMap[storyOrder.tone || 'gentle'] || "kindness and courage",
      antagonistOrChallenge: storyOrder.occasion 
        ? `celebrating ${storyOrder.occasion} while solving a gentle challenge`
        : "a playful adventure that teaches valuable life lessons"
    });
    
    const wordCount = story.split(/\s+/).length;
    console.log(`[New Story Generator] Generated ${wordCount} words using ${modelUsed}`);
    
    // Create minimal character for backwards compatibility with illustration system
    const lceCharacter = {
      character_id: `${storyOrder.childName}-${Date.now()}`,
      visual_descriptor: `A ${childGender === 'girl' ? 'friendly young girl' : 'friendly young boy'} named ${storyOrder.childName}, age ${storyOrder.age}`,
      appearance: {
        age: storyOrder.age,
        gender: childGender,
        skin_tone: storyOrder.skinTone || "medium skin",
        hair: storyOrder.hairColor || "brown hair",
        eyes: storyOrder.eyeColor || "brown eyes"
      }
    };
    
    // Generate a simple title from the story content
    const title = `${storyOrder.childName}'s ${interests[0] || 'Magical'} Adventure`;
    
    // Create story JSON structure compatible with existing system
    const storyPages = Math.max(2, Math.min(storyOrder.pages || 4, 20)); // Default to 4 pages, max 20
    const storyJson = {
      title,
      story_full: {
        title,
        sections: [{ text: story }]
      },
      lce_character: lceCharacter,
      illustrations: generateIllustrationPlaceholders(storyPages),
      word_count: wordCount,
      state: "paywall_ready"
    };
    
    // Track cost for story generation  
    costTracker.logTextGeneration({
      model: modelUsed,
      inputTokens: 150, // Estimate
      outputTokens: story.length / 4, // Rough estimate
      purpose: `Story generation (${storyOrder.storyType || 'single'} mode)`
    });
    
    // Generate illustration briefs using the new ILLUST_GUIDE system
    const illustrationBriefs = await makeIllustrationBriefs(storyJson, openai, storyOrder);
    console.log(`[LEGENDARY] Generated ${illustrationBriefs.length} illustration briefs`);
    
    // Convert story JSON to readable format with character intro card
    const formattedStoryContent = formatStoryWithCharacterIntro(storyJson);
    
    // Build visual descriptor from LCE character
    const visualDescriptor = buildVisualDescriptorFromLCE(storyJson.lce_character);
    
    // Generate premium narration if voice add-on purchased (before image generation)
    let audioUrl = null;
    let ssmlContent = null;
    if (storyOrder.includeAudio && storyOrder.voiceType) {
      console.log(`[Story Generation] Generating premium SSML narration with voice: ${storyOrder.voiceType}`);
      
      try {
        const setPieceHint = "exciting adventure moment";
        const audioInfo = await maybeGenerateNarration(story, setPieceHint, storyOrder.voiceType);
        
        // Save narration info if successfully generated
        if (audioInfo.url) {
          audioUrl = audioInfo.url;
          ssmlContent = audioInfo.ssml;
          console.log(`[Story Generation] Premium narration generated successfully`);
        }
      } catch (audioError) {
        console.error(`[Story Generation] Premium narration failed for order ${orderId}:`, audioError);
        // Continue without failing the whole order
      }
    }
    
    // Update story order with enhanced content
    await storage.updateStoryOrder(orderId, {
      storyContent: formattedStoryContent,
      storyJson: JSON.stringify(storyJson), // Save full JSON for later use
      visualDescriptor,
      characterDescription: visualDescriptor,
      lceCharacter: JSON.stringify(storyJson.lce_character),
      audioUrl, // Include narration URL if generated
      ssmlContent, // Include SSML content if generated
      status: 'generating_images'
    });
    
    // Generate scene-by-scene illustrations using LCE consistency
    const imageUrls = [];
    // Use illustration briefs from the ILLUST_GUIDE system, fallback to story JSON illustrations
    const illustrations = illustrationBriefs.length > 0 ? illustrationBriefs : (storyJson.illustrations || []);
    console.log(`[Story + Art Orchestrator] Generating ${illustrations.length} LCE-consistent images (source: ${illustrationBriefs.length > 0 ? 'ILLUST_GUIDE' : 'storyJson'})`);
    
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
    
    // Update with images - story is now completed since narration was generated earlier
    await storage.updateStoryOrder(orderId, {
      illustrationUrl: imageUrls[0], // Cover image
      illustrationPages: imageUrls.slice(1), // Other images
      status: 'completed' // Always completed since narration was generated before image generation
    });
    
    // Story generation completed successfully
    console.log(`[Story Generation] Order ${orderId} completed with ${audioUrl ? 'premium narration' : 'story + images'}`);
    
    return orderId;
    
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
async function makeIllustrationBriefs(storyJson: any, openai: OpenAI, storyOrder?: any): Promise<any[]> {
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
      const illustrationArray = Array.isArray(briefs) ? briefs : (briefs.illustrations || []);
      
      // Validate that we got the expected number of illustrations for paid stories
      if (illustrationArray.length > 0) {
        console.log(`[LEGENDARY] Successfully generated ${illustrationArray.length} illustration briefs`);
        return illustrationArray;
      }
    } catch (parseError) {
      console.error('[LEGENDARY] Failed to parse illustration briefs JSON:', parseError);
      console.error('[LEGENDARY] Raw response content (first 500 chars):', content.substring(0, 500));
    }
  } catch (error) {
    console.error('[LEGENDARY] Failed to generate illustration briefs:', error);
  }
  
  // Fallback: Create briefs manually based on story type and payment status
  console.log('[LEGENDARY] Using fallback illustration brief generation');
  return createFallbackIllustrationBriefs(storyJson, storyOrder);
}

/**
 * Create fallback illustration briefs when LLM generation fails
 */
function createFallbackIllustrationBriefs(storyJson: any, storyOrder?: any): any[] {
  const characterId = storyJson.lce_character?.character_id || 'fallback_character';
  const childName = storyOrder?.childName || 'the child';
  
  // Determine if this is a paid story (should get 5 illustrations)
  const isPaidStory = storyOrder && (
    storyOrder.totalAmount > 0 || 
    storyOrder.hasExtraImages || 
    storyOrder.status === 'paid' ||
    (storyOrder.storyType === 'single' && storyOrder.totalAmount === 0) // Free test stories treated as paid for testing
  );
  
  console.log(`[LEGENDARY] Creating fallback briefs - isPaidStory: ${isPaidStory}, storyType: ${storyOrder?.storyType}, totalAmount: ${storyOrder?.totalAmount}`);
  
  if (isPaidStory) {
    // Paid story: Generate 5 premium illustrations (cover, lifestyle, conflict, resolution, drift)
    return [
      {
        for_pages: [1],
        seed: `${characterId}_cover`,
        character_pose: "confident and curious",
        expression: "bright smile with wonder in their eyes",
        environment: "magical bedroom with soft, warm lighting",
        must_match_visual_lock: {
          hair: storyJson.lce_character?.visual_lock?.hair || { color: "brown", style: "wavy" },
          outfit: storyJson.lce_character?.visual_lock?.outfit || {}
        },
        framing: "compose safe for 16:9 and 4:5 crops",
        caption: `Portrait of ${childName} ready for adventure`,
        role: "cover"
      },
      {
        for_pages: [1, 2],
        seed: `${characterId}_lifestyle_1`,
        character_pose: "actively exploring or playing",
        expression: "excited and engaged",
        environment: "adventure scene matching story interests",
        must_match_visual_lock: {
          hair: storyJson.lce_character?.visual_lock?.hair || { color: "brown", style: "wavy" },
          outfit: storyJson.lce_character?.visual_lock?.outfit || {}
        },
        framing: "compose safe for 16:9 and 4:5 crops",
        caption: `${childName} begins their adventure`,
        role: "lifestyle"
      },
      {
        for_pages: [3, 4],
        seed: `${characterId}_conflict`,
        character_pose: "thoughtful problem-solving stance",
        expression: "determined but gentle concentration",
        environment: "scene showing a mild, age-appropriate challenge",
        must_match_visual_lock: {
          hair: storyJson.lce_character?.visual_lock?.hair || { color: "brown", style: "wavy" },
          outfit: storyJson.lce_character?.visual_lock?.outfit || {}
        },
        framing: "compose safe for 16:9 and 4:5 crops",
        caption: `${childName} faces a gentle challenge`,
        role: "conflict"
      },
      {
        for_pages: [5, 6],
        seed: `${characterId}_resolution`,
        character_pose: "triumphant and helpful",
        expression: "proud smile showing growth and learning",
        environment: "scene showing successful problem resolution",
        must_match_visual_lock: {
          hair: storyJson.lce_character?.visual_lock?.hair || { color: "brown", style: "wavy" },
          outfit: storyJson.lce_character?.visual_lock?.outfit || {}
        },
        framing: "compose safe for 16:9 and 4:5 crops",
        caption: `${childName} successfully overcomes the challenge`,
        role: "resolution"
      },
      {
        for_pages: [7, 8],
        seed: `${characterId}_drift`,
        character_pose: "peaceful and content",
        expression: "calm and sleepy, ready for bed",
        environment: "cozy nighttime scene with soft lighting",
        must_match_visual_lock: {
          hair: storyJson.lce_character?.visual_lock?.hair || { color: "brown", style: "wavy" },
          outfit: storyJson.lce_character?.visual_lock?.outfit || {}
        },
        framing: "compose safe for 16:9 and 4:5 crops",
        caption: `${childName} settles down for peaceful dreams`,
        role: "drift"
      }
    ];
  } else {
    // Free sample: Generate 1 lifestyle illustration
    return [
      {
        for_pages: [1],
        seed: `${characterId}_sample`,
        character_pose: "actively exploring or playing",
        expression: "excited and curious",
        environment: "magical adventure scene",
        must_match_visual_lock: {
          hair: storyJson.lce_character?.visual_lock?.hair || { color: "brown", style: "wavy" },
          outfit: storyJson.lce_character?.visual_lock?.outfit || {}
        },
        framing: "compose safe for 16:9 and 4:5 crops",
        caption: `${childName} on a magical adventure`,
        role: "lifestyle"
      }
    ];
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
  // Handle both new LCE format and simple character format
  const lock = lceCharacter.visual_lock;
  const appearance = lceCharacter.appearance;
  const childName = lceCharacter.character_id ? lceCharacter.character_id.substring(0, 8) : 'child';
  
  // Build character fingerprint based on available data
  let fingerprint: string;
  let outfitDesc: string;
  
  if (lock) {
    // Use detailed lock if available
    fingerprint = `${childName}, ${lock.skin_tone}, ${lock.eyes}, ${lock.hair.style} ${lock.hair.color} hair`;
    outfitDesc = `${lock.outfit.top.color} ${lock.outfit.top.type} with ${lock.outfit.top.pattern} pattern, ${lock.outfit.bottom.color} ${lock.outfit.bottom.type}, ${lock.outfit.shoes.color} ${lock.outfit.shoes.type}`;
  } else if (appearance) {
    // Use simple appearance data
    fingerprint = `${childName}, ${appearance.skin_tone || 'medium skin'}, ${appearance.eyes || 'brown eyes'}, ${appearance.hair || 'brown hair'}`;
    // Simple outfit based on gender and age
    const gender = appearance.gender || 'child';
    outfitDesc = gender === 'girl' 
      ? 'colorful t-shirt with fun pattern, comfortable shorts, sneakers'
      : 'bright t-shirt with adventure design, comfy shorts, sneakers';
  } else {
    // Fallback to basic description
    fingerprint = lceCharacter.visual_descriptor || `${childName}, friendly young child`;
    outfitDesc = 'colorful comfortable clothes suitable for adventures';
  }
  
  // Get scene and environment
  const scene = illustration.scene || illustration.character_pose || "child in a magical moment";
  const environment = illustration.environment || (lock && lock.environment ? lock.environment.scene : "magical storybook setting");
  
  return `Single cinematic frame. One child only. Same face and proportions.

LOCKED CHARACTER: ${fingerprint}, wearing ${outfitDesc}

SCENE: ${scene}

ENVIRONMENT: ${environment}
- Time: ${lock && lock.environment ? lock.environment.time_of_day : 'golden hour'}
- Palette: ${lock && lock.environment ? lock.environment.palette_notes : 'warm, vibrant colors with soft lighting'}
- Shot: medium shot, ${illustration.framing || "compose safe for 16:9 and 4:5 crops"}

STYLE: Pixar-inspired, warm cinematic lighting, soft depth-of-field, expressive eyes, magical sparkles
CHARACTER CONSISTENCY SEED: ${seed}

NEGATIVE PROMPTS: blurry, text artifacts, extra limbs, inconsistent character, distorted face, collage, mood board, grid, reference sheet, color swatches, inset frames, UI text, labels, watermarks, multiple panels, split screen, style guide, pattern mismatch, wrong colors, logos/brands, age-inappropriate, extra fingers

Create a warm, magical illustration maintaining perfect LCE character consistency.`;
}