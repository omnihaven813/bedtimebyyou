import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const storyOrders = pgTable("story_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  stripeSessionId: text("stripe_session_id").notNull().unique(),
  childName: text("child_name").notNull(),
  age: integer("age").notNull(),
  interests: text("interests").notNull(),
  occasion: text("occasion"),
  tone: text("tone").notNull().default("gentle"),
  hasIllustration: boolean("has_illustration").notNull().default(false),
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
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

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
  hairColor: z.enum(["blonde", "brown", "black", "red", "auburn", "gray", "white"]).optional(),
  eyeColor: z.enum(["brown", "blue", "green", "hazel", "gray", "amber"]).optional(),
  characterImage: z.string().optional(), // Base64 encoded image or URL
});

export const storyFormSchema = z.object({
  childName: z.string().min(1, "Child's name is required"),
  age: z.number().min(3).max(12),
  interests: z.string().min(1, "Please enter at least one interest"),
  occasion: z.string().optional(),
  tone: z.enum(["gentle", "adventurous", "funny", "educational"]),
  storyLength: z.enum(["short", "medium", "long"]).default("medium"), // short=2-4 pages, medium=6-12 pages, long=15-20 pages
  // Character customization
  skinTone: z.enum(["light", "medium-light", "medium", "medium-dark", "dark"]).optional(),
  hairColor: z.enum(["blonde", "brown", "black", "red", "auburn", "gray", "white"]).optional(),
  eyeColor: z.enum(["brown", "blue", "green", "hazel", "gray", "amber"]).optional(),
  characterImage: z.string().optional(),
});

export const freeTrialSchema = z.object({
  childName: z.string().min(1, "Child's name is required"),
  age: z.number().min(3).max(12),
  interests: z.string().min(1, "Please enter at least one interest"),
  // Character customization for free trial
  skinTone: z.enum(["light", "medium-light", "medium", "medium-dark", "dark"]).optional(),
  hairColor: z.enum(["blonde", "brown", "black", "red", "auburn", "gray", "white"]).optional(),
  eyeColor: z.enum(["brown", "blue", "green", "hazel", "gray", "amber"]).optional(),
  characterImage: z.string().optional(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type StoryOrder = typeof storyOrders.$inferSelect;
export type InsertStoryOrder = z.infer<typeof insertStoryOrderSchema>;
export type StoryFormData = z.infer<typeof storyFormSchema>;
export type FreeTrialData = z.infer<typeof freeTrialSchema>;
export type CharacterCustomization = z.infer<typeof characterCustomizationSchema>;
