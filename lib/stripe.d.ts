import Stripe from "stripe";

export declare const stripe: Stripe;
export declare const PRICE_IDS: {
  SUB_MONTHLY: string;
  SINGLE: string;
  THREE_PACK: string;
  ADDON_IMAGES: string;
  ADDON_VOICE: string;
};
export declare function isTestKey(): boolean;
export default stripe;