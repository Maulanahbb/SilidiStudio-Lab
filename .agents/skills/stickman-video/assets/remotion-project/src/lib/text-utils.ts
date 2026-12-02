const TAG_REGEX = /\[[a-zA-Z0-9_\s-]+\]/g;

/**
 * Strip inline stage/emotion tags (e.g. [curious], [surprised]) so TTS engines
 * read only clean narration text and captions never display raw brackets.
 */
export function stripAudioTags(input: string): string {
  return input.replace(TAG_REGEX, "").replace(/\s+/g, " ").trim();
}

/**
 * Extract all inline emotion tags (lowercase, without brackets) from text.
 */
export function extractAudioTags(input: string): string[] {
  const matches = input.match(TAG_REGEX) ?? [];
  return matches.map((tag) => tag.slice(1, -1).trim().toLowerCase()).filter(Boolean);
}

/**
 * Split clean text into display words (used for proportional alignment & QA word counts).
 */
export function splitWords(cleanText: string): string[] {
  return cleanText
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0);
}

/**
 * Estimate spoken syllable count for Indonesian and English tokens.
 * Handles vowel clusters (diphthongs), uppercase acronyms, and numeric digits.
 */
export function estimateSyllableCount(word: string): number {
  const stripped = word.replace(/[^a-zA-Z0-9]/g, "");
  if (!stripped) return 1;

  // All-uppercase short acronyms (e.g. AI, UI, PDF, FPS) are spelled letter-by-letter
  if (/^[A-Z0-9]{2,5}$/.test(stripped) && !/[AEIOU]/.test(stripped)) {
    return stripped.length;
  }

  const lower = stripped.toLowerCase();
  const vowelGroups = lower.match(/[aiueoy]+/g);
  const digitCount = (lower.match(/\d/g) ?? []).length;

  let syllables = vowelGroups ? vowelGroups.length : 0;
  // Trailing silent 'e' in common English words longer than 3 chars
  if (lower.length > 3 && /[^aiueoy]e$/.test(lower) && !/(le|ye)$/.test(lower) && syllables > 1) {
    syllables -= 1;
  }

  return Math.max(1, syllables + Math.min(3, digitCount));
}

/**
 * Generate safe ASCII filename slug from a video title.
 */
export function slugifyTitle(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "stickman-video";
}

function normalizeAnchorToken(token: string): string {
  return token.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

/**
 * Resolve a spoken anchor word/phrase against word-level alignment timestamps.
 * Returns scene-time seconds (including audio lead offset) or null if no match.
 */
export function resolveAnchorWordSec(params: {
  words: Array<{ word: string; startSec: number; endSec: number }>;
  anchorWord: string;
  occurrence?: number;
  offsetSec?: number;
  audioLeadSec?: number;
}): number | null {
  const { words, anchorWord, occurrence = 1, offsetSec = 0, audioLeadSec = 0.1 } = params;
  if (!words || words.length === 0 || !anchorWord.trim()) return null;

  const anchorTokens = anchorWord
    .split(/[\s-]+/)
    .map(normalizeAnchorToken)
    .filter(Boolean);
  if (anchorTokens.length === 0) return null;

  // Flatten hyphenated display words into comparable normalized tokens linked back to word index
  const flatTokens: Array<{ norm: string; wordIdx: number }> = [];
  for (let wi = 0; wi < words.length; wi++) {
    const parts = words[wi].word.split(/-+/);
    let added = false;
    for (const part of parts) {
      const n = normalizeAnchorToken(part);
      if (n) {
        flatTokens.push({ norm: n, wordIdx: wi });
        added = true;
      }
    }
    if (!added) {
      const n = normalizeAnchorToken(words[wi].word);
      if (n) flatTokens.push({ norm: n, wordIdx: wi });
    }
  }

  let matchCount = 0;
  for (let i = 0; i <= flatTokens.length - anchorTokens.length; i++) {
    let ok = true;
    for (let j = 0; j < anchorTokens.length; j++) {
      const tokenNorm = flatTokens[i + j].norm;
      const targetNorm = anchorTokens[j];
      if (tokenNorm !== targetNorm && !tokenNorm.startsWith(targetNorm)) {
        ok = false;
        break;
      }
    }
    if (ok) {
      matchCount++;
      if (matchCount === occurrence) {
        const wIdx = flatTokens[i].wordIdx;
        return Math.max(0, Number((words[wIdx].startSec + audioLeadSec + offsetSec).toFixed(3)));
      }
    }
  }

  // Fallback: substring match on joined normalized single word
  const joinedTarget = anchorTokens.join("");
  let subCount = 0;
  for (let wi = 0; wi < words.length; wi++) {
    if (normalizeAnchorToken(words[wi].word).includes(joinedTarget)) {
      subCount++;
      if (subCount === occurrence) {
        return Math.max(0, Number((words[wi].startSec + audioLeadSec + offsetSec).toFixed(3)));
      }
    }
  }

  return null;
}
