import { Job } from 'bullmq';
import OpenAI from 'openai';
import { storage } from '../../storage';
import { generateSeed } from '../../../lib/legendary_character_engine';
import { buildLCEImagePrompt } from '../../generateStory';
import { costTracker } from '../../costTracker';

export interface ImageJobData {
  orderId: string;
  storyOrder: any;
  storyJson: any;
}

export interface ImageJobResult {
  orderId: string;
  status: 'completed' | 'failed';
  imageUrls?: string[];
  error?: string;
}

/**
 * Process image generation job
 * Generates consistent LCE-based illustrations
 */
export async function processImageGeneration(job: Job<ImageJobData>): Promise<ImageJobResult> {
  const { orderId, storyOrder, storyJson } = job.data;
  
  try {
    console.log(`[Image Worker] Processing image generation for order ${orderId}`);
    
    // Update status
    await storage.updateStoryOrder(orderId, { 
      status: 'generating_images',
      imageQueueJobId: job.id 
    });
    
    // Initialize OpenAI
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    
    const imageUrls: string[] = [];
    const illustrations = storyJson.illustrations || [];
    const lceChar = storyJson.lce_character;
    
    console.log(`[Image Worker] Generating ${illustrations.length} illustrations`);
    
    // Generate each illustration
    for (let i = 0; i < illustrations.length; i++) {
      const illustration = illustrations[i];
      
      await job.updateProgress({
        stage: 'generating_image',
        current: i + 1,
        total: illustrations.length,
        message: `Generating illustration ${i + 1} of ${illustrations.length}`
      });
      
      try {
        // Generate stable seed for consistency
        const seed = generateSeed(
          lceChar?.character_id || storyOrder.childName, 
          orderId, 
          `p${illustration.for_pages?.[0] || i}`
        );
        
        // Build LCE-enhanced prompt
        const enhancedPrompt = buildLCEImagePrompt(illustration, lceChar, seed);
        
        console.log(`[Image Worker] Generating scene ${i + 1} with seed ${seed}`);
        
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
          
          // Track cost
          costTracker.logImageGeneration({
            model: 'dall-e-3',
            size: '1024x1024',
            quality: 'hd',
            prompt: enhancedPrompt.substring(0, 100)
          });
        }
        
        // Rate limiting delay
        if (i < illustrations.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
        
      } catch (imageError) {
        console.error(`[Image Worker] Failed to generate image ${i + 1}:`, imageError);
      }
    }
    
    console.log(`[Image Worker] Generated ${imageUrls.length} images`);
    
    // Update order with images
    await storage.updateStoryOrder(orderId, {
      illustrationUrl: imageUrls[0], // Cover image
      illustrationPages: imageUrls.slice(1), // Other images
      status: 'completed'
    });
    
    console.log(`[Image Worker] Completed image generation for order ${orderId}`);
    
    return {
      orderId,
      status: 'completed',
      imageUrls
    };
    
  } catch (error) {
    console.error(`[Image Worker] Failed to process images for order ${orderId}:`, error);
    
    await storage.updateStoryOrder(orderId, {
      status: 'failed',
      error: error instanceof Error ? error.message : 'Image generation failed'
    });
    
    throw error;
  }
}