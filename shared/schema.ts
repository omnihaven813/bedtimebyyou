import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Updated users table for webhook-based authentication
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  stripeCustomerId: text("stripe_customer_id").unique(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// New orders table for webhook-verified purchases  
export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  stripeSessionId: text("stripe_session_id").notNull().unique(),
  stripeCustomerId: text("stripe_customer_id").notNull(),
  priceIds: json("price_ids").$type<string[]>().notNull(), // Array of Stripe price IDs
  status: text("status").notNull().default("pending"), // pending, paid, failed
  payload: json("payload").$type<any>(), // Store full Stripe session data
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// New subscriptions table for recurring payments
export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  stripeSubscriptionId: text("stripe_subscription_id").notNull().unique(),
  status: text("status").notNull(), // active, paused, canceled
  currentPeriodEnd: timestamp("current_period_end").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// Webhook events log for admin monitoring
export const webhookEvents = pgTable("webhook_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  stripeEventId: text("stripe_event_id").notNull().unique(),
  eventType: text("event_type").notNull(),
  processed: boolean("processed").default(false).notNull(),
  error: text("error"), // Store any processing errors
  payload: json("payload").$type<any>().notNull(), // Full webhook payload
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const storyOrders = pgTable("story_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  stripeSessionId: text("stripe_session_id").notNull().unique(),
  childName: text("child_name").notNull(),
  age: integer("age").notNull(),
  interests: text("interests").notNull(),
  occasion: text("occasion"),
  tone: text("tone").notNull().default("gentle"),
  hasExtraImages: boolean("has_extra_images").notNull().default(false),
  hasVoiceCloning: boolean("has_voice_cloning").notNull().default(false),
  storyCount: integer("story_count").notNull().default(1),
  totalAmount: integer("total_amount").notNull(), // in cents
  storyContent: text("story_content"),
  illustrationUrl: text("illustration_url"),
  pdfUrl: text("pdf_url"),
  status: text("status").notNull().default("pending"), // pending, processing, completed, failed
  // Character customization
  characterImage: text("character_image"), // uploaded image URL
  skinTone: text("skin_tone"),
  hairColor: text("hair_color"),
  eyeColor: text("eye_color"),
  // Story length and multi-page content
  storyLength: text("story_length").default("medium"), // short, medium, long
  illustrationPages: json("illustration_pages").$type<string[]>(), // Array of illustration URLs
  characterDescription: text("character_description"), // Generated consistent character description
  
  // Advanced features
  storyType: text("story_type").default("single"), // single, series, educational, interactive, monthly
  seriesId: text("series_id"), // For story series/collections
  seriesDay: integer("series_day"), // Day number in monthly adventure (1-30)
  previousNightStory: text("previous_night_story"), // Previous story for continuation
  audioUrl: text("audio_url"), // AI-generated narration
  voiceType: text("voice_type"), // parent, professional, character
  voiceCloneId: text("voice_clone_id"), // Reference to custom voice clone
  isInteractive: boolean("is_interactive").default(false),
  educationalTheme: text("educational_theme"), // math, science, social-emotional, language
  familyMembers: json("family_members").$type<string[]>(), // siblings, pets, relatives
  culturalElements: text("cultural_elements"), // traditions, holidays, customs
  canRewrite: boolean("can_rewrite").default(true), // Allow story rewriting
  rewriteInstructions: text("rewrite_instructions"), // Specific rewrite requests
  timesShared: integer("times_shared").default(0), // Track story sharing
  lastSharedAt: timestamp("last_shared_at"), // Last sharing timestamp
  subscriptionId: text("subscription_id"), // Stripe subscription ID for monthly plans
  isUnlimitedSubscriber: boolean("is_unlimited_subscriber").default(false), // Track unlimited subscribers
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const voiceClones = pgTable("voice_clones", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  voiceName: text("voice_name").notNull(),
  voiceDescription: text("voice_description"),
  parentName: text("parent_name").notNull(),
  email: text("email").notNull(),
  audioFileUrl: text("audio_file_url").notNull(),
  voiceModelId: text("voice_model_id"), // External AI service voice ID
  status: text("status").notNull().default("processing"), // processing, ready, failed
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// Schema relations for Drizzle
import { relations } from "drizzle-orm";

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
  subscriptions: many(subscriptions),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  user: one(users, { fields: [orders.userId], references: [users.id] }),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(users, { fields: [subscriptions.userId], references: [users.id] }),
}));

// Updated insert schemas for webhook-based auth
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
});

export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({
  id: true,
  createdAt: true,
});

export const insertWebhookEventSchema = createInsertSchema(webhookEvents).omit({
  id: true,
  createdAt: true,
});

// Export types for TypeScript
export type User = typeof users.$inferSelect;
export type InsertUser = typeof insertUserSchema._type;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof insertOrderSchema._type;
export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = typeof insertSubscriptionSchema._type;
export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type InsertWebhookEvent = typeof insertWebhookEventSchema._type;

export const insertStoryOrderSchema = createInsertSchema(storyOrders).omit({
  id: true,
  createdAt: true,
  storyContent: true,
  illustrationUrl: true,
  pdfUrl: true,
  status: true,
});

export const characterCustomizationSchema = z.object({
  skinTone: z.enum(["light", "medium-light", "medium", "medium-dark", "dark"]).optional(),
  hairColor: z.enum(["blonde", "brown", "black", "red", "auburn", "gray", "white", "curly brown", "wavy blonde", "straight black"]).optional(),
  eyeColor: z.enum(["brown", "blue", "green", "hazel", "gray", "amber"]).optional(),
  characterImage: z.string().optional(), // Base64 encoded image or URL
});

export const storyFormSchema = z.object({
  childName: z.string().min(1, "Child's name is required"),
  age: z.number().min(3).max(12),
  interests: z.string().min(1, "Please enter at least one interest"),
  occasion: z.string().optional(),
  tone: z.enum(["gentle", "adventurous", "funny", "educational"]),
  storyLength: z.enum(["short", "medium", "long"]).default("medium"),
  
  // Advanced story options
  storyType: z.enum(["single", "series", "educational", "interactive"]).default("single"),
  educationalTheme: z.enum(["math", "science", "social-emotional", "language", "kindness", "friendship", "courage", "patience", "gratitude", "none"]).default("none"),
  includeAudio: z.boolean().default(false),
  voiceType: z.enum(["parent", "professional", "character"]).default("professional"),
  
  // Family & Character customization
  skinTone: z.enum(["light", "medium-light", "medium", "medium-dark", "dark"]).optional(),
  hairColor: z.enum(["blonde", "brown", "black", "red", "auburn", "gray", "white", "curly brown", "wavy blonde", "straight black"]).optional(),
  eyeColor: z.enum(["brown", "blue", "green", "hazel", "gray", "amber"]).optional(),
  characterImage: z.string().optional(),
  familyMembers: z.array(z.string()).default([]), // siblings, pets, relatives
  culturalElements: z.string().optional(), // traditions, holidays, customs
});

export const freeTrialSchema = z.object({
  childName: z.string().min(1, "Child's name is required"),
  age: z.number().min(3).max(12),
  interests: z.string().min(1, "Please enter at least one interest"),
  email: z.string().email("Please enter a valid email address").min(1, "Email is required"),
  // Character customization for free trial
  skinTone: z.enum(["light", "medium-light", "medium", "medium-dark", "dark"]).optional(),
  hairColor: z.enum(["blonde", "brown", "black", "red", "auburn", "gray", "white", "curly brown", "wavy blonde", "straight black"]).optional(),
  eyeColor: z.enum(["brown", "blue", "green", "hazel", "gray", "amber"]).optional(),
  characterImage: z.string().optional(),
});

export const voiceCloneSchema = z.object({
  voiceName: z.string().min(1, "Voice name is required"),
  voiceDescription: z.string().optional(),
  parentName: z.string().min(1, "Parent name is required"),
  email: z.string().email("Valid email required"),
});

export const insertVoiceCloneSchema = createInsertSchema(voiceClones).omit({
  id: true,
  createdAt: true,
  status: true,
  voiceModelId: true,
});

// Achievement badges system
export const badges = pgTable("badges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: varchar("description").notNull(),
  icon: varchar("icon").notNull(), // emoji or icon identifier
  category: varchar("category").notNull(), // "reading", "creativity", "milestone", "special"
  requirement: integer("requirement").notNull(), // number needed to unlock
  requirementType: varchar("requirement_type").notNull(), // "stories_read", "days_streak", "characters_created", etc.
  rarity: varchar("rarity").notNull().default("common"), // "common", "rare", "epic", "legendary"
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// User achievements tracking
export const userAchievements = pgTable("user_achievements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  badgeId: varchar("badge_id").references(() => badges.id).notNull(),
  unlockedAt: timestamp("unlocked_at").defaultNow(),
  progress: integer("progress").default(0), // current progress toward badge
  isCompleted: boolean("is_completed").default(false),
});

// User reading stats for badge calculations
export const userStats = pgTable("user_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull().unique(),
  storiesRead: integer("stories_read").default(0),
  totalReadingTime: integer("total_reading_time").default(0), // minutes
  readingStreak: integer("reading_streak").default(0), // consecutive days
  lastReadDate: timestamp("last_read_date"),
  charactersCreated: integer("characters_created").default(0),
  voiceClonesCreated: integer("voice_clones_created").default(0),
  favoriteGenre: varchar("favorite_genre"),
  joinedAt: timestamp("joined_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type StoryOrder = typeof storyOrders.$inferSelect;
export type InsertStoryOrder = z.infer<typeof insertStoryOrderSchema>;
export type StoryFormData = z.infer<typeof storyFormSchema>;
export type FreeTrialData = z.infer<typeof freeTrialSchema>;
export type CharacterCustomization = z.infer<typeof characterCustomizationSchema>;
export type VoiceClone = typeof voiceClones.$inferSelect;
export type InsertVoiceClone = z.infer<typeof insertVoiceCloneSchema>;
export type VoiceCloneData = z.infer<typeof voiceCloneSchema>;

// Achievement system types
export type Badge = typeof badges.$inferSelect;
export type InsertBadge = typeof badges.$inferInsert;
export type UserAchievement = typeof userAchievements.$inferSelect;
export type InsertUserAchievement = typeof userAchievements.$inferInsert;
export type UserStats = typeof userStats.$inferSelect;
export type InsertUserStats = typeof userStats.$inferInsert;
