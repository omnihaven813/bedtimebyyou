import OpenAI from 'openai';
import { getTextModelFor } from '../lib/model_routing';
import { compileStoryPrompt } from '../lib/prompt_compiler';
import { buildVisualDescriptor } from '../lib/quality';
import { compileImagePrompt, generateSceneSnippet, loadImageRoles } from '../lib/image_generation';
import { costTracker } from './costTracker';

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
    
    // Compile story prompt
    const { system, user } = await compileStoryPrompt('oneoff', {
      childName: storyOrder.childName,
      age: storyOrder.age,
      interests: storyOrder.interests,
      visualDescriptor,
      occasion: storyOrder.occasion
    });
    
    // Generate story using GPT-5
    const model = getTextModelFor('paid_oneoff');
    console.log(`[Story Generation] Using model: ${model}`);
    console.log(`[Story Generation] System prompt length: ${system.length}`);
    console.log(`[Story Generation] User prompt length: ${user.length}`);
    console.log(`[Story Generation] System prompt preview: ${system.substring(0, 200)}...`);
    console.log(`[Story Generation] User prompt preview: ${user.substring(0, 200)}...`);
    
    const storyResponse = await openai.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      temperature: 0.85,
      max_tokens: 2000
    });
    
    console.log(`[Story Generation] OpenAI Response:`, JSON.stringify(storyResponse, null, 2));
    
    const storyContent = storyResponse.choices[0]?.message?.content || '';
    console.log(`[Story Generation] Story content length: ${storyContent.length}`);
    console.log(`[Story Generation] Story generated: ${storyContent.substring(0, 100)}...`);
    
    // Track cost for GPT-5 generation
    costTracker.logTextGeneration({
      model,
      inputTokens: 100, // Estimate
      outputTokens: storyContent.length / 4, // Rough estimate
      purpose: 'Story generation (GPT-5)'
    });
    
    // Update story order with content
    await storage.updateStoryOrder(orderId, {
      storyContent,
      visualDescriptor,
      characterDescription: visualDescriptor,
      status: 'generating_images'
    });
    
    // Generate 5 Pixar-style images for paid stories
    const imageRoles = loadImageRoles();
    const sceneSnippet = generateSceneSnippet(storyOrder.interests, storyContent);
    const imageUrls = [];
    
    console.log(`[Story Generation] Generating 5 Pixar images with character: ${visualDescriptor}`);
    
    // Use consistent style seed for character consistency
    const styleSeed = Math.abs(hashCode(storyOrder.childName + orderId)) % 1000000;
    
    // Generate images for each role
    const roles = ['cover', 'lifestyle', 'conflict', 'resolution', 'drift'];
    for (const role of roles) {
      const imagePrompt = compileImagePrompt(imageRoles[role as keyof typeof imageRoles], {
        childName: storyOrder.childName,
        visualDescriptor,
        sceneSnippet
      });
      
      // Add style seed to prompt for consistency
      const enhancedPrompt = `${imagePrompt} Style seed: ${styleSeed}. Maintain exact character appearance across all images.`;
      
      console.log(`[Story Generation] Generating ${role} image...`);
      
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
        console.error(`[Story Generation] Failed to generate ${role} image:`, imageError);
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
          input: storyContent,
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
          characters: storyContent.length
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