// server/routes/stripeMock.ts
// DEV/STAGING ONLY — do NOT enable in production without a token gate.
// This simulates Stripe's "checkout.session.completed" so you can test
// the entire fulfillment path without Stripe CLI.
//
// Usage:
//   GET  /api/stripe/mock-complete?orderId=abc&email=test%40ex.com
//
// Behavior:
//   - Upserts order {status:'paid'}
//   - Enqueues story job
//   - Returns JSON {ok:true}

import express from "express";

const router = express.Router();

// Simple token gate to avoid random abuse in prod:
function isAllowed(req: express.Request) {
  // Allow in non-production, OR require header x-mock-token to match env
  const isDev = process.env.NODE_ENV !== "production";
  const t = req.headers["x-mock-token"];
  const required = process.env.MOCK_WEBHOOK_TOKEN || "";
  return isDev || (t && required && t === required);
}

router.get("/api/stripe/mock-complete", async (req, res) => {
  try {
    if (!isAllowed(req)) return res.status(403).json({ error: "Forbidden" });

    const orderId = String(req.query.orderId || "");
    const email = String(req.query.email || "test@example.com");
    if (!orderId) return res.status(400).json({ error: "Missing orderId" });

    // Import storage directly
    const { storage } = await import("../storage");
    
    // Create or update order status to paid
    try {
      let order = await storage.getStoryOrder(orderId);
      if (!order) {
        // Create a test order if it doesn't exist
        order = await storage.createStoryOrder({
          stripeSessionId: orderId,
          childName: "Test Child",
          age: 5,
          interests: "adventure, magic",
          totalAmount: 1999,
          email: email,
          status: 'paid'
        });
      } else {
        await storage.updateStoryOrder(orderId, {
          status: 'paid',
          email: email
        });
      }

      // If order has story details, mark as queued and enqueue
      if (order.childName && order.interests) {
        await storage.updateStoryOrder(orderId, {
          status: 'queued'
        });

        // Try to enqueue the job
        try {
          const { storyQueue } = await import("../queues/storyQueue");
          await storyQueue.add("create", { orderId }, { removeOnComplete: 100 });
          console.log(`Mock webhook: Order ${orderId} enqueued for processing`);
        } catch (queueError) {
          console.warn(`Mock webhook: Queue not available for order ${orderId}:`, queueError);
          // Non-critical, order is still marked as paid
        }
      }

      console.log(`Mock webhook: Order ${orderId} marked as paid for ${email}`);
      return res.json({ ok: true, orderId, status: order.childName ? 'queued' : 'paid' });
    } catch (orderError: any) {
      console.error(`Mock webhook error for order ${orderId}:`, orderError);
      return res.status(500).json({ error: `Order update failed: ${orderError?.message || 'Unknown error'}` });
    }
  } catch (e: any) {
    console.error("Mock webhook error:", e);
    return res.status(500).json({ error: e?.message || "mock failed" });
  }
});

export default router;