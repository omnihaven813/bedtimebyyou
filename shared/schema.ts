import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp } from "drizzle-orm/pg-core";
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

export const storyFormSchema = z.object({
  childName: z.string().min(1, "Child's name is required"),
  age: z.number().min(3).max(12),
  interests: z.string().min(1, "Please enter at least one interest"),
  occasion: z.string().optional(),
  tone: z.enum(["gentle", "adventurous", "funny", "educational"]),
});

export const freeTrialSchema = z.object({
  childName: z.string().min(1, "Child's name is required"),
  age: z.number().min(3).max(12),
  interests: z.string().min(1, "Please enter at least one interest"),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type StoryOrder = typeof storyOrders.$inferSelect;
export type InsertStoryOrder = z.infer<typeof insertStoryOrderSchema>;
export type StoryFormData = z.infer<typeof storyFormSchema>;
export type FreeTrialData = z.infer<typeof freeTrialSchema>;
