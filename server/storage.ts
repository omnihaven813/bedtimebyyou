import { type User, type InsertUser, type StoryOrder, type InsertStoryOrder } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getStoryOrder(id: string): Promise<StoryOrder | undefined>;
  getStoryOrderBySessionId(sessionId: string): Promise<StoryOrder | undefined>;
  createStoryOrder(order: InsertStoryOrder): Promise<StoryOrder>;
  updateStoryOrder(id: string, updates: Partial<StoryOrder>): Promise<StoryOrder>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private storyOrders: Map<string, StoryOrder>;

  constructor() {
    this.users = new Map();
    this.storyOrders = new Map();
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
}

export const storage = new MemStorage();
