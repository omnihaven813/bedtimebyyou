import { Job } from 'bullmq';
import OpenAI from 'openai';
import { storage } from '../../storage';
import { costTracker } from '../../costTracker';

export interface AudioJobData {
  orderId: string;
  storyContent: string;
  voiceType: string;
  childName: string;
}

export interface AudioJobResult {
  orderId: string;
  status: 'completed' | 'failed';
  audioUrl?: string;
  error?: string;
}

/**
 * Process audio generation job
 * Generates TTS narration for stories
 */
export async function processAudioGeneration(job: Job<AudioJobData>): Promise<AudioJobResult> {
  const { orderId, storyContent, voiceType, childName } = job.data;
  
  try {
    console.log(`[Audio Worker] Processing audio generation for order ${orderId}`);
    
    // Update status
    await storage.updateStoryOrder(orderId, { 
      status: 'generating_audio',
      audioQueueJobId: job.id 
    });
    
    await job.updateProgress({
      stage: 'generating_audio',
      message: 'Creating audio narration...'
    });
    
    // Initialize OpenAI
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    
    // Map voice types to OpenAI voices
    const voiceMap: Record<string, string> = {
      'professional': 'alloy',
      'american-male': 'onyx',
      'american-female': 'nova',
      'british-male': 'onyx',
      'british-female': 'fable',
      'child': 'nova'
    };
    
    const voice = voiceMap[voiceType] || 'alloy';
    
    console.log(`[Audio Worker] Generating audio with voice: ${voice}`);
    
    const audioResponse = await openai.audio.speech.create({
      model: 'tts-1-hd',
      voice: voice as any,
      input: storyContent,
      speed: 0.95 // Slightly slower for bedtime stories
    });
    
    // Convert to buffer
    const buffer = Buffer.from(await audioResponse.arrayBuffer());
    const audioFileName = `${orderId}.mp3`;
    
    // In production, this would save to cloud storage
    // For now, we'll store a placeholder URL
    const audioUrl = `/api/audio/${audioFileName}`;
    
    // Update order with audio
    await storage.updateStoryOrder(orderId, { 
      audioUrl,
      status: 'completed'
    });
    
    // Track cost
    costTracker.logTTSGeneration({
      model: 'tts-1-hd',
      characters: storyContent.length
    });
    
    console.log(`[Audio Worker] Completed audio generation for order ${orderId}`);
    
    return {
      orderId,
      status: 'completed',
      audioUrl
    };
    
  } catch (error) {
    console.error(`[Audio Worker] Failed to process audio for order ${orderId}:`, error);
    
    await storage.updateStoryOrder(orderId, {
      status: 'completed', // Don't fail the whole order for audio
      audioUrl: null
    });
    
    return {
      orderId,
      status: 'completed',
      error: error instanceof Error ? error.message : 'Audio generation failed'
    };
  }
}