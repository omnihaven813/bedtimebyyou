import OpenAI from 'openai';
import { getTextModelFor } from '../lib/model_routing';
import { compileStoryPrompt } from '../lib/prompt_compiler';
import { buildVisualDescriptor } from '../lib/quality';
import { compileImagePrompt, generateSceneSnippet, loadImageRoles } from '../lib/image_generation';
import { costTracker } from './costTracker';
import { STORY_SYSTEM, ILLUST_GUIDE } from './llm/prompts';
import { characterFingerprint } from './illustrations/consistency';

/**
 * Generate story content and images for a story order
 */
export async function generateStoryAsync(
  orderId: string, 
  storyOrder: any, 
  storage: any,
  openai: OpenAI
) {
  try {
    console.log(`[Story Generation] Starting for order ${orderId}`);
    
    // Build visual descriptor for character
    const visualDescriptor = storyOrder.characterAnalysis || buildVisualDescriptor({
      skinTone: storyOrder.skinTone,
      hairColor: storyOrder.hairColor,
      hairStyle: storyOrder.hairStyle,
      eyeColor: storyOrder.eyeColor,
      outfit: 'colorful outfit'
    });
    
    console.log(`[Story Generation] Visual descriptor: ${visualDescriptor}`);
    
    // Build story specification for enhanced Legendary system
    const storySpec = `
STORY_SPEC:
Child: ${storyOrder.childName}, age ${storyOrder.age}
Interests: ${storyOrder.interests}
Occasion: ${storyOrder.occasion || 'bedtime adventure'}
Character Visuals: ${visualDescriptor}
Tone: gentle and exciting
Target Length: 4-6 chapters, 600-800 words total
    `.trim();
    
    // Generate story using enhanced Legendary system with GPT-5
    const model = getTextModelFor('paid_oneoff');
    console.log(`[LEGENDARY] Using model: ${model} for enhanced story generation`);
    
    const storyResponse = await openai.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: STORY_SYSTEM },
        { role: 'user', content: storySpec }
      ],
      temperature: 0.85,
      max_tokens: 2000,
      response_format: { type: "json_object" }
    });
    
    console.log(`[LEGENDARY] Story generation response received`);
    
    const storyContent = storyResponse.choices[0]?.message?.content || '';
    console.log(`[LEGENDARY] Raw story content: ${storyContent.substring(0, 200)}...`);
    
    // Parse the JSON response to extract story and character intro
    let storyJson;
    try {
      storyJson = JSON.parse(storyContent);
      console.log(`[LEGENDARY] Parsed story JSON successfully`);
      console.log(`[LEGENDARY] Character intro:`, JSON.stringify(storyJson.character_intro, null, 2));
    } catch (parseError) {
      console.error(`[LEGENDARY] Failed to parse story JSON:`, parseError);
      throw new Error('Story generation returned invalid JSON');
    }
    
    // Track cost for GPT-5 generation
    costTracker.logTextGeneration({
      model,
      inputTokens: 100, // Estimate
      outputTokens: storyContent.length / 4, // Rough estimate
      purpose: 'Story generation (GPT-5)'
    });
    
    // Generate illustration briefs using the new ILLUST_GUIDE system
    const illustrationBriefs = await makeIllustrationBriefs(storyJson, openai);
    console.log(`[LEGENDARY] Generated ${illustrationBriefs.length} illustration briefs`);
    
    // Convert story JSON to readable format with character intro card
    const formattedStoryContent = formatStoryWithCharacterIntro(storyJson);
    
    // Update story order with enhanced content
    await storage.updateStoryOrder(orderId, {
      storyContent: formattedStoryContent,
      storyJson: JSON.stringify(storyJson), // Save full JSON for later use
      visualDescriptor,
      characterDescription: visualDescriptor,
      characterIntro: JSON.stringify(storyJson.character_intro),
      status: 'generating_images'
    });
    
    // Generate scene-by-scene illustrations using character consistency
    const imageUrls = [];
    console.log(`[LEGENDARY] Generating ${illustrationBriefs.length} scene-specific images with character consistency`);
    
    // Use consistent style seed for character consistency
    const styleSeed = Math.abs(hashCode(storyOrder.childName + orderId)) % 1000000;
    
    // Build spec object for character fingerprint
    const spec = {
      child: {
        name: storyOrder.childName,
        age: storyOrder.age
      },
      skinTone: storyOrder.skinTone,
      hairColor: storyOrder.hairColor,
      hairStyle: storyOrder.hairStyle,
      eyeColor: storyOrder.eyeColor,
      interests: storyOrder.interests || [],
      baseOutfit: storyJson.character_intro?.signature_outfit
    };
    
    // Generate images for each illustration brief
    for (let i = 0; i < illustrationBriefs.length; i++) {
      const brief = illustrationBriefs[i];
      
      // Build enhanced prompt with character consistency
      const characterDetails = storyJson.character_intro;
      const enhancedPrompt = buildScenePrompt(brief, characterDetails, visualDescriptor, styleSeed, spec);
      
      console.log(`[LEGENDARY] Generating scene ${i + 1}: ${brief.scene.substring(0, 50)}...`);
      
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
        console.error(`[LEGENDARY] Failed to generate scene ${i + 1} image:`, imageError);
      }
    }
    
    console.log(`[Story Generation] Generated ${imageUrls.length} images`);
    
    // Update with images
    await storage.updateStoryOrder(orderId, {
      illustrationUrl: imageUrls[0], // Cover image
      illustrationPages: imageUrls.slice(1), // Other images
      status: storyOrder.includeAudio ? 'generating_audio' : 'completed'
    });
    
    // Generate audio if requested
    if (storyOrder.includeAudio && storyOrder.voiceType) {
      console.log(`[Story Generation] Generating audio narration with voice: ${storyOrder.voiceType}`);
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
    
    console.log(`[Story Generation] Completed successfully for order ${orderId}`);
    
  } catch (error) {
    console.error(`[Story Generation] Failed for order ${orderId}:`, error);
    await storage.updateStoryOrder(orderId, {
      status: 'failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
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
      temperature: 0.7,
      max_tokens: 800,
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
 */
function formatStoryWithCharacterIntro(storyJson: any): string {
  const intro = storyJson.character_intro;
  const chapters = storyJson.chapters || [];
  
  let formatted = `# ${storyJson.title}\n\n`;
  
  if (storyJson.logline) {
    formatted += `*${storyJson.logline}*\n\n`;
  }
  
  // Add character intro card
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
  
  // Add chapters
  chapters.forEach((chapter: any, index: number) => {
    if (chapter.heading) {
      formatted += `## ${chapter.heading}\n\n`;
    }
    formatted += `${chapter.text}\n\n`;
  });
  
  // Add closing
  if (storyJson.closing) {
    formatted += `${storyJson.closing}\n\n`;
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
function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash;
}