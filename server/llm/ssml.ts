// server/llm/ssml.ts
// Turn validated prose into SSML with gentle pauses, one whisper, and set-piece emphasis.

export type SsmlOptions = {
  rate?: string;          // e.g., "medium", "slow"
  pitch?: string;         // e.g., "default", "+0st", "-1st"
  volume?: string;        // e.g., "medium"
  setPieceHint?: string;  // substring to emphasize (from plan.beats.set_piece)
  musicCue?: boolean;     // we only mark a cue; player/mixer can use it
};

export function storyToSsml(story: string, opts: SsmlOptions = {}): string {
  const rate = opts.rate ?? "medium";
  const pitch = opts.pitch ?? "default";
  const volume = opts.volume ?? "medium";
  const setPiece = opts.setPieceHint?.trim();
  let body = story.trim();

  // Split to paragraphs and lightly enhance with pauses
  const paras = body.split(/\n{2,}/g).map(p => p.trim()).filter(Boolean);

  // Insert a single whisper in the middle paragraph if it contains a calm line
  const mid = Math.floor(paras.length / 2);
  if (paras[mid]) {
    paras[mid] = paras[mid]
      .replace(/(^|[\.\!\?]\s+)([^\.!?]{6,80})/, (_m, pre, seg) => {
        return `${pre}<amazon:effect name="whispered">${escapeXml(seg)}</amazon:effect>`;
      });
  }

  // Emphasize set-piece paragraph if we find a hint
  if (setPiece) {
    for (let i = 0; i < paras.length; i++) {
      if (paras[i].toLowerCase().includes(setPiece.toLowerCase())) {
        paras[i] = `<emphasis level="moderate">${escapeXml(paras[i])}</emphasis>`;
        break;
      }
    }
  }

  // Add gentle breaks between paragraphs
  const ssmlParas = paras.map(p =>
    `<p>${escapeXml(p)}</p><break time="600ms"/>`
  ).join("");

  // Optional player-side cue for music bed between para 2..(n-1)
  const musicMark = opts.musicCue ? `<mark name="music_bed_on"/>` : ``;

  return (
    `<speak>` +
      `<prosody rate="${rate}" pitch="${pitch}" volume="${volume}">` +
        `${musicMark}${ssmlParas}` +
      `</prosody>` +
    `</speak>`
  );
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}