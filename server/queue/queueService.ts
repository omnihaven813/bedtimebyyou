import { getStoryQueue, isRedisAvailable } from './config';
import { StoryJobData } from './processors/storyProcessor';

/**
 * Queue service for managing story generation jobs
 */
export class QueueService {
  /**
   * Enqueue a story generation job
   */
  static async enqueueStoryGeneration(data: StoryJobData): Promise<string> {
    const queue = getStoryQueue();
    if (!queue) {
      console.warn('[Queue Service] Redis not available - returning fallback job ID');
      return `fallback-${Date.now()}`;
    }
    
    const job = await queue.add('story-generation', data, {
      priority: data.storyOrder.priority || 1,
      delay: 0,
    });
    
    console.log(`[Queue Service] Enqueued story generation job ${job.id} for order ${data.orderId}`);
    return job.id || '';
  }
  
  /**
   * Get job status
   */
  static async getJobStatus(jobId: string): Promise<any> {
    const queue = getStoryQueue();
    if (!queue) {
      return { error: 'Queue not available' };
    }
    
    const job = await queue.getJob(jobId);
    
    if (!job) {
      return null;
    }
    
    return {
      id: job.id,
      status: await job.getState(),
      progress: job.progress,
      failedReason: job.failedReason,
      finishedOn: job.finishedOn,
      processedOn: job.processedOn,
      data: job.data,
    };
  }
  
  /**
   * Get queue metrics
   */
  static async getQueueMetrics(): Promise<any> {
    const queue = getStoryQueue();
    if (!queue) {
      return {
        waiting: 0,
        active: 0,
        completed: 0,
        failed: 0,
        total: 0,
        redisAvailable: false,
        message: 'Queue not available - Redis not configured'
      };
    }
    
    const [waiting, active, completed, failed] = await Promise.all([
      queue.getWaitingCount(),
      queue.getActiveCount(),
      queue.getCompletedCount(),
      queue.getFailedCount(),
    ]);
    
    return {
      waiting,
      active,
      completed,
      failed,
      total: waiting + active + completed + failed,
      redisAvailable: true
    };
  }
  
  /**
   * Pause/resume queue processing
   */
  static async pauseQueue(): Promise<void> {
    const queue = getStoryQueue();
    if (!queue) {
      console.warn('[Queue Service] Cannot pause - queue not available');
      return;
    }
    await queue.pause();
    console.log('[Queue Service] Story queue paused');
  }
  
  static async resumeQueue(): Promise<void> {
    const queue = getStoryQueue();
    if (!queue) {
      console.warn('[Queue Service] Cannot resume - queue not available');
      return;
    }
    await queue.resume();
    console.log('[Queue Service] Story queue resumed');
  }
  
  /**
   * Clean old jobs
   */
  static async cleanQueue(grace: number = 3600000): Promise<void> {
    const queue = getStoryQueue();
    if (!queue) {
      console.warn('[Queue Service] Cannot clean - queue not available');
      return;
    }
    const jobs = await queue.clean(grace, 100, 'completed');
    console.log(`[Queue Service] Cleaned ${jobs.length} completed jobs`);
  }
}