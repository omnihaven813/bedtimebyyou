// server/llm/model.ts
export async function callLLM(prompt: string, opts?: { temperature?: number }): Promise<string> {
  // Map gpt-5-mini to valid OpenAI model
  const modelName = process.env.MODEL_TEXT_PROSE || "gpt-4o";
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
    console.error(`LLM API Error (${resp.status}):`, data);
    throw new Error(`LLM API Error: ${data?.error?.message || 'Unknown error'}`);
  }
  
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) {
    console.error('LLM Response:', data);
    throw new Error("LLM returned no content");
  }
  return text;
}