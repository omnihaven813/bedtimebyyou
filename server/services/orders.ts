import { db } from "../db";
import { storyOrders } from "@shared/schema";
import { eq } from "drizzle-orm";

export interface OrderData {
  orderId: string;
  email?: string;
  total?: number;
  currency?: string;
}

export async function upsertOrderPaid({ orderId, email, total, currency }: OrderData) {
  const existing = await db.select().from(storyOrders).where(eq(storyOrders.id, orderId)).limit(1);
  
  if (existing.length > 0) {
    // Update existing order
    return await db.update(storyOrders)
      .set({ 
        status: 'paid',
        updatedAt: new Date()
      })
      .where(eq(storyOrders.id, orderId))
      .returning();
  } else {
    // For new orders, we need the basic story order fields
    // This would typically be created from a Stripe session with metadata
    return await db.insert(storyOrders)
      .values({
        stripeSessionId: `sess_${orderId}`,
        childName: 'Placeholder', // This should come from session metadata
        age: 5, // This should come from session metadata
        interests: 'adventure', // This should come from session metadata
        tone: 'gentle',
        totalAmount: total || 0,
        currency: currency || 'usd',
        email: email || '',
        status: 'paid',
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();
  }
}