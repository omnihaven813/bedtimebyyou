import axios from 'axios';
import { db } from '../server/db';
import { storyOrders } from '@shared/schema';
import { eq, and, isNull, lte } from 'drizzle-orm';

const BASE = process.env.INTERNAL_URL || process.env.BASE_URL || 'http://localhost:5000';

async function findBrokenNarrations(maxAgeMinutes: number = 10) {
  const cutoffTime = new Date(Date.now() - maxAgeMinutes * 60 * 1000);
  
  // Find stories that should have narration but don't
  const broken = await db.select()
    .from(storyOrders)
    .where(
      and(
        eq(storyOrders.status, 'completed'),
        eq(storyOrders.addonVoice, true),
        isNull(storyOrders.audioUrl),
        lte(storyOrders.createdAt, cutoffTime)
      )
    )
    .limit(100);
  
  return broken;
}

async function repairNarration(orderId: string, storyContent: string) {
  try {
    console.log(`🔧 Attempting to repair narration for order ${orderId}`);
    
    // Generate SSML
    const ssmlResponse = await axios.post(`${BASE}/__test/ssml`, {
      story: storyContent,
      options: {
        setPieceHint: "",
        musicCue: true,
        rate: "medium",
        volume: "medium"
      }
    });
    
    if (!ssmlResponse.data.ok) {
      throw new Error('SSML generation failed');
    }
    
    // Generate TTS
    const ttsResponse = await axios.post(`${BASE}/__test/tts`, {
      ssml: ssmlResponse.data.ssml,
      voice: "storyteller",
      provider: "elevenlabs"
    });
    
    if (!ttsResponse.data.ok || !ttsResponse.data.audioUrl) {
      throw new Error('TTS generation failed');
    }
    
    // Update the story order with the audio URL
    await db.update(storyOrders)
      .set({
        audioUrl: ttsResponse.data.audioUrl,
        ssmlContent: ssmlResponse.data.ssml
      })
      .where(eq(storyOrders.id, orderId));
    
    console.log(`✅ Successfully repaired narration for order ${orderId}`);
    return { success: true, audioUrl: ttsResponse.data.audioUrl };
  } catch (error: any) {
    console.error(`❌ Failed to repair narration for order ${orderId}:`, error.message);
    return { success: false, error: error.message };
  }
}

async function main() {
  console.log('🏥 Starting Health Check Worker...');
  console.log(`📡 Checking stories older than 10 minutes with missing narration`);
  
  try {
    const brokenStories = await findBrokenNarrations(10);
    
    if (brokenStories.length === 0) {
      console.log('✨ No broken narrations found. All systems healthy!');
      return;
    }
    
    console.log(`🔍 Found ${brokenStories.length} stories with missing narration`);
    
    for (const story of brokenStories) {
      if (!story.storyContent) {
        console.warn(`⚠️ Story ${story.id} has no content, skipping`);
        continue;
      }
      
      const result = await repairNarration(story.id, story.storyContent);
      
      // Log health event
      console.log({
        storyId: story.id,
        event: result.success ? 'AUTO_REPAIRED' : 'AUTO_REPAIR_FAILED',
        details: result
      });
      
      // Rate limit to avoid overwhelming the TTS service
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    console.log('✅ Health check complete');
  } catch (error: any) {
    console.error('❌ Health check failed:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

export { findBrokenNarrations, repairNarration };