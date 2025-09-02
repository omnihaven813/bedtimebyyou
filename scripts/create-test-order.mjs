// scripts/create-test-order.mjs
// Usage (TEST MODE, no Stripe CLI needed):
//   PRICE_ID=price_test_123 EMAIL=qa@example.com node scripts/create-test-order.mjs
//
// Optional ENV:
//   STRIPE_SECRET_KEY (uses process.env if set)
//   DOMAIN=https://bedtimebyyou.com
//   EMAIL=test@example.com
//   QTY=1
//   MODE=payment   // or "subscription" if your price is recurring
//   ORDER_ID=custom-123  // otherwise auto-generated
//   CANCEL_PATH=/cancelled
//
// What it does:
// 1) Creates a Stripe TEST Checkout Session (using your test secret if provided)
// 2) Sets success_url to https://bedtimebyyou.com/payment-confirmation?orderId=<ORDER_ID>
// 3) Sets both metadata.orderId and client_reference_id
// 4) Prints the hosted checkout page URL
//
// If you don't have STRIPE_SECRET_KEY set, we'll still print the success URL
// that your app expects so you can test the *post-payment flow* without Stripe.

import crypto from "node:crypto";
import process from "node:process";

function env(key, def) {
  const v = process.env[key];
  return (v === undefined || v === null || v === "") ? def : v;
}

const SECRET = env("STRIPE_SECRET_KEY");
const PRICE_ID = env("PRICE_ID");
const DOMAIN = env("DOMAIN", "https://bedtimebyyou.com").replace(/\/$/, "");
const EMAIL = env("EMAIL", "test@example.com");
const QTY = parseInt(env("QTY", "1"), 10) || 1;
const MODE = env("MODE", "payment"); // "payment" or "subscription"
const ORDER_ID = env("ORDER_ID", `test-${crypto.randomBytes(6).toString("hex")}`);
const CANCEL_PATH = env("CANCEL_PATH", "/cancelled");

const success_url = `${DOMAIN}/payment-confirmation?orderId=${encodeURIComponent(ORDER_ID)}`;
const cancel_url = `${DOMAIN}${CANCEL_PATH}`;

console.log("🧪 Test Order Helper");
console.log({ DOMAIN, PRICE_ID, QTY, MODE, EMAIL, ORDER_ID });

if (!SECRET || !PRICE_ID) {
  console.log("\n⚠️ Missing STRIPE_SECRET_KEY or PRICE_ID.");
  console.log("   That's okay for a *partial* test. You can still test the");
  console.log("   post-payment flow by opening this success URL directly:\n");
  console.log("   ", success_url);
  console.log("\n👉 For a full Stripe test checkout:");
  console.log("   Set STRIPE_SECRET_KEY and PRICE_ID, then re-run this script.");
  process.exit(0);
}

const { default: Stripe } = await import("stripe");
const stripe = new Stripe(SECRET, { apiVersion: "2024-06-20" });

const session = await stripe.checkout.sessions.create({
  mode: MODE,
  customer_email: EMAIL,
  line_items: [{ price: PRICE_ID, quantity: QTY }],
  success_url,
  cancel_url,
  client_reference_id: ORDER_ID,
  metadata: { orderId: ORDER_ID, test: "true" },
});

console.log("\n✅ Session created:");
console.log("  id:  ", session.id);
console.log("  url: ", session.url);
console.log("\n👉 Open the URL above to complete a TEST payment.");
console.log("   Use card: 4242 4242 4242 4242, any future expiry, any CVC.\n");

console.log("🧭 After payment you will be redirected to:");
console.log(`   ${success_url}`);
console.log("   which should then route to:");
console.log(`   ${DOMAIN}/order/${ORDER_ID}/progress → auto → ${DOMAIN}/order/${ORDER_ID}/download\n`);