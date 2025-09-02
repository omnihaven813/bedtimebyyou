import express from "express";
import { db } from "../db";
import { storyOrders } from "@shared/schema";
import { eq } from "drizzle-orm";

const router = express.Router();

// Get order status and details
router.get("/api/order/:id", async (req, res) => {
  try {
    const orderId = req.params.id;
    const order = await db.select().from(storyOrders).where(eq(storyOrders.id, orderId)).limit(1);
    
    if (order.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    const orderData = order[0];
    
    res.json({
      status: orderData.status,
      storyJson: orderData.storyContent ? JSON.parse(orderData.storyContent) : null,
      illustrations: orderData.illustrationUrl ? [orderData.illustrationUrl] : [],
      audioUrl: orderData.audioUrl,
      email: orderData.email,
      error_message: orderData.errorMessage,
      createdAt: orderData.createdAt,
      updatedAt: orderData.updatedAt
    });
  } catch (error) {
    console.error("Error fetching order:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get detailed progress for order
router.get("/api/order/:id/progress", async (req, res) => {
  try {
    const orderId = req.params.id;
    const order = await db.select().from(storyOrders).where(eq(storyOrders.id, orderId)).limit(1);
    
    if (order.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    const orderData = order[0];
    
    const progress = {
      status: orderData.status,
      steps: {
        paid: orderData.status !== 'queued',
        processing: ['processing', 'illustrating', 'narrating', 'ready'].includes(orderData.status),
        illustrating: ['illustrating', 'narrating', 'ready'].includes(orderData.status),
        narrating: ['narrating', 'ready'].includes(orderData.status),
        ready: orderData.status === 'ready'
      },
      hasStory: !!orderData.storyContent,
      hasIllustrations: !!orderData.illustrationUrl,
      hasAudio: !!orderData.audioUrl,
      errorMessage: orderData.status === 'error' ? orderData.errorDetails : null
    };

    res.json(progress);
  } catch (error) {
    console.error("Error fetching order progress:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Retry failed order processing
router.post("/api/order/:id/retry", async (req, res) => {
  try {
    const orderId = req.params.id;
    const order = await db.select().from(storyOrders).where(eq(storyOrders.id, orderId)).limit(1);
    
    if (order.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    const orderData = order[0];
    
    // Only allow retry for error status
    if (orderData.status !== 'error') {
      return res.status(400).json({ error: "Order is not in error state" });
    }

    // Reset status to processing and clear error message
    await db.update(storyOrders)
      .set({ 
        status: 'processing',
        errorMessage: null,
        updatedAt: new Date()
      })
      .where(eq(storyOrders.id, orderId));

    // Re-enqueue the job using BullMQ if available
    try {
      // Dynamically import the queue module to handle potential availability issues
      const { storyQueue } = await import('../queues/storyQueue');
      await storyQueue.add('create', { orderId }, { removeOnComplete: 100 });
      console.log(`Order ${orderId} re-queued for processing`);
    } catch (queueError) {
      console.warn('Queue not available, marking order for manual processing:', queueError);
      // Order is already in 'processing' status for manual retry
    }
    
    res.json({ ok: true, message: "Order retry initiated" });
  } catch (error) {
    console.error("Error retrying order:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;