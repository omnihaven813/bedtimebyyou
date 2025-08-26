import { type User, type InsertUser, type StoryOrder, type InsertStoryOrder, type VoiceClone, type InsertVoiceClone } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getStoryOrder(id: string): Promise<StoryOrder | undefined>;
  getStoryOrderBySessionId(sessionId: string): Promise<StoryOrder | undefined>;
  createStoryOrder(order: InsertStoryOrder): Promise<StoryOrder>;
  updateStoryOrder(id: string, updates: Partial<StoryOrder>): Promise<StoryOrder>;
  
  // Voice clone methods
  createVoiceClone(voiceClone: InsertVoiceClone): Promise<VoiceClone>;
  getVoiceClone(id: string): Promise<VoiceClone | undefined>;
  getVoiceClonesByEmail(email: string): Promise<VoiceClone[]>;
  updateVoiceClone(id: string, updates: Partial<VoiceClone>): Promise<VoiceClone>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private storyOrders: Map<string, StoryOrder>;
  private voiceClones: Map<string, VoiceClone>;

  constructor() {
    this.users = new Map();
    this.storyOrders = new Map();
    this.voiceClones = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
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
      hasIllustration: insertOrder.hasIllustration || false,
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
      familyMembers: insertOrder.familyMembers || null,
      culturalElements: insertOrder.culturalElements || null,
      storyLength: insertOrder.storyLength || "medium",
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
}

export const storage = new MemStorage();
