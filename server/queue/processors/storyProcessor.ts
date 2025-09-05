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
      status: 'working'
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
      // Handle story rewrite (reuse main generator with instructions)
      await generateStoryAsync(orderId, { ...storyOrder, rewriteInstructions }, storage, openai);
    } else {
      // Handle new story generation
      await generateStoryAsync(orderId, storyOrder, storage, openai);
    }
    
    // Get updated order
    const updatedOrder = await storage.getStoryOrder(orderId);
    
    // Queue image generation if needed (check if illustrations are included)
    if (updatedOrder && updatedOrder.illustrationUrl && updatedOrder.storyContent) {
      console.log(`[Story Worker] Story generated with illustrations for order ${orderId}`);
      // Illustrations are already generated in the main story generation process
    }
    
    // Queue audio generation if needed
    if (updatedOrder && updatedOrder.audioUrl) {
      console.log(`[Story Worker] Story generated with audio for order ${orderId}`);
      // Audio is already generated in the main story generation process
    }
    
    // Check if story generation is complete
    if (updatedOrder && (updatedOrder.status === 'completed' || updatedOrder.status === 'ready')) {
      const elapsedMs = Date.now() - startTime;
      console.log(`[Story Worker] Order ${orderId} completed successfully in ${elapsedMs}ms`);
    }
    
    const elapsedMs = Date.now() - startTime;
    console.log(`[Story Worker] Successfully processed job ${job.id} for order ${orderId} in ${elapsedMs}ms`);
    
    return {
      orderId,
      status: 'completed',
      storyContent: updatedOrder?.storyContent || ''
    };
    
  } catch (error) {
    const elapsedMs = Date.now() - startTime;
    console.error(`[Story Worker] Error processing order ${orderId} after ${elapsedMs}ms:`, error);
    
    // Update order status to failed with detailed error logging
    try {
      await storage.updateStoryOrder(orderId, {
        status: 'failed'
      });
      console.log(`[Story Worker] Updated order ${orderId} status to 'failed'`);
    } catch (updateError) {
      console.error(`[Story Worker] Failed to update order ${orderId} status to failed:`, updateError);
    }
    
    // Throw to trigger retry mechanism
    throw error;
  }
}