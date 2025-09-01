// scripts/worker-env-helper.mjs
// Prints required env vars for the background worker and a copy-paste block for Replit Deploy.
// This does NOT auto-write deployment vars. It only reads from the current Workspace env.

const REQUIRED = [
  // Core LLM
  "OPENAI_API_KEY",
  "MODEL_TEXT_PROSE",
  // Queue
  "REDIS_URL",
  "QUEUE_ENABLED",
  // Data
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  // Feature toggles
  "AUTH_ENABLED",
  // Stripe (if worker sends receipts/post-purchase hooks)
  "STRIPE_PRICE_ID_SINGLE",
  "STRIPE_PRICE_ID_THREEPACK",
  "STRIPE_PRICE_ID_MONTHLY",
  "STRIPE_PRICE_ID_ADDON_IMAGES",
  "STRIPE_PRICE_ID_ADDON_VOICE",
];

function getenv(k) { return process.env[k] ?? null; }

const present = {};
const missing = [];

for (const key of REQUIRED) {
  const v = getenv(key);
  if (v && String(v).trim().length) present[key] = v;
  else missing.push(key);
}

console.log("=== Worker Environment — Required Keys ===");
for (const key of REQUIRED) {
  const ok = key in present ? "✅" : "❌";
  console.log(`${ok} ${key}`);
}

console.log("\n=== Copy this into Replit → Deploy → Worker → Environment Variables ===");
// Values come from the Workspace env. If blank, set them first in the left-side Secrets panel.
const block = REQUIRED.map(k => `${k}=${present[k] ?? ""}`).join("\n");
console.log(block);

if (missing.length) {
  console.error("\nWARNING: Missing values in Workspace env:", missing.join(", "));
  console.error("Set them in the left-side Secrets panel, then run:");
  console.error("  npm run print:worker-env");
} else {
  console.log("\nAll required keys found in Workspace env.");
  console.log("Paste the block above into your Worker deployment and Redeploy.");
}