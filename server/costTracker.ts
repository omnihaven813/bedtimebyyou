interface CostEntry {
  id: string;
  timestamp: Date;
  userId?: string;
  operation: string;
  model?: string;
  tokenCount?: number;
  imageSize?: string;
  cost: number;
  metadata?: any;
}

class CostTracker {
  private costs: CostEntry[] = [];
  private readonly MAX_ENTRIES = 10000;
  
  // Pricing estimates (update these based on actual OpenAI pricing)
  private readonly PRICING = {
    'gpt-4o': {
      input: 0.005, // per 1K tokens
      output: 0.015  // per 1K tokens
    },
    'dall-e-3': {
      '1024x1024': {
        standard: 0.04,
        hd: 0.08
      },
      '1024x1792': {
        standard: 0.08,
        hd: 0.12
      },
      '1792x1024': {
        standard: 0.08,
        hd: 0.12
      }
    },
    'tts-1': 0.015, // per 1K characters
    'tts-1-hd': 0.030 // per 1K characters
  };

  logImageGeneration(params: {
    userId?: string;
    model: string;
    size: string;
    quality: string;
    prompt: string;
  }): void {
    const cost = this.calculateImageCost(params.model, params.size, params.quality);
    
    this.addEntry({
      id: `img-${Date.now()}`,
      timestamp: new Date(),
      userId: params.userId,
      operation: 'image_generation',
      model: params.model,
      imageSize: params.size,
      cost,
      metadata: {
        quality: params.quality,
        promptLength: params.prompt.length
      }
    });

    console.log(`[Cost] Image generation: $${cost.toFixed(4)} (${params.model}, ${params.size}, ${params.quality})`);
  }

  logTextGeneration(params: {
    userId?: string;
    model: string;
    inputTokens: number;
    outputTokens: number;
    purpose: string;
  }): void {
    const cost = this.calculateTextCost(params.model, params.inputTokens, params.outputTokens);
    
    this.addEntry({
      id: `text-${Date.now()}`,
      timestamp: new Date(),
      userId: params.userId,
      operation: 'text_generation',
      model: params.model,
      tokenCount: params.inputTokens + params.outputTokens,
      cost,
      metadata: {
        inputTokens: params.inputTokens,
        outputTokens: params.outputTokens,
        purpose: params.purpose
      }
    });

    console.log(`[Cost] Text generation: $${cost.toFixed(4)} (${params.model}, ${params.inputTokens + params.outputTokens} tokens)`);
  }

  logTTSGeneration(params: {
    userId?: string;
    model: string;
    characters: number;
  }): void {
    const cost = this.calculateTTSCost(params.model, params.characters);
    
    this.addEntry({
      id: `tts-${Date.now()}`,
      timestamp: new Date(),
      userId: params.userId,
      operation: 'tts_generation',
      model: params.model,
      cost,
      metadata: {
        characters: params.characters
      }
    });

    console.log(`[Cost] TTS generation: $${cost.toFixed(4)} (${params.model}, ${params.characters} chars)`);
  }

  private calculateImageCost(model: string, size: string, quality: string): number {
    if (model === 'dall-e-3') {
      const sizeKey = size as keyof typeof this.PRICING['dall-e-3'];
      const sizePricing = this.PRICING['dall-e-3'][sizeKey];
      if (sizePricing) {
        return quality === 'hd' ? sizePricing.hd : sizePricing.standard;
      }
    }
    return 0.04; // Default fallback
  }

  private calculateTextCost(model: string, inputTokens: number, outputTokens: number): number {
    const pricing = this.PRICING[model as keyof typeof this.PRICING];
    if (pricing && typeof pricing === 'object' && 'input' in pricing) {
      const inputCost = (inputTokens / 1000) * pricing.input;
      const outputCost = (outputTokens / 1000) * pricing.output;
      return inputCost + outputCost;
    }
    return 0; // Unknown model
  }

  private calculateTTSCost(model: string, characters: number): number {
    const rate = this.PRICING[model as keyof typeof this.PRICING];
    if (typeof rate === 'number') {
      return (characters / 1000) * rate;
    }
    return 0;
  }

  private addEntry(entry: CostEntry): void {
    this.costs.push(entry);
    
    // Keep only recent entries to prevent memory bloat
    if (this.costs.length > this.MAX_ENTRIES) {
      this.costs = this.costs.slice(-this.MAX_ENTRIES);
    }
    
    // Also persist to database if needed
    this.persistToDatabase(entry).catch(console.error);
  }

  private async persistToDatabase(entry: CostEntry): Promise<void> {
    // This would save to a costs table in the database
    // For now, just log it
    if (process.env.ENABLE_COST_PERSISTENCE === 'true') {
      // await db.insert(costs).values(entry);
    }
  }

  getStats(days: number = 7): {
    total: number;
    byOperation: Record<string, number>;
    byUser: Record<string, number>;
    daily: Array<{ date: string; cost: number }>;
    averagePerOperation: Record<string, number>;
  } {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    
    const relevantCosts = this.costs.filter(c => c.timestamp >= cutoff);
    
    const stats = {
      total: 0,
      byOperation: {} as Record<string, number>,
      byUser: {} as Record<string, number>,
      daily: [] as Array<{ date: string; cost: number }>,
      averagePerOperation: {} as Record<string, number>
    };

    // Calculate totals
    const dailyMap = new Map<string, number>();
    const operationCounts = {} as Record<string, number>;

    for (const entry of relevantCosts) {
      stats.total += entry.cost;
      
      // By operation
      stats.byOperation[entry.operation] = (stats.byOperation[entry.operation] || 0) + entry.cost;
      operationCounts[entry.operation] = (operationCounts[entry.operation] || 0) + 1;
      
      // By user
      const userId = entry.userId || 'anonymous';
      stats.byUser[userId] = (stats.byUser[userId] || 0) + entry.cost;
      
      // Daily
      const dateKey = entry.timestamp.toISOString().split('T')[0];
      dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + entry.cost);
    }

    // Convert daily map to array
    stats.daily = Array.from(dailyMap.entries())
      .map(([date, cost]) => ({ date, cost }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Calculate averages
    for (const operation in stats.byOperation) {
      stats.averagePerOperation[operation] = 
        stats.byOperation[operation] / operationCounts[operation];
    }

    return stats;
  }

  estimateStoryCost(storyType: 'single' | 'pack' | 'monthly'): number {
    let estimatedCost = 0;
    
    switch (storyType) {
      case 'single':
        // 1 story generation + 1 image
        estimatedCost += 0.02; // GPT-4 for story
        estimatedCost += 0.08; // DALL-E 3 HD image
        break;
      case 'pack':
        // 3 stories + 3 images
        estimatedCost += 0.06; // 3x GPT-4 for stories
        estimatedCost += 0.24; // 3x DALL-E 3 HD images
        break;
      case 'monthly':
        // 30 episodes + 30 images (rough estimate)
        estimatedCost += 0.60; // 30x GPT-4 for episodes
        estimatedCost += 2.40; // 30x DALL-E 3 HD images
        break;
    }
    
    return estimatedCost;
  }

  // Get costs for admin dashboard
  getAdminReport(): {
    today: number;
    yesterday: number;
    last7Days: number;
    last30Days: number;
    topUsers: Array<{ userId: string; cost: number }>;
    costBreakdown: Record<string, number>;
  } {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const stats7 = this.getStats(7);
    const stats30 = this.getStats(30);
    
    // Calculate today and yesterday
    const todayCosts = this.costs.filter(c => c.timestamp >= today);
    const yesterdayCosts = this.costs.filter(c => 
      c.timestamp >= yesterday && c.timestamp < today
    );
    
    const todayTotal = todayCosts.reduce((sum, c) => sum + c.cost, 0);
    const yesterdayTotal = yesterdayCosts.reduce((sum, c) => sum + c.cost, 0);
    
    // Get top users
    const topUsers = Object.entries(stats30.byUser)
      .map(([userId, cost]) => ({ userId, cost }))
      .sort((a, b) => b.cost - a.cost)
      .slice(0, 10);
    
    return {
      today: todayTotal,
      yesterday: yesterdayTotal,
      last7Days: stats7.total,
      last30Days: stats30.total,
      topUsers,
      costBreakdown: stats30.byOperation
    };
  }
}

// Singleton instance
export const costTracker = new CostTracker();

// Helper function to estimate token count (rough approximation)
export function estimateTokens(text: string): number {
  // Rough estimate: 1 token ≈ 4 characters
  return Math.ceil(text.length / 4);
}