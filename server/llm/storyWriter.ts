// server/llm/storyWriter.ts
// Drop-in quality wrapper: plan → write → lint/repair
// Keeps your existing engine; you just call writeStoryWithQuality() instead of raw write().

export type StoryType = 'sample' | 'single' | 'monthly' | 'subscription' | 'preview' | 'paid_oneoff';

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
  storyType?: StoryType; // Determines quality guardrails
  episodeNumber?: number; // For monthly subscription stories
  isFinale?: boolean; // For monthly subscription finale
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

// Quality guardrails by story type
function getQualityConfig(storyType: StoryType = 'single', childAge: number = 6): Required<WriterOptions> {
  const baseConfig = {
    maxGradeLevel: 3,
    bannedWords: ["inciting", "checklist"] as string[],
    cozyCloser: "And as the room grew quiet, {Name} tucked the memory beside their pillow, warm as a pocket-light.",
    minDialogueLines: 2,
  };

  switch (storyType) {
    case 'sample':
    case 'preview':
      return {
        ...baseConfig,
        wordsMin: 180,
        wordsMax: 220,
        requiredRefrainMin: 1,
        requiredRefrainMax: 2,
        bannedWords: [...baseConfig.bannedWords, "The End"],
        minDialogueLines: 1,
      };
    
    case 'monthly':
    case 'subscription':
      // Episodic stories - longer for continuity
      const episodeWords = childAge <= 5 ? { min: 600, max: 800 } : 
                           childAge <= 8 ? { min: 800, max: 1000 } : 
                           { min: 1000, max: 1200 };
      return {
        ...baseConfig,
        wordsMin: episodeWords.min,
        wordsMax: episodeWords.max,
        requiredRefrainMin: 2,
        requiredRefrainMax: 4,
        bannedWords: [...baseConfig.bannedWords, "The End"], // Episodes end with cliffhangers
      };
    
    case 'single':
    case 'paid_oneoff':
    default:
      // Premium single stories - age-appropriate length
      const singleWords = childAge <= 5 ? { min: 400, max: 600 } : 
                          childAge <= 8 ? { min: 600, max: 800 } : 
                          { min: 800, max: 1000 };
      return {
        ...baseConfig,
        wordsMin: singleWords.min,
        wordsMax: singleWords.max,
        requiredRefrainMin: 2,
        requiredRefrainMax: 3,
        bannedWords: [...baseConfig.bannedWords],
      };
  }
}

// ————————————————————————————————————————————————————————————————

export async function writeStoryWithQuality(plan: StoryPlan, options: WriterOptions): Promise<{
  title: string;
  story: string;
  wordCount: number;
  diagnostics: Record<string, any>;
}> {
  const storyType = plan.storyType || 'single';
  const childAge = plan.child?.age || 6;
  const typeConfig = getQualityConfig(storyType, childAge);
  const cfg = { ...typeConfig, ...options };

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

  // 4) Final ending based on story type
  story = applyStoryTypeEnding(story, plan, cfg, childName);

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
  const storyType = plan.storyType || 'single';
  const refrainLine = refrain ? `Use this refrain exactly 2–3 times: "${refrain}".` : "Do not use a refrain.";
  
  // Story type specific instructions
  let typeInstructions = '';
  let endingInstruction = '';
  
  switch (storyType) {
    case 'sample':
    case 'preview':
      typeInstructions = 'This is a FREE SAMPLE teaser story (180-220 words). Create a complete but brief adventure that showcases the magic.';
      endingInstruction = 'End with "The End. To be continued..." to encourage the full story purchase.';
      break;
    case 'monthly':
    case 'subscription':
      if (plan.isFinale) {
        typeInstructions = `This is the FINALE episode ${plan.episodeNumber || 30} of a 30-day adventure series.`;
        endingInstruction = 'End with a satisfying, cozy resolution that wraps up the entire adventure series.';
      } else {
        typeInstructions = `This is episode ${plan.episodeNumber || 1} of a 30-day adventure series.`;
        endingInstruction = 'End with an exciting cliffhanger that makes the reader eager for tomorrow\'s episode.';
      }
      break;
    case 'single':
    case 'paid_oneoff':
    default:
      typeInstructions = 'This is a premium single story with complete character development and life lessons.';
      endingInstruction = 'End with a cozy, complete resolution and "The End."';
      break;
  }
  
  return [
    `You are writing a bedtime story for a child named ${name}.`,
    `Audience: ages 4–8. Reading level: ≤ Grade 3.`,
    `Tone: wonder=${tone.wonder}, humor=${tone.humor}, cozy=${tone.cozy}.`,
    typeInstructions,
    `Absolutely DO NOT use craft terms like "inciting incident/problem", "checklist".`,
    `Write 6–8 short paragraphs, flowing naturally.`,
    refrainLine,
    endingInstruction,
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
  
  const storyType = plan.storyType || 'single';
  if (storyType === 'monthly' || storyType === 'subscription') {
    const episodeNumber = plan.episodeNumber || 1;
    return plan.isFinale 
      ? `${child}'s Grand Finale Adventure`
      : `${child}'s Adventure - Day ${episodeNumber}`;
  }
  
  return `${child} and the ${pickOne(["Night of the Gentle Dinosaurs", "Secret Museum Glow", "Whispering Lanterns"])}`;
}

function pickOne<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function applyStoryTypeEnding(
  story: string,
  plan: StoryPlan,
  cfg: Required<WriterOptions>,
  childName: string
): string {
  const storyType = plan.storyType || 'single';
  
  switch (storyType) {
    case 'sample':
    case 'preview':
      // Samples end with "The End. To be continued..."
      if (!story.includes('To be continued')) {
        story = story.replace(/The End\.?\s*$/, '').trim() + '\n\nThe End. To be continued...';
      }
      break;
    
    case 'monthly':
    case 'subscription':
      if (plan.isFinale) {
        // Finale gets cozy ending
        if (!endsCozy(story)) {
          story = appendCozyCloser(story, cfg.cozyCloser.replace('{Name}', childName));
        }
      } else {
        // Regular episodes should end with cliffhanger (no cozy closer)
        // Remove any "The End" that might have been added
        story = story.replace(/The End\.?\s*$/, '').trim();
      }
      break;
    
    case 'single':
    case 'paid_oneoff':
    default:
      // Premium stories get cozy ending + "The End."
      if (!endsCozy(story)) {
        story = appendCozyCloser(story, cfg.cozyCloser.replace('{Name}', childName));
      }
      if (!story.trim().endsWith('The End.')) {
        story = story.trim() + '\n\nThe End.';
      }
      break;
  }
  
  return story;
}