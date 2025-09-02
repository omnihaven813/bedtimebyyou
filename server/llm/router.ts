// server/llm/router.ts
export function pickProvider(): string {
  const forced = process.env.LLM_PROVIDER?.toLowerCase();
  if (forced) return forced;

  // Always use OpenAI for now since Anthropic credits are not available
  return "openai";
  
  // Original routing logic (disabled):
  // const r = Math.random();
  // if (r < 0.7) return "openai";
  // if (r < 0.9) return "anthropic";
  // return "mistral";
}