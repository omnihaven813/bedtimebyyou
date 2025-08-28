import { Request, Response, NextFunction } from 'express';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const rateLimitStores: { [endpoint: string]: RateLimitStore } = {};

export function createRateLimiter(endpoint: string) {
  // Initialize store for this endpoint if not exists
  if (!rateLimitStores[endpoint]) {
    rateLimitStores[endpoint] = {};
  }

  return (req: Request, res: Response, next: NextFunction) => {
    const windowMs = parseInt(process.env.RL_WINDOW_MS || '60000'); // Default 1 minute
    const max = parseInt(process.env.RL_MAX || '10'); // Default 10 requests
    
    // Get user identifier (prefer authenticated user, fallback to IP)
    const userId = (req as any).user?.id || 
                   (req as any).user?.claims?.sub || 
                   req.ip || 
                   'anonymous';
    
    const key = `${endpoint}:${userId}`;
    const now = Date.now();
    const store = rateLimitStores[endpoint];
    
    // Clean up expired entries periodically
    if (Math.random() < 0.01) { // 1% chance on each request
      for (const k in store) {
        if (store[k].resetTime < now) {
          delete store[k];
        }
      }
    }
    
    // Initialize or get existing rate limit data
    if (!store[key] || store[key].resetTime < now) {
      store[key] = {
        count: 0,
        resetTime: now + windowMs
      };
    }
    
    // Check rate limit
    if (store[key].count >= max) {
      const retryAfter = Math.ceil((store[key].resetTime - now) / 1000);
      res.setHeader('X-RateLimit-Limit', max.toString());
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('X-RateLimit-Reset', new Date(store[key].resetTime).toISOString());
      res.setHeader('Retry-After', retryAfter.toString());
      
      return res.status(429).json({
        error: 'Too many requests',
        message: `Rate limit exceeded. Please wait ${retryAfter} seconds before trying again.`,
        retryAfter
      });
    }
    
    // Increment counter and proceed
    store[key].count++;
    
    // Set rate limit headers
    res.setHeader('X-RateLimit-Limit', max.toString());
    res.setHeader('X-RateLimit-Remaining', (max - store[key].count).toString());
    res.setHeader('X-RateLimit-Reset', new Date(store[key].resetTime).toISOString());
    
    next();
  };
}

// Cleanup function to prevent memory leaks
export function cleanupRateLimitStores() {
  const now = Date.now();
  for (const endpoint in rateLimitStores) {
    const store = rateLimitStores[endpoint];
    for (const key in store) {
      if (store[key].resetTime < now) {
        delete store[key];
      }
    }
  }
}

// Run cleanup every 5 minutes
setInterval(cleanupRateLimitStores, 5 * 60 * 1000);