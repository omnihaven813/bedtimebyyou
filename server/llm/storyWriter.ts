// server/llm/storyWriter.ts
// Drop-in quality wrapper: plan → write → lint/repair
// Keeps your existing engine; you just call writeStoryWithQuality() instead of raw write().

export type StoryPlan = {
  // your existing outline fields; only "beats" and "refrain" are used here
  title?: string;
  child?: { name: string; age?: number };
  preferences?: { loves?: string[]; tone?: Record<string, string> };
  beats: {
    cold_open: string;
    promise: string;
    call: string;
    two_obstacles: string[]; // [funny, heart]
    mentor: string;
    set_piece: string;
    soft_landing: string;
  };
  refrain?: string; // e.g., "flash-tap, heart-brave, onward we go"
};

export type WriterOptions = {
  // Inject your existing LLM call (OpenAI, etc). Must return raw text.
  callLLM: (prompt: string, opts?: { temperature?: number }) => Promise<string>;

  // Target word count window
  wordsMin?: number; // default 450
  wordsMax?: number; // default 650

  // Required refrain count (inclusive range). If you don't want a refrain, set both to 0.
  requiredRefrainMin?: number; // default 2
  requiredRefrainMax?: number; // default 3

  // Reading level guardrail (approximate); if above, we'll ask LLM to simplify.
  maxGradeLevel?: number; // default 3

  // Banned craft words that must not appear in final prose
  bannedWords?: string[]; // default ["inciting", "checklist", "The End"]

  // Optional: a cozy closing line template (used if the story ends too abruptly)
  cozyCloser?: string; // default: "And as the room grew quiet, {Name} tucked the memory beside their pillow."

  // Optional: enforce ≥ N dialogue lines
  minDialogueLines?: number; // default 2
};

const DEFAULTS = {
  wordsMin: 450,
  wordsMax: 650,
  requiredRefrainMin: 2,
  requiredRefrainMax: 3,
  maxGradeLevel: 3,
  bannedWords: ["inciting", "checklist", "The End"] as string[],
  cozyCloser: "And as the room grew quiet, {Name} tucked the memory beside their pillow, warm as a pocket-light.",
  minDialogueLines: 2,
};

// ————————————————————————————————————————————————————————————————

export async function writeStoryWithQuality(plan: StoryPlan, options: WriterOptions): Promise<{
  title: string;
  story: string;
  wordCount: number;
  diagnostics: Record<string, any>;
}> {
  const cfg = { ...DEFAULTS, ...options };

  const childName = plan.child?.name || "Your Explorer";
  const refrain = plan.refrain || "";
  const tone = {
    wonder: "high",
    humor: "medium",
    cozy: "high",
    ...(plan.preferences?.tone || {}),
  };

  // 1) Write pass (no craft jargon)
  const draft = await options.callLLM(buildWritePrompt(plan, childName, refrain, tone), { temperature: 0.7 });

  // 2) Lint pass
  let story = normalizeWhitespace(draft);
  const diag: Record<string, any> = {};
  diag.initial = analyze(story, refrain, cfg);

  // 3) Repair loop (small, targeted fixes only)
  let safetyCounter = 0;
  while (needsRepair(diag.initial, cfg) && safetyCounter < 3) {
    story = await repairOnce(story, plan, cfg, options.callLLM);
    diag.afterRepair = analyze(story, refrain, cfg);
    if (!needsRepair(diag.afterRepair, cfg)) break;
    diag.initial = diag.afterRepair;
    safetyCounter++;
  }

  // 4) Final cozy close if needed
  if (!endsCozy(story)) {
    story = appendCozyCloser(story, cfg.cozyCloser.replace("{Name}", childName));
  }

  const wc = countWords(story);

  return {
    title: plan.title || generateTitleFromPlan(plan),
    story,
    wordCount: wc,
    diagnostics: diag.afterRepair || diag.initial,
  };
}

// ————————————————————————————————————————————————————————————————
// Prompt builders

function buildWritePrompt(plan: StoryPlan, name: string, refrain: string, tone: Record<string, string>) {
  const refrainLine = refrain ? `Use this refrain exactly 2–3 times: "${refrain}".` : "Do not use a refrain.";
  return [
    `You are writing a bedtime story for a child named ${name}.`,
    `Audience: ages 4–8. Reading level: ≤ Grade 3.`,
    `Tone: wonder=${tone.wonder}, humor=${tone.humor}, cozy=${tone.cozy}.`,
    `Absolutely DO NOT use craft terms like "inciting incident/problem", "checklist", or "The End".`,
    `Write 6–8 short paragraphs, flowing naturally.`,
    refrainLine,
    `Weave the following plan into natural, child-friendly prose (do not mention beats):`,
    `• Cold open: ${plan.beats.cold_open}`,
    `• Promise of wonder: ${plan.beats.promise}`,
    `• Call to action: ${plan.beats.call}`,
    `• Two obstacles: 1) ${plan.beats.two_obstacles?.[0]}  2) ${plan.beats.two_obstacles?.[1]}`,
    `• Tiny mentor line: ${plan.beats.mentor}`,
    `• Set-piece (the big cinematic moment): ${plan.beats.set_piece}`,
    `• Soft landing for sleep: ${plan.beats.soft_landing}`,
    ``,
    `Include at least two lines of dialogue in quotes.`,
    `Finish with a cozy closing line (do NOT write "The End").`,
  ].join("\n");
}

function buildRepairPrompt(original: string, issues: string[], name: string, refrain?: string) {
  return [
    `You are repairing a bedtime story for ${name}.`,
    `Fix ONLY these issues while preserving the rest:`,
    ...issues.map((x) => `- ${x}`),
    `Rules:`,
    `- Do not add craft terms like "inciting", "checklist", or "The End".`,
    `- Keep reading level ≤ Grade 3.`,
    `- Keep length within ±15% of current word count.`,
    refrain ? `- Ensure the refrain "${refrain}" appears 2–3 times in total.` : `- Do not add any refrain.`,
    ``,
    `Story to repair:\n${original}`,
  ].join("\n");
}

// ————————————————————————————————————————————————————————————————
// Analysis & Repairs

function analyze(text: string, refrain: string, cfg: Required<WriterOptions>) {
  const words = countWords(text);
  const bannedHits = cfg.bannedWords
    .map((w) => ({ word: w, count: occurrences(text, w) }))
    .filter((x) => x.count > 0);
  const dialogueLines = (text.match(/"[^"]+"|\"[^\"]+\"/g) || []).length;
  const refrainCount = refrain ? occurrences(text, refrain) : 0;
  const grade = estimateGradeLevel(text);

  return {
    words,
    bannedHits,
    dialogueLines,
    refrainCount,
    grade,
    withinWordWindow: words >= cfg.wordsMin! && words <= cfg.wordsMax!,
    dialogueOk: dialogueLines >= (cfg.minDialogueLines ?? 2),
    refrainOk: refrain ? (refrainCount >= cfg.requiredRefrainMin! && refrainCount <= cfg.requiredRefrainMax!) : true,
    gradeOk: grade <= (cfg.maxGradeLevel ?? 3),
  };
}

function needsRepair(a: ReturnType<typeof analyze>, cfg: Required<WriterOptions>) {
  return (
    a.bannedHits.length > 0 ||
    !a.withinWordWindow ||
    !a.dialogueOk ||
    !a.refrainOk ||
    !a.gradeOk
  );
}

async function repairOnce(
  story: string,
  plan: StoryPlan,
  cfg: Required<WriterOptions>,
  callLLM: WriterOptions["callLLM"]
) {
  const issues: string[] = [];

  const diag = analyze(story, plan.refrain || "", cfg);
  if (diag.bannedHits.length) issues.push(`Remove banned words: ${diag.bannedHits.map(b => `"${b.word}"`).join(", ")}.`);
  if (!diag.withinWordWindow) issues.push(`Adjust word count to ${cfg.wordsMin}–${cfg.wordsMax} words.`);
  if (!diag.dialogueOk) issues.push(`Ensure at least ${cfg.minDialogueLines} dialogue lines using quotes.`);
  if (!diag.refrainOk && plan.refrain) issues.push(`Make sure the refrain "${plan.refrain}" appears 2–3 times total, spaced across the story.`);
  if (!diag.gradeOk) issues.push(`Simplify wording to reading level Grade ${cfg.maxGradeLevel} or below.`);

  // If no LLM is available for repair, do minimal local fixes
  if (!callLLM) {
    let fixed = story;
    for (const b of diag.bannedHits) fixed = fixed.replace(new RegExp(b.word, "gi"), "");
    if (fixed.trim().endsWith("The End.") || fixed.trim().endsWith("The End")) {
      fixed = fixed.replace(/The End\.?$/i, "").trim();
    }
    return ensureCozyClose(fixed, plan.child?.name || "Your Explorer", cfg.cozyCloser);
  }

  const repaired = await callLLM(
    buildRepairPrompt(story, issues, plan.child?.name || "Your Explorer", plan.refrain),
    { temperature: 0.5 }
  );

  return normalizeWhitespace(repaired);
}

// ————————————————————————————————————————————————————————————————
// Utility helpers

function countWords(s: string) {
  return (s.trim().match(/\b[\w'']+\b/g) || []).length;
}

function occurrences(text: string, needle: string) {
  if (!needle) return 0;
  return (text.match(new RegExp(escapeRegExp(needle), "gi")) || []).length;
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeWhitespace(s: string) {
  return s.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function endsCozy(s: string) {
  return /pillow|quiet|sleep|soft|cozy|night/i.test(s.slice(-160));
}

function appendCozyCloser(s: string, closer: string) {
  if (!s.trim().endsWith("."))
    s = s.trim() + ".";
  return s + "\n\n" + closer;
}

function ensureCozyClose(s: string, name: string, closer: string) {
  if (endsCozy(s)) return s;
  return appendCozyCloser(s, closer.replace("{Name}", name));
}

// Very light Flesch-Kincaid grade estimate. Good enough for gating.
function estimateGradeLevel(text: string) {
  const sentences = Math.max(1, (text.match(/[.!?]+/g) || []).length);
  const words = Math.max(1, (text.match(/\b[\w'']+\b/g) || []).length);
  const syllables = Math.max(1, (text.toLowerCase().match(/[aeiouy]+/g) || []).length);
  const ASL = words / sentences;
  const ASW = syllables / words;
  // FK grade ≈ 0.39*ASL + 11.8*ASW − 15.59
  const grade = 0.39 * ASL + 11.8 * ASW - 15.59;
  return Math.max(0, Math.round(grade * 10) / 10);
}

function generateTitleFromPlan(plan: StoryPlan) {
  if (plan.title) return plan.title;
  const child = plan.child?.name || "Your Explorer";
  return `${child} and the ${pickOne(["Night of the Gentle Dinosaurs", "Secret Museum Glow", "Whispering Lanterns"])}`;
}

function pickOne<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}