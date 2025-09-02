export function toSSML(text: string): string {
  const safe = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  
  const paras = safe
    .split(/\n{2,}/)
    .map(p => `<p>${p}</p>`)
    .join("");
  
  return `<speak>${paras}</speak>`;
}