import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enhanced users table with Supabase auth integration
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  supabaseUserId: text("supabase_user_id").unique(), // Supabase auth ID
  stripeCustomerId: text("stripe_customer_id").unique(),
  isGuest: boolean("is_guest").default(true).notNull(), // Track guest vs authenticated users
  magicLinkSent: boolean("magic_link_sent").default(false).notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
  lastSignInAt: timestamp("last_sign_in_at"),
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
  isFreeSample: boolean("is_free_sample").default(false), // Free sample flag
  promotionApplied: boolean("promotion_applied").default(false), // Promotion code used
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

// Episodic series table for 30-day adventures
export const series = pgTable("series", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  subscriptionId: text("subscription_id").notNull(), // Stripe subscription ID
  themeJson: json("theme_json").$type<any>().notNull(), // Story themes and preferences
  status: text("status").notNull().default("active"), // active, completed, paused
  daysTotal: integer("days_total").notNull().default(30),
  currentDay: integer("current_day").notNull().default(1),
  startedAt: timestamp("started_at").default(sql`now()`).notNull(),
  lastEpisodeAt: timestamp("last_episode_at"),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// Series bible for character consistency across episodes
export const seriesBible = pgTable("series_bible", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  seriesId: varchar("series_id").references(() => series.id).notNull().unique(),
  childProfile: json("child_profile").$type<{
    name: string;
    age: number;
    gender?: string; // "girl", "boy", "non-binary", "prefer-not-to-say"
    pronouns?: { subj: string; obj: string; possAdj: string; poss: string };
    interests: string[];
  }>(),
  characterSheet: json("character_sheet").$type<{
    visual: {
      descriptor: string;
      uploadedImageUrl?: string;
      pixarImageUrl?: string;
      imageSeed?: string;
      referenceImageUrl?: string;
      outfitDescriptor?: string; // Interest-based outfit description
    };
    personality: {
      traits: string[];
      interests: string[];
      tone: string;
    };
    consistency: {
      lastUsedSeed?: string;
      generationSettings?: any;
    };
  }>().notNull(),
  storyWorld: json("story_world").$type<{
    setting: string;
    theme: string;
    supportingCharacters?: string[];
  }>(),
  // New quality tracking fields
  visualDescriptor: text("visual_descriptor"), // Single-line descriptor for prompts
  descriptorJson: json("descriptor_json").$type<{
    hair: { color: string; style: string; confidence: number };
    eyes: { color: string; shape: string; confidence: number };
    skinTone: { paletteName: string; confidence: number };
    outfit: { colors: string[]; items: string[]; confidence: number; descriptor?: string };
    accessories: Array<{ type: string; color: string }>;
    ageGuess: { years: number; confidence: number };
    overallStyle: { keywords: string[]; confidence: number };
    summaryText: string;
    confidenceOverall: number;
  }>(), // Structured NLP descriptor
  outfitDescriptor: text("outfit_descriptor"), // Interest-based outfit description
  avatarEmbedding: text("avatar_embedding"), // Serialized embedding vector for baseline
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

// Individual episodes within a series
export const episodes = pgTable("episodes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  seriesId: varchar("series_id").references(() => series.id).notNull(),
  dayNumber: integer("day_number").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(), // Story text
  pdfUrl: text("pdf_url"), // Generated PDF link
  illustrationUrl: text("illustration_url"), // DALL-E image
  status: text("status").notNull().default("pending"), // pending, completed, failed
  generationAttempts: integer("generation_attempts").default(0).notNull(),
  error: text("error"), // Store generation errors
  // Quality tracking fields
  imageEmbedding: text("image_embedding"), // Serialized embedding vector for similarity
  imageQuality: json("image_quality").$type<{
    similarity: number;
    faceConfidence: number;
    backgroundClutter: number;
    retried: boolean;
    retryCount: number;
    status: string;
    timestamp: string;
  }>(), // Quality metrics and retry info
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// Short-lived access tokens to replace session_id exposure
export const accessTokens = pgTable("access_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  token: text("token").notNull().unique(), // JWT or random token
  orderId: varchar("order_id").references(() => orders.id),
  subscriptionId: text("subscription_id"), // For episodic access
  userId: varchar("user_id").references(() => users.id),
  expiresAt: timestamp("expires_at").notNull(), // 10-minute expiry
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// Generation jobs tracking for admin monitoring
export const generationJobs = pgTable("generation_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(), // 'story', 'episode'
  orderId: varchar("order_id").references(() => orders.id),
  seriesId: varchar("series_id").references(() => series.id),
  episodeId: varchar("episode_id").references(() => episodes.id),
  status: text("status").notNull().default("pending"), // pending, completed, failed
  attempts: integer("attempts").default(0).notNull(),
  durationMs: integer("duration_ms"),
  error: text("error"),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// Image generation tracking for admin monitoring and cost analysis
export const imageGenerations = pgTable("image_generations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  seriesId: varchar("series_id").references(() => series.id),
  orderId: varchar("order_id").references(() => orders.id),
  type: text("type").notNull(), // 'pixar_conversion', 'episode_illustration', 'cover_image'
  childName: text("child_name"),
  characterSeed: text("character_seed"),
  characterDescriptor: text("character_descriptor"),
  originalImageUrl: text("original_image_url"),
  generatedImageUrl: text("generated_image_url").notNull(),
  webpImageUrl: text("webp_image_url"),
  altText: text("alt_text"),
  retryAttempts: integer("retry_attempts").default(0).notNull(),
  qualityScore: integer("quality_score"), // 0-100 confidence score
  durationMs: integer("duration_ms"),
  processing: json("processing").$type<{
    upscaled: boolean;
    webpConverted: boolean;
    altTextGenerated: boolean;
  }>(),
  costs: json("costs").$type<{
    visionAnalysis?: string;
    imageGeneration: string;
    totalUsd: string;
  }>(),
  error: text("error"),
  // Privacy and retention fields
  consentTimestamp: timestamp("consent_timestamp"),
  retainForSeries: boolean("retain_for_series").default(false), // User opts to keep for series continuity
  scheduledDeletionAt: timestamp("scheduled_deletion_at"), // When raw upload will be deleted
  deletedAt: timestamp("deleted_at"), // When image was actually deleted
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// Character descriptors extracted from uploaded photos
export const characterDescriptors = pgTable("character_descriptors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  seriesId: varchar("series_id").references(() => series.id),
  originalImageUrl: text("original_image_url"),
  rawAnalysis: text("raw_analysis"), // Full GPT-4V analysis
  structuredDescriptor: text("structured_descriptor").notNull(), // "Hair: brown; Eyes: blue; etc"
  extractedFeatures: json("extracted_features").$type<{
    hair: { color: string; style: string; texture?: string };
    eyes: { color: string; expression?: string };
    skin: { tone: string };
    outfit: { colors: string[]; style?: string };
    accessories?: string[];
    age?: string;
    personality?: string[];
  }>(),
  deterministicSeed: text("deterministic_seed").notNull(),
  usageCount: integer("usage_count").default(0).notNull(), // Track reuse across episodes
  lastUsedAt: timestamp("last_used_at"),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const storyOrders = pgTable("story_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id), // Supabase user linkage
  email: text("email"), // For backwards compatibility with email-based access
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
  characterAnalysis: text("character_analysis"), // Detailed analysis from photo upload
  characterDescriptor: text("character_descriptor"), // Structured descriptor for consistency
  characterSeed: text("character_seed"), // Deterministic seed for image generation
  referenceImageUrl: text("reference_image_url"), // Reference image for consistency
  // Visual descriptor fields for free samples
  visualDescriptor: text("visual_descriptor"), // Single-line descriptor for consistency
  descriptorJson: json("descriptor_json").$type<{
    hair: { color: string; style: string; confidence: number };
    eyes: { color: string; shape?: string; confidence: number };
    skin: { tone: string; confidence: number };
    outfit: { colors: string[]; items: string[]; confidence: number; descriptor?: string };
    accessories?: Array<{ type: string; color: string }>;
    overallConfidence: number;
  }>(), // Structured descriptor JSON
  avatarUrl: text("avatar_url"), // Pixarized avatar portrait URL
  // Sample image consistency fields
  sampleImageUrl: text("sample_image_url"), // Generated sample illustration
  sampleImageEmbedding: text("sample_image_embedding"), // For similarity comparison
  sampleImageSimilarity: integer("sample_image_similarity"), // Similarity score (0-100)
  skinTone: text("skin_tone"),
  hairColor: text("hair_color"),
  hairStyle: text("hair_style"),
  eyeColor: text("eye_color"),
  // Gender and pronouns
  childGender: text("child_gender"), // "girl", "boy", "non-binary", "prefer-not-to-say"
  childPronouns: json("child_pronouns").$type<{ subj: string; obj: string; possAdj: string; poss: string }>(),
  outfitDescriptor: text("outfit_descriptor"), // Interest-based outfit description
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
  refCode: varchar("ref_code", { length: 50 }), // Referral code used for this order
  // Revision tracking
  revisionsUsed: integer("revisions_used").default(0).notNull(),
  maxRevisions: integer("max_revisions").default(3).notNull(),
  originalStoryContent: text("original_story_content"), // Store original before revisions
  revisionHistory: json("revision_history").$type<Array<{date: string, instruction: string, content: string}>>(),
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
  storyOrders: many(storyOrders),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  user: one(users, { fields: [orders.userId], references: [users.id] }),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one, many }) => ({
  user: one(users, { fields: [subscriptions.userId], references: [users.id] }),
  series: many(series),
}));

export const seriesRelations = relations(series, ({ one, many }) => ({
  user: one(users, { fields: [series.userId], references: [users.id] }),
  episodes: many(episodes),
}));

export const episodesRelations = relations(episodes, ({ one }) => ({
  series: one(series, { fields: [episodes.seriesId], references: [series.id] }),
}));

export const accessTokensRelations = relations(accessTokens, ({ one }) => ({
  user: one(users, { fields: [accessTokens.userId], references: [users.id] }),
  order: one(orders, { fields: [accessTokens.orderId], references: [orders.id] }),
}));

export const generationJobsRelations = relations(generationJobs, ({ one }) => ({
  order: one(orders, { fields: [generationJobs.orderId], references: [orders.id] }),
  series: one(series, { fields: [generationJobs.seriesId], references: [series.id] }),
  episode: one(episodes, { fields: [generationJobs.episodeId], references: [episodes.id] }),
}));

export const storyOrdersRelations = relations(storyOrders, ({ one }) => ({
  user: one(users, { fields: [storyOrders.userId], references: [users.id] }),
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

// New schema exports for episodic features
export type Series = typeof series.$inferSelect;
export type InsertSeries = typeof series.$inferInsert;
export type Episode = typeof episodes.$inferSelect;
export type InsertEpisode = typeof episodes.$inferInsert;
export type AccessToken = typeof accessTokens.$inferSelect;
export type InsertAccessToken = typeof accessTokens.$inferInsert;
export type GenerationJob = typeof generationJobs.$inferSelect;
export type InsertGenerationJob = typeof generationJobs.$inferInsert;

export const insertStoryOrderSchema = createInsertSchema(storyOrders).omit({
  id: true,
  createdAt: true,
  storyContent: true,
  illustrationUrl: true,
  pdfUrl: true,
  status: true,
});

// StoryOrder types
export type StoryOrder = typeof storyOrders.$inferSelect;
export type InsertStoryOrder = z.infer<typeof insertStoryOrderSchema>;

export const characterCustomizationSchema = z.object({
  skinTone: z.enum(["light", "medium-light", "medium", "medium-dark", "dark"]).optional(),
  hairColor: z.enum(["blonde", "brown", "black", "red", "auburn", "gray", "white", "curly brown", "wavy blonde", "straight black"]).optional(),
  hairStyle: z.enum(["short", "medium", "long", "ponytail", "braids", "curly", "straight", "wavy"]).optional(),
  eyeColor: z.enum(["brown", "blue", "green", "hazel", "gray", "amber"]).optional(),
  childGender: z.enum(["girl", "boy", "non-binary", "prefer-not-to-say"]).optional().default("prefer-not-to-say"),
  characterImage: z.string().optional(), // Base64 encoded image or URL
  characterAnalysis: z.string().optional(), // Detailed analysis from photo upload
  characterDescriptor: z.string().optional(), // Structured descriptor for consistency
  characterSeed: z.string().optional(), // Deterministic seed for image generation
  referenceImageUrl: z.string().optional(), // Reference image for consistency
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
  educationalTheme: z.enum(["math", "science", "social-emotional", "language", "kindness", "friendship", "courage", "patience", "gratitude", "nature", "creativity", "none"]).default("none"),
  includeAudio: z.boolean().default(false),
  voiceType: z.string().default("professional"), // Support both legacy and ElevenLabs voice IDs
  
  // Family & Character customization
  gender: z.enum(["girl", "boy", "non-binary", "prefer-not-to-say"]).optional().default("prefer-not-to-say"),
  childGender: z.enum(["girl", "boy", "non-binary", "prefer-not-to-say"]).optional().default("prefer-not-to-say"),
  skinTone: z.enum(["light", "medium-light", "medium", "medium-dark", "dark"]).optional(),
  hairColor: z.enum(["blonde", "brown", "black", "red", "auburn", "gray", "white", "curly brown", "wavy blonde", "straight black"]).optional(),
  hairStyle: z.enum(["short", "medium", "long", "ponytail", "braids", "curly", "straight", "wavy"]).optional(),
  eyeColor: z.enum(["brown", "blue", "green", "hazel", "gray", "amber"]).optional(),
  characterImage: z.string().optional(),
  characterAnalysis: z.string().optional(), // Detailed analysis from photo upload
  familyMembers: z.array(z.string()).optional().default([]), // siblings, pets, relatives
  culturalElements: z.string().optional(), // traditions, holidays, customs
});

export const freeTrialSchema = z.object({
  childName: z.string().min(1, "Child's name is required"),
  age: z.number().min(3).max(12),
  interests: z.string().min(1, "Please enter at least one interest"),
  email: z.string().email("Please enter a valid email address").min(1, "Email is required"),
  // Character customization for free trial
  childGender: z.enum(["girl", "boy", "non-binary", "prefer-not-to-say"]).optional().default("prefer-not-to-say"),
  skinTone: z.enum(["light", "medium-light", "medium", "medium-dark", "dark"]).optional(),
  hairColor: z.enum(["blonde", "brown", "black", "red", "auburn", "gray", "white", "curly brown", "wavy blonde", "straight black"]).optional(),
  hairStyle: z.enum(["short", "medium", "long", "ponytail", "braids", "curly", "straight", "wavy"]).optional(),
  eyeColor: z.enum(["brown", "blue", "green", "hazel", "gray", "amber"]).optional(),
  characterImage: z.string().optional(),
  characterAnalysis: z.string().optional(), // Detailed analysis from photo upload
  visualDescriptor: z.string().optional(), // Visual descriptor for character consistency
  characterSeed: z.string().optional(), // Seed for consistent character generation
  descriptorJson: z.any().optional(), // Structured descriptor JSON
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

// Referrals table for tracking referral codes and rewards
export const referrals = pgTable("referrals", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()`),
  refCode: varchar("ref_code", { length: 50 }).notNull(),
  referrerUserId: text("referrer_user_id").references(() => users.id),
  referredOrderId: text("referred_order_id").references(() => storyOrders.id),
  rewardIssued: boolean("reward_issued").default(false),
  rewardType: varchar("reward_type", { length: 50 }), // "stripe_promo", "free_illustration"
  rewardValue: varchar("reward_value", { length: 100 }), // Promo code ID or description
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Free trial attempts tracking table  
export const freeTrialAttempts = pgTable("free_trial_attempts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull(),
  ipAddress: text("ip_address"), // For additional tracking
  attemptCount: integer("attempt_count").default(1).notNull(),
  trialId: text("trial_id"), // Link to the trial story  
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

export const referralsRelations = relations(referrals, ({ one }) => ({
  referrerUser: one(users, { fields: [referrals.referrerUserId], references: [users.id] }),
  referredOrder: one(storyOrders, { fields: [referrals.referredOrderId], references: [storyOrders.id] }),
}));

export type Referral = typeof referrals.$inferSelect;
export type InsertReferral = typeof referrals.$inferInsert;

// Free trial attempts types
export type InsertFreeTrialAttempt = typeof freeTrialAttempts.$inferInsert;
export type FreeTrialAttempt = typeof freeTrialAttempts.$inferSelect;

// Story Orders types (updated with revision fields) - already defined above
