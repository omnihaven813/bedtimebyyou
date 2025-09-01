// server/llm/model.ts
// Router: select provider by env; each provider implements the same interface.

import { pickProvider } from "./router";

type CallOpts = { temperature?: number };

export async function callLLM(prompt: string, opts?: CallOpts): Promise<string> {
  const provider = pickProvider();
  if (provider === "openai") return callOpenAI(prompt, opts);
  if (provider === "anthropic") return callAnthropic(prompt, opts);
  if (provider === "mistral") return callMistral(prompt, opts);
  // Add more as needed (google, cohere, etc.)
  throw new Error(`Unknown LLM_PROVIDER: ${provider}`);
}

// — Providers —
// NOTE: Replace fetch calls with official SDKs if preferred.

async function callOpenAI(prompt: string, opts?: CallOpts): Promise<string> {
  // Map gpt-5-mini to valid OpenAI model for backward compatibility
  const modelName = process.env.LLM_MODEL || process.env.MODEL_TEXT_PROSE || "gpt-4o";
  const validModel = modelName === "gpt-5-mini" ? "gpt-4o" : modelName;
  
  const resp = await fetch(process.env.LLM_BASE_URL || "https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: validModel,
      temperature: opts?.temperature ?? 0.7,
      messages: [
        { role: "system", content: "You write cozy, cinematic bedtime stories for kids 4–8. No craft jargon." },
        { role: "user", content: prompt }
      ]
    })
  });
  
  const data = await resp.json();
  
  // Better error handling
  if (!resp.ok) {
    console.error(`OpenAI API Error (${resp.status}):`, data);
    throw new Error(`OpenAI API Error: ${data?.error?.message || 'Unknown error'}`);
  }
  
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) {
    console.error('OpenAI Response:', data);
    throw new Error("OpenAI returned no content");
  }
  return text;
}

async function callAnthropic(prompt: string, opts?: CallOpts): Promise<string> {
  const resp = await fetch(process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": process.env.ANTHROPIC_API_KEY || "",
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-3-haiku-20240307",
      max_tokens: 1200,
      temperature: opts?.temperature ?? 0.7,
      messages: [{ role: "user", content: prompt }]
    })
  });
  
  const data = await resp.json();
  
  if (!resp.ok) {
    console.error(`Anthropic API Error (${resp.status}):`, data);
    throw new Error(`Anthropic API Error: ${data?.error?.message || 'Unknown error'}`);
  }
  
  const text = data?.content?.[0]?.text?.trim() || data?.output?.trim();
  if (!text) {
    console.error('Anthropic Response:', data);
    throw new Error("Anthropic returned no content");
  }
  return text;
}

async function callMistral(prompt: string, opts?: CallOpts): Promise<string> {
  const resp = await fetch(process.env.MISTRAL_BASE_URL || "https://api.mistral.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.MISTRAL_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.MISTRAL_MODEL || "mistral-small-latest",
      temperature: opts?.temperature ?? 0.7,
      messages: [{ role: "user", content: prompt }]
    })
  });
  
  const data = await resp.json();
  
  if (!resp.ok) {
    console.error(`Mistral API Error (${resp.status}):`, data);
    throw new Error(`Mistral API Error: ${data?.error?.message || 'Unknown error'}`);
  }
  
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) {
    console.error('Mistral Response:', data);
    throw new Error("Mistral returned no content");
  }
  return text;
}