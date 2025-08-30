import Stripe from "stripe";

// Centralized Stripe client instance
// All Stripe operations should use this single instance
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { 
  apiVersion: "2025-07-30.basil" 
});

export default stripe;