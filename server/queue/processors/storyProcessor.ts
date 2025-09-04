import { Job } from 'bullmq';
import OpenAI from 'openai';
import { generateStoryAsync } from '../../generateStory';
import { storage } from '../../storage';
import { getImageQueue, getPdfQueue, getAudioQueue } from '../config';

export interface StoryJobData {
  orderId: string;
  storyOrder: any;
  mode: 'generate' | 'rewrite';
  rewriteInstructions?: string;
}

export interface StoryJobResult {
  orderId: string;
  status: 'completed' | 'failed';
  storyContent?: string;
  error?: string;
}

/**
 * Process story generation job
 * Handles Draft → Critic → Revise → Briefs pipeline
 */
export async function processStoryGeneration(job: Job<StoryJobData>): Promise<StoryJobResult> {
  const { orderId, storyOrder, mode, rewriteInstructions } = job.data;
  
  const startTime = Date.now();
  
  try {
    console.log(`[Story Worker] Processing ${mode} job for order ${orderId}`);
    
    // Update status to indicate processing (working)
    await storage.updateStoryOrder(orderId, { 
      status: 'working',
      queueJobId: job.id 
    });
    console.log(`[Story Worker] Updated order ${orderId} status to 'working'`);
    
    // Report progress
    await job.updateProgress({
      stage: 'story_generation',
      message: 'Generating story content...'
    });
    
    // Initialize OpenAI
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    
    if (mode === 'rewrite' && rewriteInstructions) {
      // Handle story rewrite
      const { rewriteStoryAsync } = await import('../../generateStory');
      await rewriteStoryAsync(orderId, { ...storyOrder, rewriteInstructions }, storage);
    } else {
      // Handle new story generation
      await generateStoryAsync(orderId, storyOrder, storage, openai);
    }
    
    // Get updated order
    const updatedOrder = await storage.getStoryOrder(orderId);
    
    // Queue image generation if needed
    if (updatedOrder.hasIllustration && updatedOrder.storyJson) {
      console.log(`[Story Worker] Queueing image generation for order ${orderId}`);
      await job.updateProgress({
        stage: 'queueing_images',
        message: 'Preparing illustration generation...'
      });
      
      const imageQueue = getImageQueue();
      if (imageQueue) {
        await imageQueue.add('generate-images', {
          orderId,
          storyOrder: updatedOrder,
          storyJson: JSON.parse(updatedOrder.storyJson)
        });
      } else {
        console.warn(`[Story Worker] Image queue not available for order ${orderId}`);
      }
    }
    
    // Queue audio generation if needed
    if (updatedOrder.includeAudio && updatedOrder.voiceType) {
      console.log(`[Story Worker] Queueing audio generation for order ${orderId}`);
      await job.updateProgress({
        stage: 'queueing_audio',
        message: 'Preparing audio narration...'
      });
      
      const audioQueue = getAudioQueue();
      if (audioQueue) {
        await audioQueue.add('generate-audio', {
          orderId,
          storyContent: updatedOrder.storyContent,
          voiceType: updatedOrder.voiceType,
          childName: updatedOrder.childName
        });
      } else {
        console.warn(`[Story Worker] Audio queue not available for order ${orderId}`);
      }
    }
    
    // If no illustrations or audio needed, mark as ready
    if (!updatedOrder.hasIllustration && !updatedOrder.includeAudio) {
      await storage.updateStoryOrder(orderId, { status: 'ready' });
      const elapsedMs = Date.now() - startTime;
      console.log(`[Story Worker] Completed story without additional assets for order ${orderId} in ${elapsedMs}ms`);
    }
    
    const elapsedMs = Date.now() - startTime;
    console.log(`[Story Worker] Successfully processed job ${job.id} for order ${orderId} in ${elapsedMs}ms`);
    
    return {
      orderId,
      status: 'ready',
      storyContent: updatedOrder.storyContent
    };
    
  } catch (error) {
    const elapsedMs = Date.now() - startTime;
    console.error(`[Story Worker] Error processing order ${orderId} after ${elapsedMs}ms:`, error);
    
    // Update order status to failed with detailed error logging
    try {
      await storage.updateStoryOrder(orderId, {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      console.log(`[Story Worker] Updated order ${orderId} status to 'failed'`);
    } catch (updateError) {
      console.error(`[Story Worker] Failed to update order ${orderId} status to failed:`, updateError);
    }
    
    // Throw to trigger retry mechanism
    throw error;
  }
}