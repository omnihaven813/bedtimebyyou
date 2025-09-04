import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY missing");
}

// Let Stripe use the account's default API version for stability.
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
