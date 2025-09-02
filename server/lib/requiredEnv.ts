export function assertEnv() {
  const must = [
    "SESSION_SECRET",
    "DATABASE_URL",
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "OPENAI_API_KEY",
    "ELEVENLABS_API_KEY"
  ];
  
  const missing = must.filter(k => !process.env[k]);
  if (missing.length) {
    throw new Error("Missing env vars: " + missing.join(", "));
  }
}