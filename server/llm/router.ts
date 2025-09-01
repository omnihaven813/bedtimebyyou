// server/llm/router.ts
export function pickProvider(): string {
  const forced = process.env.LLM_PROVIDER?.toLowerCase();
  if (forced) return forced;

  // Example: 70% OpenAI, 20% Anthropic, 10% Mistral
  const r = Math.random();
  if (r < 0.7) return "openai";
  if (r < 0.9) return "anthropic";
  return "mistral";
}