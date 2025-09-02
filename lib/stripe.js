import Stripe from "stripe";
import { appConfig } from "../server/lib/config";

const key = process.env.STRIPE_SECRET_KEY;
if (!key || !key.startsWith("sk_")) {
  throw new Error("STRIPE_SECRET_KEY missing or not a secret (sk_...)");
}
export const stripe = new Stripe(key, { apiVersion: "2025-08-27.basil" });

// Central price IDs – single source of truth
export const PRICE_IDS = {
  SUB_MONTHLY: appConfig.stripePrices.SUB_MONTHLY,
  SINGLE: appConfig.stripePrices.SINGLE_STORY,
  THREE_PACK: appConfig.stripePrices.THREE_PACK,
  ADDON_IMAGES: appConfig.stripePrices.ADDON_IMAGES,
  ADDON_VOICE: appConfig.stripePrices.ADDON_VOICE,
};

export function isTestKey() { return key.startsWith("sk_test_"); }

export default stripe;