// server/stripeWebhook.ts
import express from "express";
import Stripe from "stripe";

export const stripeWebhook = express.Router();

// Use your API version (adjust if your project uses a different one)
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: "2025-08-27.basil",
});

// IMPORTANT: raw body for signature verification
stripeWebhook.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json" }),
  (req, res) => {
    try {
      const sig = req.headers["stripe-signature"] as string;
      const secret = process.env.STRIPE_WEBHOOK_SECRET;
      if (!secret) {
        console.warn("STRIPE_WEBHOOK_SECRET not set");
        return res.sendStatus(200); // don't fail silently in prod, but don't crash either
      }
      const event = stripe.webhooks.constructEvent(req.body, sig, secret);

      // Minimal handlers (extend as needed)
      switch (event.type) {
        case "checkout.session.completed":
          // TODO: fulfill order
          break;
        case "payment_intent.succeeded":
        case "customer.subscription.updated":
        case "customer.subscription.deleted":
          // TODO: handle
          break;
      }
      return res.sendStatus(200);
    } catch (err) {
      console.error("Stripe webhook error:", err);
      return res.status(400).send("Webhook Error");
    }
  }
);