export function assertEnv() {
  const must = [
    "SESSION_SECRET",
    "DATABASE_URL",
    "STRIPE_SECRET_KEY",
    "OPENAI_API_KEY",
  ];
  const optional = [
    "STRIPE_WEBHOOK_SECRET",
    "ELEVENLABS_API_KEY",
  ];

  const missing = must.filter(k => !process.env[k]);
  if (missing.length) {
    throw new Error("Missing required env vars: " + missing.join(", "));
  }

  const missingOptional = optional.filter(k => !process.env[k]);
  if (missingOptional.length) {
    console.warn("⚠️ Optional env vars missing:", missingOptional.join(", "));
  }
}
