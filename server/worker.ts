import { Worker } from 'bullmq';
import { 
  createRedisConnection, 
  QUEUE_NAMES, 
  WORKER_CONCURRENCY, 
  createQueueMonitor 
} from './queue/config';
import { processStoryGeneration } from './queue/processors/storyProcessor';
import { processImageGeneration } from './queue/processors/imageProcessor';
import { processAudioGeneration } from './queue/processors/audioProcessor';

/**
 * Start all queue workers
 */
export async function startWorkers() {
  console.log('🚀 Starting BullMQ workers...');
  
  // Check if Redis is available first
  const testConnection = createRedisConnection();
  if (!testConnection) {
    console.warn('⚠️ Redis not available - workers disabled');
    console.log('Queue features will be disabled. To enable queues, configure REDIS_URL environment variable.');
    return;
  }
  
  // Create queue monitors for logging (only if Redis is available)
  const storyMonitor = createQueueMonitor(QUEUE_NAMES.STORY_GENERATION);
  const imageMonitor = createQueueMonitor(QUEUE_NAMES.IMAGE_GENERATION);
  const audioMonitor = createQueueMonitor(QUEUE_NAMES.AUDIO_GENERATION);
  
  // Story Generation Worker
  const storyWorker = new Worker(
    QUEUE_NAMES.STORY_GENERATION,
    processStoryGeneration,
    {
      connection: testConnection,
      concurrency: WORKER_CONCURRENCY.STORY_GENERATION,
      limiter: {
        max: 10,
        duration: 60000, // 10 jobs per minute
      },
    }
  );
  
  storyWorker.on('completed', (job) => {
    console.log(`✅ [Story Worker] Job ${job.id} completed for order ${job.data.orderId}`);
  });
  
  storyWorker.on('failed', (job, error) => {
    console.error(`❌ [Story Worker] Job ${job?.id} failed:`, error.message);
  });
  
  storyWorker.on('active', (job) => {
    console.log(`🔄 [Story Worker] Processing job ${job.id} for order ${job.data.orderId}`);
  });
  
  // Image Generation Worker
  const imageConnection = createRedisConnection();
  if (!imageConnection) {
    console.warn('⚠️ Cannot create image worker - Redis not available');
    return;
  }
  const imageWorker = new Worker(
    QUEUE_NAMES.IMAGE_GENERATION,
    processImageGeneration,
    {
      connection: imageConnection,
      concurrency: WORKER_CONCURRENCY.IMAGE_GENERATION,
      limiter: {
        max: 15,
        duration: 60000, // 15 images per minute
      },
    }
  );
  
  imageWorker.on('completed', (job) => {
    console.log(`✅ [Image Worker] Job ${job.id} completed for order ${job.data.orderId}`);
  });
  
  imageWorker.on('failed', (job, error) => {
    console.error(`❌ [Image Worker] Job ${job?.id} failed:`, error.message);
  });
  
  imageWorker.on('active', (job) => {
    console.log(`🔄 [Image Worker] Processing job ${job.id} for order ${job.data.orderId}`);
  });
  
  // Audio Generation Worker
  const audioConnection = createRedisConnection();
  if (!audioConnection) {
    console.warn('⚠️ Cannot create audio worker - Redis not available');
    return;
  }
  const audioWorker = new Worker(
    QUEUE_NAMES.AUDIO_GENERATION,
    processAudioGeneration,
    {
      connection: audioConnection,
      concurrency: WORKER_CONCURRENCY.AUDIO_GENERATION,
      limiter: {
        max: 10,
        duration: 60000, // 10 audio files per minute
      },
    }
  );
  
  audioWorker.on('completed', (job) => {
    console.log(`✅ [Audio Worker] Job ${job.id} completed for order ${job.data.orderId}`);
  });
  
  audioWorker.on('failed', (job, error) => {
    console.error(`❌ [Audio Worker] Job ${job?.id} failed:`, error.message);
  });
  
  audioWorker.on('active', (job) => {
    console.log(`🔄 [Audio Worker] Processing job ${job.id} for order ${job.data.orderId}`);
  });
  
  console.log(`
╔════════════════════════════════════════════╗
║           WORKER SERVICE STARTED           ║
╠════════════════════════════════════════════╣
║ Story Workers:  ${WORKER_CONCURRENCY.STORY_GENERATION} concurrent                ║
║ Image Workers:  ${WORKER_CONCURRENCY.IMAGE_GENERATION} concurrent                ║
║ Audio Workers:  ${WORKER_CONCURRENCY.AUDIO_GENERATION} concurrent                ║
╠════════════════════════════════════════════╣
║ Redis: ${process.env.REDIS_URL ? 'Upstash' : 'Local'}                        ║
╚════════════════════════════════════════════╝
  `);
  
  // Graceful shutdown
  const shutdown = async () => {
    console.log('\n🛑 Shutting down workers gracefully...');
    
    await storyWorker.close();
    await imageWorker.close();
    await audioWorker.close();
    
    console.log('✅ Workers shut down successfully');
    process.exit(0);
  };
  
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
  
  // Keep the process alive
  process.on('uncaughtException', (error) => {
    console.error('Uncaught exception:', error);
  });
  
  process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled rejection at:', promise, 'reason:', reason);
  });
}