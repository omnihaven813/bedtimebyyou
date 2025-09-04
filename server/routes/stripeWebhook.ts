import express from "express";
import { stripe } from "../lib/stripe";
import { upsertOrderPaid } from "../services/orders";
import { getStoryQueue } from "../queue/config";

const router = express.Router();

router.post("/api/stripe/webhook", async (req, res) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = req.headers["stripe-signature"] as string;
  
  if (!secret) return res.status(500).send("Webhook secret not set");
  
  let event;
  try { 
    event = stripe.webhooks.constructEvent(req.body, sig, secret); 
  } catch (err: any) { 
    return res.status(400).send(`Webhook Error: ${err.message}`); 
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as any;
      const orderId = session.metadata?.orderId || session.client_reference_id;
      if (!orderId) break;
      
      try {
        await upsertOrderPaid({ 
          orderId, 
          email: session.customer_details?.email, 
          total: session.amount_total, 
          currency: session.currency 
        });
        const storyQueue = getStoryQueue();
        if (storyQueue) {
          await storyQueue.add("create", { orderId }, { removeOnComplete: 100 });
          console.log(`Order ${orderId} marked paid and queued for processing`);
        } else {
          console.warn(`Queue not available - order ${orderId} marked paid but not queued`);
        }
      } catch (error) {
        console.error(`Failed to process order ${orderId}:`, error);
      }
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      // TODO: sync subscription state
      console.log("Subscription event:", event.type, event.data.object.id);
      break;
  }
  
  res.json({ received: true });
});

export default router;