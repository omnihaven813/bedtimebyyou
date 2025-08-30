import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key || !key.startsWith("sk_")) {
  throw new Error("STRIPE_SECRET_KEY missing or not a secret (sk_...)");
}
export const stripe = new Stripe(key, { apiVersion: "2024-06-20" });

// Central price IDs – single source of truth
export const PRICE_IDS = {
  SUB_MONTHLY: process.env.STRIPE_PRICE_ID_MONTHLY || "price_1S0mMvPrRLuLK9cYBj4uGh6z", // $19.99/mo (test)
  SINGLE:      "price_1S0lwMPrRLuLK9cYGeOEyANZ", // $7 one-time (test)
  THREE_PACK:  "price_1S0mPOPrRLuLK9cYPeToSC4k", // $12 one-time (test)
  ADDON_IMAGES:"price_1S0mQnPrRLuLK9cYODCmSwjH", // $1.99 one-time (test)
  ADDON_VOICE: "price_1S0mRtPrRLuLK9cYNm3xIRQy", // $4.99 one-time (test)
};

export function isTestKey() { return key.startsWith("sk_test_"); }

export default stripe;