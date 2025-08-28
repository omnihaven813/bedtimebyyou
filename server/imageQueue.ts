import { EventEmitter } from 'events';
import { randomUUID } from 'crypto';

export interface ImageJob {
  id: string;
  type: 'pixar_conversion' | 'character_preview' | 'episode_image';
  data: any;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  result?: any;
  error?: string;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  attempts: number;
  userId?: string;
}

class ImageProcessingQueue extends EventEmitter {
  private jobs: Map<string, ImageJob> = new Map();
  private processingJobs: Set<string> = new Set();
  private maxConcurrent: number = parseInt(process.env.QUEUE_MAX_CONCURRENT || '2');
  private maxRetries: number = parseInt(process.env.QUEUE_MAX_RETRIES || '3');
  
  constructor() {
    super();
    // Start processing loop
    this.processNext();
    
    // Cleanup old jobs every hour
    setInterval(() => this.cleanup(), 60 * 60 * 1000);
  }

  async addJob(type: ImageJob['type'], data: any, userId?: string): Promise<string> {
    const jobId = randomUUID();
    const job: ImageJob = {
      id: jobId,
      type,
      data,
      status: 'pending',
      createdAt: new Date(),
      attempts: 0,
      userId
    };
    
    this.jobs.set(jobId, job);
    this.emit('job:added', job);
    
    // Trigger processing
    setImmediate(() => this.processNext());
    
    return jobId;
  }

  getJob(jobId: string): ImageJob | undefined {
    return this.jobs.get(jobId);
  }

  getJobStatus(jobId: string): { 
    status: string; 
    result?: any; 
    error?: string;
    progress?: number;
    estimatedTimeRemaining?: number;
  } | null {
    const job = this.jobs.get(jobId);
    if (!job) return null;
    
    let progress = 0;
    let estimatedTimeRemaining: number | undefined;
    
    switch (job.status) {
      case 'pending':
        // Count jobs ahead in queue
        const pendingJobs = Array.from(this.jobs.values())
          .filter(j => j.status === 'pending' && j.createdAt < job.createdAt).length;
        progress = 0;
        estimatedTimeRemaining = pendingJobs * 10 + 10; // Rough estimate: 10s per job
        break;
      case 'processing':
        progress = 50;
        estimatedTimeRemaining = 5; // Rough estimate for processing time
        break;
      case 'completed':
        progress = 100;
        estimatedTimeRemaining = 0;
        break;
      case 'failed':
        progress = 0;
        estimatedTimeRemaining = 0;
        break;
    }
    
    return {
      status: job.status,
      result: job.result,
      error: job.error,
      progress,
      estimatedTimeRemaining
    };
  }

  private async processNext() {
    // Check if we can process more jobs
    if (this.processingJobs.size >= this.maxConcurrent) {
      return;
    }
    
    // Find next pending job
    const pendingJob = Array.from(this.jobs.values())
      .find(job => job.status === 'pending');
    
    if (!pendingJob) {
      // No pending jobs, check again in a bit
      setTimeout(() => this.processNext(), 1000);
      return;
    }
    
    // Mark as processing
    pendingJob.status = 'processing';
    pendingJob.startedAt = new Date();
    pendingJob.attempts++;
    this.processingJobs.add(pendingJob.id);
    this.emit('job:processing', pendingJob);
    
    try {
      // Process based on job type
      let result: any;
      
      switch (pendingJob.type) {
        case 'pixar_conversion':
          result = await this.processPixarConversion(pendingJob.data);
          break;
        case 'character_preview':
          result = await this.processCharacterPreview(pendingJob.data);
          break;
        case 'episode_image':
          result = await this.processEpisodeImage(pendingJob.data);
          break;
        default:
          throw new Error(`Unknown job type: ${pendingJob.type}`);
      }
      
      // Mark as completed
      pendingJob.status = 'completed';
      pendingJob.result = result;
      pendingJob.completedAt = new Date();
      this.emit('job:completed', pendingJob);
      
    } catch (error: any) {
      console.error(`Job ${pendingJob.id} failed:`, error);
      
      // Check if should retry
      if (pendingJob.attempts < this.maxRetries) {
        pendingJob.status = 'pending';
        pendingJob.error = `Attempt ${pendingJob.attempts} failed: ${error.message}`;
        this.emit('job:retry', pendingJob);
      } else {
        pendingJob.status = 'failed';
        pendingJob.error = error.message;
        pendingJob.completedAt = new Date();
        this.emit('job:failed', pendingJob);
      }
    } finally {
      this.processingJobs.delete(pendingJob.id);
      // Process next job
      setImmediate(() => this.processNext());
    }
  }

  private async processPixarConversion(data: any): Promise<any> {
    // Import dependencies dynamically to avoid circular dependencies
    const { processPixarConversionInternal } = await import('./imageProcessor');
    return processPixarConversionInternal(data);
  }

  private async processCharacterPreview(data: any): Promise<any> {
    // Placeholder for character preview processing
    // This would call the actual image generation logic
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate processing
    return { success: true, imageUrl: 'generated-image-url' };
  }

  private async processEpisodeImage(data: any): Promise<any> {
    // Placeholder for episode image processing
    // This would call the actual episode image generation logic
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate processing
    return { success: true, imageUrl: 'episode-image-url' };
  }

  private cleanup() {
    const now = Date.now();
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours
    
    for (const [jobId, job] of this.jobs.entries()) {
      const age = now - job.createdAt.getTime();
      if (age > maxAge && job.status !== 'processing') {
        this.jobs.delete(jobId);
      }
    }
  }

  // Get queue statistics
  getStats() {
    const jobs = Array.from(this.jobs.values());
    return {
      total: jobs.length,
      pending: jobs.filter(j => j.status === 'pending').length,
      processing: jobs.filter(j => j.status === 'processing').length,
      completed: jobs.filter(j => j.status === 'completed').length,
      failed: jobs.filter(j => j.status === 'failed').length,
      avgProcessingTime: this.calculateAvgProcessingTime(jobs)
    };
  }

  private calculateAvgProcessingTime(jobs: ImageJob[]): number {
    const completedJobs = jobs.filter(j => 
      j.status === 'completed' && j.startedAt && j.completedAt
    );
    
    if (completedJobs.length === 0) return 0;
    
    const totalTime = completedJobs.reduce((sum, job) => {
      return sum + (job.completedAt!.getTime() - job.startedAt!.getTime());
    }, 0);
    
    return Math.round(totalTime / completedJobs.length / 1000); // Return in seconds
  }
}

// Singleton instance
export const imageQueue = new ImageProcessingQueue();

// Log queue events
imageQueue.on('job:added', (job) => {
  console.log(`[Queue] Job added: ${job.id} (${job.type})`);
});

imageQueue.on('job:processing', (job) => {
  console.log(`[Queue] Processing job: ${job.id} (attempt ${job.attempts})`);
});

imageQueue.on('job:completed', (job) => {
  const duration = job.completedAt!.getTime() - job.startedAt!.getTime();
  console.log(`[Queue] Job completed: ${job.id} in ${duration}ms`);
});

imageQueue.on('job:failed', (job) => {
  console.error(`[Queue] Job failed: ${job.id} - ${job.error}`);
});

imageQueue.on('job:retry', (job) => {
  console.log(`[Queue] Job retry scheduled: ${job.id} (attempt ${job.attempts})`);
});