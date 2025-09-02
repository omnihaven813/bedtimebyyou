import express from "express";
import { stripe } from "../lib/stripe";

const router = express.Router();

router.post("/api/stripe/webhook", (req, res) => {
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
    case "checkout.session.completed":
      // TODO: mark order paid, enqueue story+narration job(s)
      console.log("Checkout session completed:", event.data.object.id);
      break;
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      // TODO: sync subscription state
      console.log("Subscription event:", event.type, event.data.object.id);
      break;
  }
  
  res.json({ received: true });
});

export default router;