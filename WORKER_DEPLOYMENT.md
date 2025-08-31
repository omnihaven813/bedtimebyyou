# Worker Deployment Guide for Replit

## Overview
This application now supports background job processing using BullMQ and Redis. The worker system handles heavy operations like story generation, image generation, and PDF creation asynchronously.

## Architecture

### Web Server Mode (Default)
- Handles HTTP requests
- Enqueues jobs to Redis queues
- Returns immediately with job IDs
- Can check job status via API

### Worker Mode
- Processes queued jobs
- Runs story/image/audio generation
- Updates job progress in Redis
- Scales independently

## Deployment Configuration

### 1. Set Up Redis (Upstash)
1. Sign up for Upstash at https://upstash.com
2. Create a Redis database
3. Copy the connection URL (starts with `redis://` or `rediss://`)
4. Add to Replit Secrets: `REDIS_URL=your-upstash-url`

### 2. Configure Web Server (Already Running)
The main deployment runs in web mode by default:
- Environment: `WORKER=0` (default)
- Serves HTTP traffic on port 5000
- Enqueues jobs to Redis

### 3. Add Worker Deployment
Create a new Replit deployment called "Worker":

**Deployment Settings:**
- Name: `Worker`
- Start Command: `WORKER=1 npm run dev`
- Machine: 4 vCPU / 8 GB RAM
- Autoscale:
  - Min instances: 0-1
  - Max instances: 2
  - Scale down after 5 minutes of inactivity

**Environment Variables:**
```env
WORKER=1
STORY_WORKER_CONCURRENCY=2
IMAGE_WORKER_CONCURRENCY=3
PDF_WORKER_CONCURRENCY=5
AUDIO_WORKER_CONCURRENCY=2
REDIS_URL=<same as web server>
OPENAI_API_KEY=<same as web server>
STRIPE_SECRET_KEY=<same as web server>
```

## Queue Management

### Admin Endpoints
Monitor and manage queues via admin API:

```bash
# Get queue statistics
curl -X GET https://your-app.replit.app/api/admin/queue-stats \
  -H "x-admin-token: YOUR_ADMIN_TOKEN"

# View specific job
curl -X GET https://your-app.replit.app/api/admin/queue/job/JOB_ID \
  -H "x-admin-token: YOUR_ADMIN_TOKEN"

# Pause queue processing
curl -X POST https://your-app.replit.app/api/admin/queue/pause \
  -H "x-admin-token: YOUR_ADMIN_TOKEN"

# Resume queue processing
curl -X POST https://your-app.replit.app/api/admin/queue/resume \
  -H "x-admin-token: YOUR_ADMIN_TOKEN"

# Clean old completed jobs
curl -X POST https://your-app.replit.app/api/admin/queue/clean \
  -H "x-admin-token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"grace": 3600000}'
```

## Testing Worker Mode Locally

To test worker mode in development:

```bash
# Terminal 1: Run web server
WORKER=0 npm run dev

# Terminal 2: Run worker
WORKER=1 npm run dev
```

## Monitoring

### Queue Metrics
The `/api/admin/queue-stats` endpoint returns:
- `waiting`: Jobs waiting to be processed
- `active`: Jobs currently being processed
- `completed`: Total completed jobs
- `failed`: Total failed jobs
- `redisAvailable`: Whether Redis is connected

### Worker Health
Workers log their activity:
- Job start/completion
- Processing errors
- Queue connection status

## Scaling Considerations

### Worker Concurrency
Adjust based on workload:
- `STORY_WORKER_CONCURRENCY`: Heavy AI processing (default: 2)
- `IMAGE_WORKER_CONCURRENCY`: DALL-E generation (default: 3)
- `PDF_WORKER_CONCURRENCY`: Light processing (default: 5)
- `AUDIO_WORKER_CONCURRENCY`: TTS generation (default: 2)

### Instance Scaling
- Start with 1 worker instance
- Scale to 2 during peak hours
- Use autoscaling to optimize costs

## Troubleshooting

### Redis Connection Issues
- Check `REDIS_URL` is correctly set
- Verify Upstash database is active
- Check network connectivity

### Jobs Not Processing
1. Verify worker is running (`WORKER=1`)
2. Check Redis connection
3. Review worker logs for errors
4. Check queue isn't paused

### Memory Issues
- Reduce worker concurrency
- Increase worker RAM allocation
- Clean old completed jobs regularly

## Cost Optimization

1. **Use Autoscaling**: Set min instances to 0-1
2. **Clean Jobs**: Remove old completed jobs regularly
3. **Optimize Concurrency**: Balance throughput vs resource usage
4. **Monitor Usage**: Track Redis operations and worker uptime

## Fallback Behavior

When Redis is not configured:
- Web server continues to work
- Jobs are processed synchronously (blocking)
- Queue endpoints return "not available" messages
- No impact on core functionality

## Security Notes

- Keep `REDIS_URL` secure in Replit Secrets
- Use TLS connections (`rediss://`) for production
- Rotate admin tokens regularly
- Monitor queue for suspicious activity