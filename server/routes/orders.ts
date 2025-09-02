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

export default router;