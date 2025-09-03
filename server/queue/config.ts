import { Queue, Worker, QueueEvents } from 'bullmq';
import Redis from 'ioredis';

// Track if Redis is available
let redisAvailable = false;

// Singleton Redis connection instance
let redisConnection: Redis | null = null;
let connectionAttempted = false;

// Shared function to get the connection without attempting multiple times
function getSharedConnection() {
  if (redisConnection) {
    return redisConnection;
  }
  return createRedisConnection();
}

// Create Redis connection for BullMQ
export function createRedisConnection() {
  // Return existing connection if already created
  if (connectionAttempted) {
    return redisConnection;
  }
  
  connectionAttempted = true;
  const redisUrl = process.env.REDIS_URL || process.env.KV_REST_API_URL;
  
  if (!redisUrl) {
    console.warn('⚠️ No REDIS_URL found - queue features disabled');
    return null;
  }
  
  try {
    // Parse Redis URL with detailed logging
    const url = new URL(redisUrl);
    console.log('🔍 Redis URL Debug:', {
      protocol: url.protocol,
      hostname: url.hostname,
      port: url.port,
      username: url.username,
      hasPassword: !!url.password
    });
    
    redisConnection = new Redis({
      host: url.hostname,
      port: parseInt(url.port || '6379'),
      password: url.password || undefined,
      username: url.username || 'default',
      tls: url.protocol === 'rediss:' ? {} : undefined,
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      retryStrategy: (times: number) => {
        if (times > 3) {
          console.error('Redis connection failed after 3 retries');
          redisConnection = null;
          redisAvailable = false;
          return null;
        }
        return Math.min(times * 200, 1000);
      }
    });
    
    redisConnection.on('connect', () => {
      console.log('✅ Redis connected successfully');
      redisAvailable = true;
    });
    
    redisConnection.on('error', (err) => {
      console.error('Redis connection error:', err.message);
      redisAvailable = false;
    });
    
    return redisConnection;
  } catch (error) {
    console.error('Failed to create Redis connection:', error);
    return null;
  }
}

// Queue names (BullMQ doesn't allow colons in queue names)
export const QUEUE_NAMES = {
  STORY_GENERATION: 'story-generate',
  IMAGE_GENERATION: 'image-generate',
  PDF_GENERATION: 'pdf-generate',
  AUDIO_GENERATION: 'audio-generate',
} as const;

// Job options
export const DEFAULT_JOB_OPTIONS = {
  removeOnComplete: {
    age: 3600, // 1 hour
    count: 100, // Keep last 100 completed jobs
  },
  removeOnFail: {
    age: 86400, // 24 hours
    count: 500, // Keep last 500 failed jobs
  },
  attempts: 3,
  backoff: {
    type: 'exponential' as const,
    delay: 5000,
  },
};

// Worker concurrency settings
export const WORKER_CONCURRENCY = {
  STORY_GENERATION: parseInt(process.env.STORY_WORKER_CONCURRENCY || '2'),
  IMAGE_GENERATION: parseInt(process.env.IMAGE_WORKER_CONCURRENCY || '3'),
  PDF_GENERATION: parseInt(process.env.PDF_WORKER_CONCURRENCY || '5'),
  AUDIO_GENERATION: parseInt(process.env.AUDIO_WORKER_CONCURRENCY || '2'),
};

// Create queues
let storyQueue: Queue | null = null;
let imageQueue: Queue | null = null;
let pdfQueue: Queue | null = null;
let audioQueue: Queue | null = null;

export function getStoryQueue(): Queue | null {
  if (!storyQueue) {
    const connection = getSharedConnection();
    if (!connection) return null;
    storyQueue = new Queue(QUEUE_NAMES.STORY_GENERATION, {
      connection,
      defaultJobOptions: DEFAULT_JOB_OPTIONS,
    });
    redisAvailable = true;
  }
  return storyQueue;
}

export function getImageQueue(): Queue | null {
  if (!imageQueue) {
    const connection = getSharedConnection();
    if (!connection) return null;
    imageQueue = new Queue(QUEUE_NAMES.IMAGE_GENERATION, {
      connection,
      defaultJobOptions: DEFAULT_JOB_OPTIONS,
    });
    redisAvailable = true;
  }
  return imageQueue;
}

export function getPdfQueue(): Queue | null {
  if (!pdfQueue) {
    const connection = getSharedConnection();
    if (!connection) return null;
    pdfQueue = new Queue(QUEUE_NAMES.PDF_GENERATION, {
      connection,
      defaultJobOptions: DEFAULT_JOB_OPTIONS,
    });
    redisAvailable = true;
  }
  return pdfQueue;
}

export function getAudioQueue(): Queue | null {
  if (!audioQueue) {
    const connection = getSharedConnection();
    if (!connection) return null;
    audioQueue = new Queue(QUEUE_NAMES.AUDIO_GENERATION, {
      connection,
      defaultJobOptions: DEFAULT_JOB_OPTIONS,
    });
    redisAvailable = true;
  }
  return audioQueue;
}

export function isRedisAvailable(): boolean {
  return redisAvailable;
}

// Queue event monitoring
export function createQueueMonitor(queueName: string, sharedConnection?: any) {
  const connection = sharedConnection || createRedisConnection();
  if (!connection) return null;
  
  const queueEvents = new QueueEvents(queueName, { connection });
  
  queueEvents.on('completed', ({ jobId, returnvalue }) => {
    console.log(`[Queue ${queueName}] Job ${jobId} completed`);
  });
  
  queueEvents.on('failed', ({ jobId, failedReason }) => {
    console.error(`[Queue ${queueName}] Job ${jobId} failed:`, failedReason);
  });
  
  queueEvents.on('progress', ({ jobId, data }) => {
    console.log(`[Queue ${queueName}] Job ${jobId} progress:`, data);
  });
  
  return queueEvents;
}