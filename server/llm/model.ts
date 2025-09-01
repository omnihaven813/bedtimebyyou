// server/llm/model.ts
export async function callLLM(prompt: string, opts?: { temperature?: number }): Promise<string> {
  const resp = await fetch(process.env.LLM_BASE_URL || "https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.MODEL_TEXT_PROSE || "gpt-4o",
      temperature: opts?.temperature ?? 0.7,
      messages: [
        { role: "system", content: "You write cozy, cinematic bedtime stories for kids 4–8. No craft jargon." },
        { role: "user", content: prompt }
      ]
    })
  });
  const data = await resp.json();
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("LLM returned no content");
  return text;
}