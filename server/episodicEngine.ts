import { db } from './db';
import { series, episodes, generationJobs, subscriptions, users } from '@shared/schema';
import { eq, and, desc } from 'drizzle-orm';
import OpenAI from 'openai';
import { writeStoryWithQuality, type StoryPlan } from './llm/storyWriter';
import { callLLM } from './llm/model';
import { sendSubscriptionStartedEmail, sendAdventureFinaleEmail } from './emailService';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface SeriesTheme {
  childName: string;
  age: number;
  interests: string[];
  tone: string;
  setting?: string;
  mainCharacter?: string;
  overallGoal?: string;
}

/**
 * Create a new 30-day adventure series when subscription starts
 */
export async function createAdventureSeries(
  userId: string, 
  subscriptionId: string, 
  theme: SeriesTheme
): Promise<string> {
  console.log(`🚀 Creating adventure series for user ${userId}`);
  
  // Create the series
  const [newSeries] = await db
    .insert(series)
    .values({
      userId,
      subscriptionId,
      themeJson: theme,
      status: 'active',
      daysTotal: 30,
      currentDay: 1,
      startedAt: new Date(),
    })
    .returning();
  
  // Generate Episode 1 immediately
  await generateEpisode(newSeries.id, 1, theme);
  
  // Send welcome email
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (user?.email) {
    await sendSubscriptionStartedEmail(user.email, {
      childName: theme.childName,
      episodeUrl: `/episodes/${newSeries.id}/1`
    });
  }
  
  console.log(`✅ Series created with ID: ${newSeries.id}`);
  return newSeries.id;
}

/**
 * Generate a specific episode for a series
 */
export async function generateEpisode(
  seriesId: string, 
  dayNumber: number, 
  theme?: SeriesTheme
): Promise<string | null> {
  console.log(`📖 Generating Episode ${dayNumber} for series ${seriesId}`);
  
  // Get series data if theme not provided
  if (!theme) {
    const [seriesData] = await db.select().from(series).where(eq(series.id, seriesId));
    if (!seriesData) {
      console.error('Series not found');
      return null;
    }
    theme = seriesData.themeJson as SeriesTheme;
  }
  
  // Check if episode already exists (idempotency)
  const [existingEpisode] = await db
    .select()
    .from(episodes)
    .where(and(eq(episodes.seriesId, seriesId), eq(episodes.dayNumber, dayNumber)));
    
  if (existingEpisode && existingEpisode.status === 'completed') {
    console.log(`Episode ${dayNumber} already exists and is completed`);
    return existingEpisode.id;
  }
  
  // Create generation job for monitoring
  const [job] = await db
    .insert(generationJobs)
    .values({
      type: 'episode',
      seriesId,
      status: 'pending',
    })
    .returning();
  
  const startTime = Date.now();
  
  try {
    // Get previous episode for context
    let previousStory = '';
    if (dayNumber > 1) {
      const [prevEpisode] = await db
        .select()
        .from(episodes)
        .where(and(eq(episodes.seriesId, seriesId), eq(episodes.dayNumber, dayNumber - 1)))
        .orderBy(desc(episodes.dayNumber));
      
      if (prevEpisode) {
        previousStory = prevEpisode.content.slice(-500); // Last 500 chars for context
      }
    }
    
    // Generate episode content with cliffhanger
    const episodeContent = await generateEpisodeStory({
      ...theme,
      dayNumber,
      totalDays: 30,
      previousStory,
      isFinale: dayNumber === 30,
    });
    
    if (!episodeContent) {
      throw new Error('Failed to generate episode content');
    }
    
    // Create or update episode
    const episodeData = {
      seriesId,
      dayNumber,
      title: `Day ${dayNumber}: ${episodeContent.title}`,
      content: episodeContent.story,
      illustrationUrl: episodeContent.illustration,
      status: 'completed' as const,
      generationAttempts: existingEpisode ? existingEpisode.generationAttempts + 1 : 1,
    };
    
    let episodeId: string;
    if (existingEpisode) {
      const [updatedEpisode] = await db
        .update(episodes)
        .set(episodeData)
        .where(eq(episodes.id, existingEpisode.id))
        .returning();
      episodeId = updatedEpisode.id;
    } else {
      const [newEpisode] = await db
        .insert(episodes)
        .values(episodeData)
        .returning();
      episodeId = newEpisode.id;
    }
    
    // Update series progress
    await db
      .update(series)
      .set({
        currentDay: Math.max(dayNumber, 1),
        lastEpisodeAt: new Date(),
        status: dayNumber === 30 ? 'completed' : 'active',
      })
      .where(eq(series.id, seriesId));
    
    // Update generation job
    const duration = Date.now() - startTime;
    await db
      .update(generationJobs)
      .set({
        status: 'completed',
        episodeId,
        durationMs: duration,
      })
      .where(eq(generationJobs.id, job.id));
    
    // Send finale email for Day 30
    if (dayNumber === 30) {
      const [seriesData] = await db.select().from(series).where(eq(series.id, seriesId));
      const [user] = await db.select().from(users).where(eq(users.id, seriesData?.userId || ''));
      
      if (user?.email && episodeContent.lessonsLearned) {
        await sendAdventureFinaleEmail(user.email, {
          childName: theme.childName,
          lessonsLearned: episodeContent.lessonsLearned,
          finalPdfUrl: `/series/${seriesId}/complete-book`
        });
      }
    }
    
    console.log(`✅ Episode ${dayNumber} generated successfully in ${duration}ms`);
    return episodeId;
    
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    // Update generation job with error
    await db
      .update(generationJobs)
      .set({
        status: 'failed',
        error: errorMessage,
        attempts: job.attempts + 1,
        durationMs: duration,
      })
      .where(eq(generationJobs.id, job.id));
    
    // Update episode status if it exists
    if (existingEpisode) {
      await db
        .update(episodes)
        .set({
          status: 'failed',
          error: errorMessage,
          generationAttempts: existingEpisode.generationAttempts + 1,
        })
        .where(eq(episodes.id, existingEpisode.id));
    }
    
    console.error(`❌ Episode generation failed: ${errorMessage}`);
    return null;
  }
}

/**
 * Generate all pending episodes for active series (cron job)
 */
export async function generatePendingEpisodes(): Promise<void> {
  console.log('🔄 Checking for pending episodes...');
  
  const devMinutes = parseInt(process.env.SERIES_DEV_MINUTES || '0');
  const intervalMs = devMinutes > 0 ? devMinutes * 60 * 1000 : 24 * 60 * 60 * 1000; // Dev minutes or 24 hours
  
  // Find active series that need new episodes
  const activeSeries = await db
    .select()
    .from(series)
    .where(eq(series.status, 'active'));
  
  for (const seriesData of activeSeries) {
    const now = new Date();
    const timeSinceLastEpisode = seriesData.lastEpisodeAt 
      ? now.getTime() - seriesData.lastEpisodeAt.getTime()
      : intervalMs + 1; // Force generation if no episodes yet
    
    if (timeSinceLastEpisode >= intervalMs && seriesData.currentDay < seriesData.daysTotal) {
      const nextDay = seriesData.currentDay + 1;
      console.log(`⏰ Generating scheduled Episode ${nextDay} for series ${seriesData.id}`);
      
      await generateEpisode(seriesData.id, nextDay, seriesData.themeJson as SeriesTheme);
    }
  }
}

/**
 * Get series status for a user
 */
export async function getSeriesStatus(userId: string): Promise<{
  currentDay: number;
  totalDays: number;
  nextEpisodeEta: string;
  isActive: boolean;
  seriesId?: string;
} | null> {
  const [userSeries] = await db
    .select()
    .from(series)
    .where(and(eq(series.userId, userId), eq(series.status, 'active')))
    .orderBy(desc(series.createdAt));
  
  if (!userSeries) {
    return null;
  }
  
  const devMinutes = parseInt(process.env.SERIES_DEV_MINUTES || '0');
  const intervalMs = devMinutes > 0 ? devMinutes * 60 * 1000 : 24 * 60 * 60 * 1000;
  
  const now = new Date();
  const lastEpisodeTime = userSeries.lastEpisodeAt || userSeries.startedAt;
  const nextEpisodeTime = new Date(lastEpisodeTime.getTime() + intervalMs);
  
  // Calculate ETA string
  const msUntilNext = nextEpisodeTime.getTime() - now.getTime();
  let etaString = 'Available now';
  
  if (msUntilNext > 0) {
    if (devMinutes > 0) {
      const minutesLeft = Math.ceil(msUntilNext / (60 * 1000));
      etaString = `${minutesLeft} minutes`;
    } else {
      const hoursLeft = Math.ceil(msUntilNext / (60 * 60 * 1000));
      etaString = `${hoursLeft} hours`;
    }
  }
  
  return {
    currentDay: userSeries.currentDay,
    totalDays: userSeries.daysTotal,
    nextEpisodeEta: etaString,
    isActive: userSeries.status === 'active',
    seriesId: userSeries.id,
  };
}

/**
 * Generate story content using AI with episode-specific prompts and quality wrapper
 */
async function generateEpisodeStory(params: {
  childName: string;
  age: number;
  interests: string[];
  tone: string;
  dayNumber: number;
  totalDays: number;
  previousStory?: string;
  isFinale?: boolean;
}): Promise<{
  title: string;
  story: string;
  illustration?: string;
  lessonsLearned?: string[];
} | null> {
  const isFirstEpisode = params.dayNumber === 1;
  const isLastEpisode = params.isFinale;
  
  let prompt = '';
  
  if (isFirstEpisode) {
    prompt = `Create the opening episode of a 30-day adventure series for ${params.childName}, age ${params.age}.

Interests: ${params.interests.join(', ')}
Tone: ${params.tone}

This is Day 1 of 30. Create an engaging opening that:
- Introduces ${params.childName} as the main character
- Sets up an overarching quest or adventure that will span 30 days
- Includes elements related to their interests
- Ends with a cliffhanger that makes them excited for tomorrow
- Is appropriate for bedtime (${params.tone} tone)

Format as a 500-word story with a clear title and exciting ending.`;
  } else if (isLastEpisode) {
    prompt = `Create the final episode (Day 30) of ${params.childName}'s adventure series.

Previous story context: ${params.previousStory}

This is the grand finale. Create a satisfying conclusion that:
- Resolves the main adventure/quest
- Shows how ${params.childName} has grown
- Includes 3-5 key lessons learned during the journey
- Ends with a sense of accomplishment and wonder
- Is heartwarming and perfect for bedtime

Include a "lessons learned" section at the end.
Format as a 600-word story with meaningful closure.`;
  } else {
    prompt = `Continue ${params.childName}'s adventure series - Day ${params.dayNumber} of ${params.totalDays}.

Previous story context: ${params.previousStory}

Create the next episode that:
- Continues seamlessly from where we left off
- Advances the main plot while adding new challenges
- Keeps ${params.childName} as the brave protagonist
- Includes exciting developments appropriate for their interests
- Ends with a cliffhanger for tomorrow
- Maintains the ${params.tone} tone

Format as a 500-word story that builds anticipation for the next episode.`;
  }
  
  try {
    // Use OpenAI directly for episode generation
    const { default: OpenAI } = await import('openai');
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    
    // Generate story text
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system", 
          content: "You are a master storyteller creating personalized bedtime stories for children. Create engaging, age-appropriate content with vivid descriptions and gentle life lessons."
        },
        { role: "user", content: prompt }
      ],
      max_completion_tokens: 1000, // Updated for consistency with GPT-5 compatibility
      temperature: 0.8,
    });
    
    const storyText = completion.choices[0]?.message?.content;
    if (!storyText) {
      return null;
    }
    
    // Generate illustration
    let illustrationUrl = undefined;
    try {
      const imagePrompt = `PREMIUM PIXAR-STYLE EPISODE ILLUSTRATION: Beautiful high-quality children's book illustration featuring ${params.childName}, age ${params.age}, in a magical adventure setting. Soft, dreamy, colorful Pixar 3D animation style with perfect composition and centering. CRITICAL: Create a completely text-free illustration with NO WORDS, NO LETTERS, NO TEXT anywhere - pure visual storytelling only. Professional bedtime story quality.`;
      
      const imageResponse = await openai.images.generate({
        model: "dall-e-3",
        prompt: imagePrompt,
        size: "1024x1024",
        quality: "hd",
        style: "vivid",
        n: 1,
      });
      
      if (imageResponse.data && imageResponse.data[0]) {
        illustrationUrl = imageResponse.data[0].url;
      }
    } catch (imageError) {
      console.warn('Image generation failed:', imageError);
      // Continue without image
    }
    
    // Extract title from story (first line or create one)
    const lines = storyText.split('\n');
    const title = lines[0].replace(/^#*\s*/, '') || `Day ${params.dayNumber} Adventure`;
    
    // For finale, extract lessons learned
    let lessonsLearned: string[] | undefined;
    if (isLastEpisode) {
      const lessonsMatch = storyText.match(/lessons learned:?\s*(.*?)$/is);
      if (lessonsMatch) {
        lessonsLearned = lessonsMatch[1]
          .split(/[•\-\n]/)
          .map(lesson => lesson.trim())
          .filter(lesson => lesson.length > 10)
          .slice(0, 5);
      }
      
      // Fallback lessons if none extracted
      if (!lessonsLearned || lessonsLearned.length === 0) {
        lessonsLearned = [
          'Courage helps us face challenges',
          'Friendship makes adventures more meaningful',
          'Kindness creates positive outcomes',
          'Perseverance leads to success',
          'Every ending is a new beginning'
        ];
      }
    }
    
    return {
      title,
      story: storyText,
      illustration: illustrationUrl,
      lessonsLearned,
    };
    
  } catch (error) {
    console.error('Story generation failed:', error);
    return null;
  }
}