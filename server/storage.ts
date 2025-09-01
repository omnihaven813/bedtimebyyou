import { 
  type User, 
  type InsertUser, 
  type StoryOrder, 
  type InsertStoryOrder, 
  type VoiceClone, 
  type InsertVoiceClone,
  type Badge,
  type InsertBadge,
  type UserAchievement,
  type InsertUserAchievement,
  type UserStats,
  type InsertUserStats,
  type FreeTrialAttempt,
  type InsertFreeTrialAttempt,
  // New webhook-based types
  type Order,
  type InsertOrder, 
  type Subscription,
  type InsertSubscription,
  type WebhookEvent,
  type InsertWebhookEvent,
  users,
  orders,
  subscriptions,
  webhookEvents,
  storyOrders,
  freeTrialAttempts,
  seriesBible
} from "@shared/schema";
import { db } from "./db";
import { eq, sql, desc, and } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // Legacy user methods (maintaining backward compatibility)
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // New webhook-based user methods
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(userData: { email: string; stripeCustomerId?: string }): Promise<User>;
  
  // Token exchange for security
  exchangeSessionForToken(sessionId: string): Promise<string | null>;
  
  // Webhook-based order methods
  getOrder(id: string): Promise<Order | undefined>;
  getOrderBySessionId(sessionId: string): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrderStatus(sessionId: string, status: string, payload?: any): Promise<Order | undefined>;
  
  // Subscription methods
  getSubscription(stripeSubscriptionId: string): Promise<Subscription | undefined>;
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;
  updateSubscription(stripeSubscriptionId: string, updates: Partial<Subscription>): Promise<Subscription>;
  
  // Webhook event logging
  createWebhookEvent(event: InsertWebhookEvent): Promise<WebhookEvent>;
  getWebhookEvents(limit?: number): Promise<WebhookEvent[]>;
  markWebhookProcessed(stripeEventId: string, error?: string): Promise<void>;
  
  getStoryOrder(id: string): Promise<StoryOrder | undefined>;
  getStoryOrderBySessionId(sessionId: string): Promise<StoryOrder | undefined>;
  createStoryOrder(order: InsertStoryOrder): Promise<StoryOrder>;
  updateStoryOrder(id: string, updates: Partial<StoryOrder>): Promise<StoryOrder>;
  updateStorySharing(id: string): Promise<void>;
  
  // User-based story access methods
  getStoriesByUserId(userId: string): Promise<StoryOrder[]>;
  getUserStoryOrder(storyId: string, userId: string): Promise<StoryOrder | undefined>;
  
  // Free trial tracking methods
  getFreeTrialAttemptsByEmail(email: string): Promise<FreeTrialAttempt | undefined>;
  incrementFreeTrialAttempt(email: string, ipAddress?: string, trialId?: string): Promise<FreeTrialAttempt>;
  canCreateFreeTrial(email: string): Promise<boolean>;
  
  // Story revision methods
  canReviseStory(storyId: string): Promise<boolean>;
  requestStoryRevision(storyId: string, instruction: string): Promise<StoryOrder>;
  
  // Voice clone methods
  createVoiceClone(voiceClone: InsertVoiceClone): Promise<VoiceClone>;
  getVoiceClone(id: string): Promise<VoiceClone | undefined>;
  getVoiceClonesByEmail(email: string): Promise<VoiceClone[]>;
  updateVoiceClone(id: string, updates: Partial<VoiceClone>): Promise<VoiceClone>;
  
  // Achievement system methods
  createBadge(badge: InsertBadge): Promise<Badge>;
  getAllBadges(): Promise<Badge[]>;
  getBadgesByCategory(category: string): Promise<Badge[]>;
  
  getUserStats(userId: string): Promise<UserStats | undefined>;
  createUserStats(stats: InsertUserStats): Promise<UserStats>;
  updateUserStats(userId: string, updates: Partial<UserStats>): Promise<UserStats>;
  
  getUserAchievements(userId: string): Promise<UserAchievement[]>;
  createUserAchievement(achievement: InsertUserAchievement): Promise<UserAchievement>;
  updateUserAchievement(id: string, updates: Partial<UserAchievement>): Promise<UserAchievement>;
  
  // Helper methods for achievement logic
  checkAndUnlockAchievements(userId: string): Promise<UserAchievement[]>;
  calculateProgress(userId: string, badgeId: string): Promise<number>;
  
  // Missing methods called in routes.ts
  getUserById(id: string): Promise<User | undefined>;
  getRecentStoryOrders(limit?: number): Promise<StoryOrder[]>;
  getRecentEpisodesWithQuality(limit?: number): Promise<any[]>;
  getSeriesBible(seriesId: string): Promise<any>;
  updateSeriesBible(seriesId: string, updates: any): Promise<any>;
  logAdminAudit(action: string, details: any): Promise<void>;
  getUserByRefCode(refCode: string): Promise<User | undefined>;
  createReferral(data: any): Promise<any>;
  getReferralCountForUser(userId: string): Promise<number>;
  updateReferral(id: string, updates: any): Promise<any>;
}

// Database-backed storage implementation for webhook processing
export class DatabaseStorage implements IStorage {
  // New webhook-based user methods
  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async upsertUser(userData: { email: string; stripeCustomerId?: string }): Promise<User> {
    // First try to find existing user by email
    const existingUser = await this.getUserByEmail(userData.email);
    
    if (existingUser) {
      // Update existing user with Stripe customer ID if provided
      if (userData.stripeCustomerId) {
        const [user] = await db
          .update(users)
          .set({ stripeCustomerId: userData.stripeCustomerId })
          .where(eq(users.email, userData.email))
          .returning();
        return user;
      }
      return existingUser;
    }
    
    // Create new user with required fields for webhook-based registration
    const [user] = await db
      .insert(users)
      .values({
        email: userData.email,
        stripeCustomerId: userData.stripeCustomerId,
        isGuest: false,
        magicLinkSent: false,
      })
      .returning();
    return user;
  }

  // Token exchange implementation for secure access
  async exchangeSessionForToken(sessionId: string): Promise<string | null> {
    // First verify the order exists and is paid
    const order = await this.getOrderBySessionId(sessionId);
    if (!order || order.status !== 'paid') {
      return null;
    }
    
    try {
      // Generate short-lived access token
      const { generateAccessToken } = await import('./supabaseAuth');
      const token = await generateAccessToken({
        orderId: order.id,
        userId: order.userId || undefined,
      });
      
      return token;
    } catch (error) {
      console.error('Token generation failed:', error);
      return null;
    }
  }

  // Webhook-based order methods
  async getOrder(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async getOrderBySessionId(sessionId: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.stripeSessionId, sessionId));
    return order;
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [newOrder] = await db.insert(orders).values(order).returning();
    return newOrder;
  }

  async updateOrderStatus(sessionId: string, status: string, payload?: any): Promise<Order | undefined> {
    const [order] = await db
      .update(orders)
      .set({ status, payload })
      .where(eq(orders.stripeSessionId, sessionId))
      .returning();
    return order;
  }

  // Subscription methods
  async getSubscription(stripeSubscriptionId: string): Promise<Subscription | undefined> {
    const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.stripeSubscriptionId, stripeSubscriptionId));
    return sub;
  }

  async createSubscription(subscription: InsertSubscription): Promise<Subscription> {
    const [newSub] = await db.insert(subscriptions).values(subscription).returning();
    return newSub;
  }

  async updateSubscription(stripeSubscriptionId: string, updates: Partial<Subscription>): Promise<Subscription> {
    const [sub] = await db
      .update(subscriptions)
      .set(updates)
      .where(eq(subscriptions.stripeSubscriptionId, stripeSubscriptionId))
      .returning();
    return sub;
  }

  // Webhook event logging
  async createWebhookEvent(event: InsertWebhookEvent): Promise<WebhookEvent> {
    const [newEvent] = await db.insert(webhookEvents).values(event).returning();
    return newEvent;
  }

  async getWebhookEvents(limit: number = 50): Promise<WebhookEvent[]> {
    return await db.select().from(webhookEvents).limit(limit).orderBy(desc(webhookEvents.createdAt));
  }

  async markWebhookProcessed(stripeEventId: string, error?: string): Promise<void> {
    await db
      .update(webhookEvents)
      .set({ processed: true, error })
      .where(eq(webhookEvents.stripeEventId, stripeEventId));
  }

  // Legacy methods - maintain backward compatibility by delegating to existing story orders table
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    // Legacy username lookup - not supported in new schema
    return undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async getStoryOrder(id: string): Promise<StoryOrder | undefined> {
    const [order] = await db.select().from(storyOrders).where(eq(storyOrders.id, id));
    return order;
  }

  async getStoryOrderBySessionId(sessionId: string): Promise<StoryOrder | undefined> {
    const [order] = await db.select().from(storyOrders).where(eq(storyOrders.stripeSessionId, sessionId));
    return order;
  }

  async createStoryOrder(order: InsertStoryOrder): Promise<StoryOrder> {
    // Ensure we have required fields with defaults and clean up data types
    const orderData: any = {
      ...order,
      // Don't set id or status - they're auto-generated or have defaults
    };
    
    // Remove any undefined or string date fields that should be Date objects
    delete orderData.createdAt; // Let database set this
    delete orderData.lastSharedAt; // This should be null by default
    
    // Clean up any undefined values that might cause issues
    Object.keys(orderData).forEach(key => {
      if (orderData[key] === undefined) {
        delete orderData[key];
      }
    });
    
    // Debug logging
    console.log('Creating story order with data:', JSON.stringify(orderData, null, 2));
    
    try {
      const [newOrder] = await db.insert(storyOrders).values(orderData).returning();
      return newOrder;
    } catch (error) {
      console.error('Database insert error:', error);
      console.error('Order data that caused error:', orderData);
      throw error;
    }
  }

  async updateStoryOrder(id: string, updates: Partial<StoryOrder>): Promise<StoryOrder> {
    // Remove any Date string conversions that might be passed
    const cleanUpdates = { ...updates };
    if (cleanUpdates.createdAt && typeof cleanUpdates.createdAt === 'string') {
      cleanUpdates.createdAt = new Date(cleanUpdates.createdAt);
    }
    if (cleanUpdates.lastSharedAt && typeof cleanUpdates.lastSharedAt === 'string') {
      cleanUpdates.lastSharedAt = new Date(cleanUpdates.lastSharedAt);
    }
    const [order] = await db
      .update(storyOrders)
      .set(cleanUpdates)
      .where(eq(storyOrders.id, id))
      .returning();
    return order;
  }

  async updateStorySharing(id: string): Promise<void> {
    await db
      .update(storyOrders)
      .set({ 
        timesShared: sql`${storyOrders.timesShared} + 1`,
        lastSharedAt: new Date()
      })
      .where(eq(storyOrders.id, id));
  }

  // User-based story access methods
  async getStoriesByUserId(userId: string): Promise<StoryOrder[]> {
    return await db.select().from(storyOrders)
      .where(eq(storyOrders.userId, userId))
      .orderBy(desc(storyOrders.createdAt));
  }

  async getUserStoryOrder(storyId: string, userId: string): Promise<StoryOrder | undefined> {
    const [order] = await db.select().from(storyOrders)
      .where(and(
        eq(storyOrders.id, storyId),
        eq(storyOrders.userId, userId)
      ));
    return order;
  }

  // Legacy methods that need basic implementations
  async createVoiceClone(voiceClone: InsertVoiceClone): Promise<VoiceClone> {
    throw new Error("Voice clone methods not implemented in DatabaseStorage yet");
  }

  async getVoiceClone(id: string): Promise<VoiceClone | undefined> {
    throw new Error("Voice clone methods not implemented in DatabaseStorage yet");
  }

  async getVoiceClonesByEmail(email: string): Promise<VoiceClone[]> {
    throw new Error("Voice clone methods not implemented in DatabaseStorage yet");
  }

  async updateVoiceClone(id: string, updates: Partial<VoiceClone>): Promise<VoiceClone> {
    throw new Error("Voice clone methods not implemented in DatabaseStorage yet");
  }

  // Achievement system methods - not implemented in database version yet
  async createBadge(badge: InsertBadge): Promise<Badge> {
    throw new Error("Achievement methods not implemented in DatabaseStorage yet");
  }

  async getAllBadges(): Promise<Badge[]> {
    return [];
  }

  async getBadgesByCategory(category: string): Promise<Badge[]> {
    return [];
  }

  async getUserStats(userId: string): Promise<UserStats | undefined> {
    return undefined;
  }

  async createUserStats(stats: InsertUserStats): Promise<UserStats> {
    throw new Error("User stats not implemented in DatabaseStorage yet");
  }

  async updateUserStats(userId: string, updates: Partial<UserStats>): Promise<UserStats> {
    throw new Error("User stats not implemented in DatabaseStorage yet");
  }

  async getUserAchievements(userId: string): Promise<UserAchievement[]> {
    return [];
  }

  async createUserAchievement(achievement: InsertUserAchievement): Promise<UserAchievement> {
    throw new Error("Achievement methods not implemented in DatabaseStorage yet");
  }

  async updateUserAchievement(id: string, updates: Partial<UserAchievement>): Promise<UserAchievement> {
    throw new Error("Achievement methods not implemented in DatabaseStorage yet");
  }

  async checkAndUnlockAchievements(userId: string): Promise<UserAchievement[]> {
    return [];
  }

  async calculateProgress(userId: string, badgeId: string): Promise<number> {
    return 0;
  }

  // Implementation of missing methods called in routes.ts
  async getUserById(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getRecentStoryOrders(limit: number = 10): Promise<StoryOrder[]> {
    return await db.select().from(storyOrders).limit(limit).orderBy(desc(storyOrders.createdAt));
  }

  async getRecentEpisodesWithQuality(limit: number = 10): Promise<any[]> {
    // Return empty array as episodes system is not fully implemented
    return [];
  }

  async getSeriesBible(seriesId: string): Promise<any> {
    const [bible] = await db.select().from(seriesBible).where(eq(seriesBible.seriesId, seriesId));
    return bible;
  }

  async updateSeriesBible(seriesId: string, updates: any): Promise<any> {
    const [updated] = await db
      .update(seriesBible)
      .set(updates)
      .where(eq(seriesBible.seriesId, seriesId))
      .returning();
    return updated;
  }

  async logAdminAudit(action: string, details: any): Promise<void> {
    // Admin audit logging not implemented yet - could add audit log table
    console.log(`[ADMIN AUDIT] ${action}:`, details);
  }

  async getUserByRefCode(refCode: string): Promise<User | undefined> {
    // Referral system not fully implemented yet
    return undefined;
  }

  async createReferral(data: any): Promise<any> {
    // Referral system not fully implemented yet
    return null;
  }

  async getReferralCountForUser(userId: string): Promise<number> {
    // Referral system not fully implemented yet
    return 0;
  }

  async updateReferral(id: string, updates: any): Promise<any> {
    // Referral system not fully implemented yet
    return null;
  }

  // Free trial tracking methods implementation
  async getFreeTrialAttemptsByEmail(email: string): Promise<FreeTrialAttempt | undefined> {
    const [attempt] = await db.select().from(freeTrialAttempts).where(eq(freeTrialAttempts.email, email));
    return attempt;
  }

  async incrementFreeTrialAttempt(email: string, ipAddress?: string, trialId?: string): Promise<FreeTrialAttempt> {
    // Use atomic upsert operation to prevent race conditions
    try {
      // First, try to insert a new record
      const [newAttempt] = await db
        .insert(freeTrialAttempts)
        .values({
          email,
          ipAddress,
          attemptCount: 1,
          trialId
        })
        .returning();
      return newAttempt;
    } catch (error) {
      // If insertion fails due to duplicate email, increment existing record
      const [updated] = await db
        .update(freeTrialAttempts)
        .set({ 
          attemptCount: sql`${freeTrialAttempts.attemptCount} + 1`,
          trialId: trialId ? trialId : freeTrialAttempts.trialId,
          updatedAt: new Date()
        })
        .where(eq(freeTrialAttempts.email, email))
        .returning();
      return updated;
    }
  }

  async canCreateFreeTrial(email: string): Promise<boolean> {
    const attempt = await this.getFreeTrialAttemptsByEmail(email);
    return !attempt || attempt.attemptCount < 3;
  }

  // Story revision methods implementation
  async canReviseStory(storyId: string): Promise<boolean> {
    const story = await this.getStoryOrder(storyId);
    if (!story) return false;
    
    return story.revisionsUsed < story.maxRevisions;
  }

  async requestStoryRevision(storyId: string, instruction: string): Promise<StoryOrder> {
    const story = await this.getStoryOrder(storyId);
    if (!story) {
      throw new Error("Story not found");
    }
    
    if (!await this.canReviseStory(storyId)) {
      throw new Error("Maximum revisions reached");
    }

    // Store original content if this is the first revision
    const originalContent = story.revisionsUsed === 0 ? story.storyContent : story.originalStoryContent;
    
    // Update revision history
    const revisionHistory = Array.isArray(story.revisionHistory) ? [...story.revisionHistory] : [];
    revisionHistory.push({
      date: new Date().toISOString(),
      instruction,
      content: story.storyContent || ""
    });

    const [updated] = await db
      .update(storyOrders)
      .set({
        revisionsUsed: story.revisionsUsed + 1,
        originalStoryContent: originalContent,
        revisionHistory,
        rewriteInstructions: instruction,
        status: "processing" // Reset to processing for regeneration
      })
      .where(eq(storyOrders.id, storyId))
      .returning();
    
    return updated;
  }

  // Helper to get sample character data for consistent image generation
  async getSampleCharacter(orderId: string): Promise<{
    visualDescriptor: string;
    descriptorJson?: any;
    avatarUrl?: string;
    characterSeed?: string;
  } | null> {
    const order = await this.getStoryOrder(orderId);
    if (!order) return null;
    
    return {
      visualDescriptor: order.visualDescriptor || '',
      descriptorJson: order.descriptorJson || undefined,
      avatarUrl: order.avatarUrl || undefined,
      characterSeed: order.characterSeed || undefined
    };
  }
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private storyOrders: Map<string, StoryOrder>;
  private voiceClones: Map<string, VoiceClone>;
  private badges: Map<string, Badge>;
  private userStats: Map<string, UserStats>;
  private userAchievements: Map<string, UserAchievement>;
  private freeTrialAttempts: Map<string, FreeTrialAttempt>;

  constructor() {
    this.users = new Map();
    this.storyOrders = new Map();
    this.voiceClones = new Map();
    this.badges = new Map();
    this.userStats = new Map();
    this.userAchievements = new Map();
    this.freeTrialAttempts = new Map();
    
    // Initialize default badges
    this.initializeDefaultBadges();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    // Username-based lookup not supported in new schema
    return undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async upsertUser(userData: { email: string; stripeCustomerId?: string }): Promise<User> {
    const existingUser = await this.getUserByEmail(userData.email);
    if (existingUser) {
      // Update existing user
      const updatedUser = { ...existingUser, ...userData };
      this.users.set(existingUser.id, updatedUser);
      return updatedUser;
    } else {
      // Create new user
      return this.createUser({
        email: userData.email,
        stripeCustomerId: userData.stripeCustomerId || null,
        isGuest: false,
        magicLinkSent: false
      });
    }
  }

  async exchangeSessionForToken(sessionId: string): Promise<string | null> {
    // Token exchange not implemented in MemStorage
    return null;
  }

  async getOrder(id: string): Promise<Order | undefined> {
    // Placeholder implementation
    return undefined;
  }

  async getOrderBySessionId(sessionId: string): Promise<Order | undefined> {
    // Placeholder implementation
    return undefined;
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    // Placeholder implementation
    const newOrder = { ...order, id: randomUUID(), createdAt: new Date() } as Order;
    return newOrder;
  }

  async updateOrderStatus(sessionId: string, status: string, payload?: any): Promise<Order | undefined> {
    // Placeholder implementation
    return undefined;
  }

  async getSubscription(stripeSubscriptionId: string): Promise<Subscription | undefined> {
    // Placeholder implementation
    return undefined;
  }

  async createSubscription(subscription: InsertSubscription): Promise<Subscription> {
    // Placeholder implementation
    const newSubscription = { ...subscription, id: randomUUID(), createdAt: new Date() } as Subscription;
    return newSubscription;
  }

  async updateSubscription(stripeSubscriptionId: string, updates: Partial<Subscription>): Promise<Subscription> {
    // Placeholder implementation
    return {} as Subscription;
  }

  async createWebhookEvent(event: InsertWebhookEvent): Promise<WebhookEvent> {
    // Placeholder implementation
    const newEvent = { ...event, id: randomUUID(), createdAt: new Date() } as WebhookEvent;
    return newEvent;
  }

  async getWebhookEvents(limit?: number): Promise<WebhookEvent[]> {
    // Placeholder implementation
    return [];
  }

  async markWebhookProcessed(stripeEventId: string, error?: string): Promise<void> {
    // Placeholder implementation
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      isGuest: insertUser.isGuest ?? true,
      magicLinkSent: insertUser.magicLinkSent ?? false,
      createdAt: new Date(),
      lastSignInAt: insertUser.lastSignInAt ?? null,
      supabaseUserId: insertUser.supabaseUserId ?? null,
      stripeCustomerId: insertUser.stripeCustomerId ?? null
    };
    this.users.set(id, user);
    return user;
  }

  async getStoryOrder(id: string): Promise<StoryOrder | undefined> {
    return this.storyOrders.get(id);
  }

  async getStoryOrderBySessionId(sessionId: string): Promise<StoryOrder | undefined> {
    return Array.from(this.storyOrders.values()).find(
      (order) => order.stripeSessionId === sessionId,
    );
  }

  async createStoryOrder(insertOrder: InsertStoryOrder): Promise<StoryOrder> {
    const id = randomUUID();
    const order: StoryOrder = {
      ...insertOrder,
      id,
      occasion: insertOrder.occasion || null,
      tone: insertOrder.tone || "gentle",
      storyCount: insertOrder.storyCount || 1,
      hasExtraImages: insertOrder.hasExtraImages || false,
      storyContent: null,
      illustrationUrl: null,
      illustrationPages: [],
      characterDescription: null,
      pdfUrl: null,
      status: "pending",
      createdAt: new Date(),
      // Character customization fields
      skinTone: insertOrder.skinTone || null,
      hairColor: insertOrder.hairColor || null,
      eyeColor: insertOrder.eyeColor || null,
      characterImage: insertOrder.characterImage || null,
      // Advanced features
      storyType: insertOrder.storyType || "single",
      seriesId: insertOrder.seriesId || null,
      audioUrl: insertOrder.audioUrl || null,
      voiceType: insertOrder.voiceType || null,
      voiceCloneId: insertOrder.voiceCloneId || null,
      isInteractive: insertOrder.isInteractive || false,
      educationalTheme: insertOrder.educationalTheme || null,
      familyMembers: Array.isArray(insertOrder.familyMembers) ? insertOrder.familyMembers : [],
      culturalElements: insertOrder.culturalElements || null,
      storyLength: insertOrder.storyLength || "medium",
      // Subscription fields
      subscriptionId: insertOrder.subscriptionId || null,
      isUnlimitedSubscriber: insertOrder.isUnlimitedSubscriber || false,
      // Default additional fields
      seriesDay: insertOrder.seriesDay || null,
      previousNightStory: insertOrder.previousNightStory || null,
      canRewrite: insertOrder.canRewrite !== undefined ? insertOrder.canRewrite : true,
      rewriteInstructions: insertOrder.rewriteInstructions || null,
      timesShared: insertOrder.timesShared || 0,
      lastSharedAt: insertOrder.lastSharedAt || null,
      // Revision system fields
      maxRevisions: insertOrder.maxRevisions || 3, // Default 3 revisions for all paid stories
      revisionsUsed: insertOrder.revisionsUsed || 0,
      originalStoryContent: insertOrder.originalStoryContent || null,
      revisionHistory: Array.isArray(insertOrder.revisionHistory) ? insertOrder.revisionHistory : [],
    };
    this.storyOrders.set(id, order);
    return order;
  }

  async updateStoryOrder(id: string, updates: Partial<StoryOrder>): Promise<StoryOrder> {
    const existing = this.storyOrders.get(id);
    if (!existing) {
      throw new Error("Story order not found");
    }
    
    const updated = { ...existing, ...updates };
    this.storyOrders.set(id, updated);
    return updated;
  }

  // Voice clone methods
  async createVoiceClone(insertVoiceClone: InsertVoiceClone): Promise<VoiceClone> {
    const id = randomUUID();
    const voiceClone: VoiceClone = {
      ...insertVoiceClone,
      id,
      voiceDescription: insertVoiceClone.voiceDescription || null,
      voiceModelId: null,
      status: "processing",
      stripePaymentIntentId: null,
      createdAt: new Date(),
    };
    this.voiceClones.set(id, voiceClone);
    return voiceClone;
  }

  async updateStorySharing(id: string): Promise<void> {
    const order = this.storyOrders.get(id);
    if (!order) return;
    
    order.timesShared = (order.timesShared || 0) + 1;
    order.lastSharedAt = new Date();
    this.storyOrders.set(id, order);
  }

  async getVoiceClone(id: string): Promise<VoiceClone | undefined> {
    return this.voiceClones.get(id);
  }

  async getVoiceClonesByEmail(email: string): Promise<VoiceClone[]> {
    return Array.from(this.voiceClones.values()).filter(clone => clone.email === email);
  }

  async updateVoiceClone(id: string, updates: Partial<VoiceClone>): Promise<VoiceClone> {
    const existing = this.voiceClones.get(id);
    if (!existing) {
      throw new Error("Voice clone not found");
    }
    
    const updated = { ...existing, ...updates };
    this.voiceClones.set(id, updated);
    return updated;
  }

  // Initialize default achievement badges
  private initializeDefaultBadges() {
    const defaultBadges: InsertBadge[] = [
      // Reading milestones
      { name: "First Story", description: "Read your very first personalized story!", icon: "📖", category: "reading", requirement: 1, requirementType: "stories_read", rarity: "common" },
      { name: "Story Explorer", description: "Read 5 different stories", icon: "🎭", category: "reading", requirement: 5, requirementType: "stories_read", rarity: "common" },
      { name: "Adventure Seeker", description: "Read 10 exciting adventures", icon: "🗺️", category: "reading", requirement: 10, requirementType: "stories_read", rarity: "rare" },
      { name: "Story Master", description: "Read 25 magical tales", icon: "🧙‍♀️", category: "reading", requirement: 25, requirementType: "stories_read", rarity: "epic" },
      { name: "Legend of Stories", description: "Read 50 incredible stories", icon: "👑", category: "reading", requirement: 50, requirementType: "stories_read", rarity: "legendary" },
      
      // Streak achievements
      { name: "Night Owl", description: "Read stories for 3 days in a row", icon: "🦉", category: "reading", requirement: 3, requirementType: "days_streak", rarity: "common" },
      { name: "Dream Weaver", description: "Keep a 7-day reading streak", icon: "🌙", category: "reading", requirement: 7, requirementType: "days_streak", rarity: "rare" },
      { name: "Bedtime Hero", description: "Amazing 30-day reading streak!", icon: "⭐", category: "reading", requirement: 30, requirementType: "days_streak", rarity: "epic" },
      
      // Creativity badges
      { name: "Character Creator", description: "Create your first custom character", icon: "🎨", category: "creativity", requirement: 1, requirementType: "characters_created", rarity: "common" },
      { name: "Voice Artist", description: "Create your first voice clone", icon: "🎤", category: "creativity", requirement: 1, requirementType: "voice_clones_created", rarity: "rare" },
      
      // Special achievements
      { name: "Early Bird", description: "Welcome to Starlight Stories!", icon: "🌟", category: "milestone", requirement: 1, requirementType: "joined", rarity: "common" },
      { name: "Story Collector", description: "Purchase a 3-story pack", icon: "📚", category: "milestone", requirement: 1, requirementType: "story_packs", rarity: "rare" },
    ];

    defaultBadges.forEach(badgeData => {
      const id = randomUUID();
      const fullBadge: Badge = {
        id,
        name: badgeData.name,
        description: badgeData.description,
        icon: badgeData.icon,
        createdAt: new Date(),
        category: badgeData.category,
        requirement: badgeData.requirement,
        requirementType: badgeData.requirementType,
        rarity: badgeData.rarity || "common",
        isActive: true
      };
      this.badges.set(id, fullBadge);
    });
  }

  // Achievement system implementation
  async createBadge(badge: InsertBadge): Promise<Badge> {
    const id = randomUUID();
    const fullBadge: Badge = {
      id,
      name: badge.name,
      description: badge.description,
      icon: badge.icon,
      createdAt: new Date(),
      category: badge.category,
      requirement: badge.requirement,
      requirementType: badge.requirementType,
      rarity: badge.rarity || "common",
      isActive: true
    };
    this.badges.set(id, fullBadge);
    return fullBadge;
  }

  async getAllBadges(): Promise<Badge[]> {
    return Array.from(this.badges.values()).filter(badge => badge.isActive);
  }

  async getBadgesByCategory(category: string): Promise<Badge[]> {
    return Array.from(this.badges.values()).filter(
      badge => badge.isActive && badge.category === category
    );
  }

  async getUserStats(userId: string): Promise<UserStats | undefined> {
    return this.userStats.get(userId);
  }

  async createUserStats(stats: InsertUserStats): Promise<UserStats> {
    const id = randomUUID();
    const fullStats: UserStats = {
      id,
      userId: stats.userId!,
      storiesRead: stats.storiesRead ?? null,
      totalReadingTime: stats.totalReadingTime ?? null,
      readingStreak: stats.readingStreak ?? null,
      lastReadDate: stats.lastReadDate ?? null,
      charactersCreated: stats.charactersCreated ?? null,
      voiceClonesCreated: stats.voiceClonesCreated ?? null,
      favoriteGenre: stats.favoriteGenre ?? null,
      joinedAt: new Date(),
      updatedAt: new Date()
    };
    this.userStats.set(stats.userId!, fullStats);
    return fullStats;
  }

  async updateUserStats(userId: string, updates: Partial<UserStats>): Promise<UserStats> {
    const stats = this.userStats.get(userId);
    if (!stats) {
      throw new Error(`User stats not found: ${userId}`);
    }

    const updatedStats = { ...stats, ...updates, updatedAt: new Date() };
    this.userStats.set(userId, updatedStats);
    return updatedStats;
  }

  async getUserAchievements(userId: string): Promise<UserAchievement[]> {
    return Array.from(this.userAchievements.values()).filter(
      achievement => achievement.userId === userId
    );
  }

  async createUserAchievement(achievement: InsertUserAchievement): Promise<UserAchievement> {
    const id = randomUUID();
    const fullAchievement: UserAchievement = {
      ...achievement,
      id,
      unlockedAt: new Date(),
      progress: achievement.progress || 0,
      isCompleted: achievement.isCompleted || false
    };
    this.userAchievements.set(id, fullAchievement);
    return fullAchievement;
  }

  async updateUserAchievement(id: string, updates: Partial<UserAchievement>): Promise<UserAchievement> {
    const achievement = this.userAchievements.get(id);
    if (!achievement) {
      throw new Error(`User achievement not found: ${id}`);
    }

    const updatedAchievement = { ...achievement, ...updates };
    this.userAchievements.set(id, updatedAchievement);
    return updatedAchievement;
  }

  async checkAndUnlockAchievements(userId: string): Promise<UserAchievement[]> {
    const userStats = await this.getUserStats(userId);
    if (!userStats) return [];

    const allBadges = await this.getAllBadges();
    const userAchievements = await this.getUserAchievements(userId);
    const newAchievements: UserAchievement[] = [];

    for (const badge of allBadges) {
      // Check if user already has this achievement
      const existingAchievement = userAchievements.find(a => a.badgeId === badge.id);
      if (existingAchievement?.isCompleted) continue;

      const progress = await this.calculateProgress(userId, badge.id);
      const isCompleted = progress >= badge.requirement;

      if (existingAchievement) {
        // Update progress
        if (existingAchievement.progress !== progress || existingAchievement.isCompleted !== isCompleted) {
          const updated = await this.updateUserAchievement(existingAchievement.id, {
            progress,
            isCompleted,
            unlockedAt: isCompleted ? new Date() : existingAchievement.unlockedAt
          });
          if (isCompleted) newAchievements.push(updated);
        }
      } else {
        // Create new achievement record
        const newAchievement = await this.createUserAchievement({
          userId,
          badgeId: badge.id,
          progress,
          isCompleted
        });
        if (isCompleted) newAchievements.push(newAchievement);
      }
    }

    return newAchievements;
  }

  async calculateProgress(userId: string, badgeId: string): Promise<number> {
    const badge = this.badges.get(badgeId);
    const userStats = await this.getUserStats(userId);
    
    if (!badge || !userStats) return 0;

    switch (badge.requirementType) {
      case "stories_read":
        return userStats.storiesRead || 0;
      case "days_streak":
        return userStats.readingStreak || 0;
      case "characters_created":
        return userStats.charactersCreated || 0;
      case "voice_clones_created":
        return userStats.voiceClonesCreated || 0;
      case "joined":
        return 1; // Always complete for existing users
      case "story_packs":
        // Count 3-story purchases from orders
        const orders = Array.from(this.storyOrders.values()).filter(
          order => order.status === "completed" && order.storyCount === 3
        );
        return orders.length;
      default:
        return 0;
    }
  }

  // Free trial tracking methods for MemStorage
  async getFreeTrialAttemptsByEmail(email: string): Promise<FreeTrialAttempt | undefined> {
    return this.freeTrialAttempts.get(email);
  }

  async incrementFreeTrialAttempt(email: string, ipAddress?: string, trialId?: string): Promise<FreeTrialAttempt> {
    const existing = this.freeTrialAttempts.get(email);
    
    if (existing) {
      const updated: FreeTrialAttempt = {
        ...existing,
        attemptCount: existing.attemptCount + 1,
        trialId: trialId || existing.trialId,
        updatedAt: new Date()
      };
      this.freeTrialAttempts.set(email, updated);
      return updated;
    } else {
      const newAttempt: FreeTrialAttempt = {
        id: randomUUID(),
        email,
        ipAddress: ipAddress || null,
        attemptCount: 1,
        trialId: trialId || null,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      this.freeTrialAttempts.set(email, newAttempt);
      return newAttempt;
    }
  }

  async canCreateFreeTrial(email: string): Promise<boolean> {
    const attempt = this.freeTrialAttempts.get(email);
    return !attempt || attempt.attemptCount < 3;
  }

  // User-based story access methods
  async getStoriesByUserId(userId: string): Promise<StoryOrder[]> {
    return Array.from(this.storyOrders.values())
      .filter(story => story.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getUserStoryOrder(storyId: string, userId: string): Promise<StoryOrder | undefined> {
    const story = this.storyOrders.get(storyId);
    if (!story || story.userId !== userId) {
      return undefined;
    }
    return story;
  }

  // Story revision methods for MemStorage
  async canReviseStory(storyId: string): Promise<boolean> {
    const story = this.storyOrders.get(storyId);
    if (!story) return false;
    
    return (story.revisionsUsed || 0) < (story.maxRevisions || 3);
  }

  async requestStoryRevision(storyId: string, instruction: string): Promise<StoryOrder> {
    const story = this.storyOrders.get(storyId);
    if (!story) {
      throw new Error("Story not found");
    }
    
    if (!await this.canReviseStory(storyId)) {
      throw new Error("Maximum revisions reached");
    }

    // Store original content if this is the first revision
    const originalContent = (story.revisionsUsed || 0) === 0 ? story.storyContent : story.originalStoryContent;
    
    // Update revision history
    const revisionHistory = story.revisionHistory || [];
    revisionHistory.push({
      date: new Date().toISOString(),
      instruction,
      content: story.storyContent || ""
    });

    const updated: StoryOrder = {
      ...story,
      revisionsUsed: (story.revisionsUsed || 0) + 1,
      originalStoryContent: originalContent || null,
      revisionHistory,
      rewriteInstructions: instruction,
      status: "processing" // Reset to processing for regeneration
    };
    
    this.storyOrders.set(storyId, updated);
    return updated;
  }

  // Implementation of missing methods called in routes.ts
  async getUserById(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getRecentStoryOrders(limit: number = 10): Promise<StoryOrder[]> {
    const orders = Array.from(this.storyOrders.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
    return orders;
  }

  async getRecentEpisodesWithQuality(limit: number = 10): Promise<any[]> {
    // Return empty array as episodes system is not fully implemented
    return [];
  }

  async getSeriesBible(seriesId: string): Promise<any> {
    // Series bible not implemented in memory storage yet
    return null;
  }

  async updateSeriesBible(seriesId: string, updates: any): Promise<any> {
    // Series bible not implemented in memory storage yet
    return null;
  }

  async logAdminAudit(action: string, details: any): Promise<void> {
    // Admin audit logging not implemented in memory storage
    console.log(`[ADMIN AUDIT] ${action}:`, details);
  }

  async getUserByRefCode(refCode: string): Promise<User | undefined> {
    // Referral system not implemented in memory storage yet
    return undefined;
  }

  async createReferral(data: any): Promise<any> {
    // Referral system not implemented in memory storage yet
    return null;
  }

  async getReferralCountForUser(userId: string): Promise<number> {
    // Referral system not implemented in memory storage yet
    return 0;
  }

  async updateReferral(id: string, updates: any): Promise<any> {
    // Referral system not implemented in memory storage yet
    return null;
  }
}

// Use DatabaseStorage for all operations now that we have a database
export const storage = new DatabaseStorage();
export const webhookStorage = storage; // Use same instance for webhook operations
