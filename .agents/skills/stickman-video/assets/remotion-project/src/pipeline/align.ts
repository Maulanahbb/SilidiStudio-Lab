import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import {
  computeAudioCacheKey,
  getAudioCachePaths,
  readCachedAudioMeta,
  readTtsManifest,
  type ActiveTTSProvider,
  type CachedAudioMeta,
  type StoredAlignmentFile,
} from "../lib/cache";
import { loadNearestEnvFiles } from "../lib/env";
import { estimateSyllableCount, splitWords, stripAudioTags } from "../lib/text-utils";
import { resolveVoiceForProvider } from "../lib/voices";
import { ScenesFileSchema, type WordTimestamp } from "../types/scene";
import { probeAudioDetails } from "./tts";
import { MOCK_WORDS_PER_SEC } from "./tts-adapter";

/**
 * Proportional syllable + character-weighted word timing distributed strictly within
 * an ffprobe-measured audio duration, preserving punctuation pauses and monotonicity.
 */
export function buildWeightedWordTimestamps(cleanText: string, durationSec: number): WordTimestamp[] {
  const words = splitWords(cleanText);
  if (words.length === 0) return [];

  const safeDuration = Math.max(0.4, durationSec);
  const leadIn = Math.min(0.04, safeDuration * 0.03);
  const tailPad = Math.min(0.04, safeDuration * 0.03);
  const usableDuration = Math.max(0.25, safeDuration - leadIn - tailPad);

  const weights = words.map((word) => {
    const alnumLen = Math.max(1, word.replace(/[^a-zA-Z0-9]/g, "").length);
    const syllables = estimateSyllableCount(word);
    const speakWeight = Math.max(1, 0.6 * syllables + 0.4 * alnumLen);

    let pauseWeight = 0.04; // minimal natural inter-word micro-gap
    if (/[.!?…]+$/.test(word)) {
      pauseWeight = 0.35;
    } else if (/[,;:]+$/.test(word)) {
      pauseWeight = 0.16;
    }

    return { word, speakWeight, pauseWeight };
  });

  // Do not add trailing pause after the final word
  weights[weights.length - 1].pauseWeight = 0;

  const totalUnits = weights.reduce((sum, item) => sum + item.speakWeight + item.pauseWeight, 0);
  let cursor = leadIn;
  const result: WordTimestamp[] = [];

  for (let i = 0; i < weights.length; i++) {
    const item = weights[i];
    const speakSpan = usableDuration * (item.speakWeight / totalUnits);
    const pauseSpan = usableDuration * (item.pauseWeight / totalUnits);

    let startSec = Number(cursor.toFixed(3));
    if (i > 0 && startSec < result[i - 1].endSec) {
      startSec = result[i - 1].endSec;
    }

    const rawEnd = Math.min(safeDuration, cursor + speakSpan);
    const endSec = Number(Math.max(startSec + 0.02, Math.min(safeDuration, rawEnd)).toFixed(3));
    cursor += speakSpan + pauseSpan;

    result.push({
      word: item.word,
      startSec,
      endSec,
      startMs: Math.round(startSec * 1000),
      endMs: Math.round(endSec * 1000),
    });
  }

  return result;
}

export async function runAlignPipeline(options: {
  projectRoot: string;
  scenesPath: string;
  sceneId?: string;
  mock?: boolean;
}): Promise<void> {
  loadNearestEnvFiles(options.projectRoot);

  const rawJson = JSON.parse(readFileSync(options.scenesPath, "utf8"));
  const scenesFile = ScenesFileSchema.parse(rawJson);
  const outputDir = join(options.projectRoot, "output");
  const alignOutDir = join(outputDir, "alignment");
  if (!existsSync(alignOutDir)) {
    mkdirSync(alignOutDir, { recursive: true });
  }

  const targetScenes = options.sceneId
    ? scenesFile.scenes.filter((s) => s.id === options.sceneId)
    : scenesFile.scenes;

  if (targetScenes.length === 0) {
    throw new Error(`Scene '${options.sceneId}' tidak ditemukan di ${options.scenesPath}`);
  }

  const manifest = readTtsManifest(outputDir);

  for (const scene of targetScenes) {
    const cleanText = stripAudioTags(scene.text);
    const manifestEntry = manifest?.scenes?.[scene.id];

    let resolvedMeta: CachedAudioMeta | null = null;
    let resolvedKey = "";

    // 1. Prefer the manifest entry written by the latest consistent all-or-nothing TTS run
    if (manifestEntry && (!options.mock || manifestEntry.provider === "mock")) {
      const { metaPath } = getAudioCachePaths(outputDir, scene.id, manifestEntry.cacheKey);
      const hit = readCachedAudioMeta(metaPath);
      if (hit) {
        resolvedMeta = hit;
        resolvedKey = manifestEntry.cacheKey;
      }
    }

    // 2. Fallback to deterministic cache scan using active provider priority
    if (!resolvedMeta) {
      const providerCandidates: ActiveTTSProvider[] = options.mock
        ? ["mock"]
        : manifest?.activeProvider
          ? [manifest.activeProvider, "gemini", "edge-tts", "mock"]
          : ["gemini", "edge-tts", "mock"];

      for (const prov of providerCandidates) {
        const voiceCfg = resolveVoiceForProvider({
          provider: prov,
          language: scenesFile.meta.language,
          speaker: scene.speaker,
          metaNarrator: scenesFile.meta.narrator_voice_id,
          metaCharacters: scenesFile.meta.character_voices,
          metaTtsStyle: scenesFile.meta.tts_style,
          metaTtsRate: scenesFile.meta.tts_rate,
          metaTtsPitch: scenesFile.meta.tts_pitch,
        });
        const key = computeAudioCacheKey({
          provider: prov,
          modelId: voiceCfg.modelId,
          voice: voiceCfg.voiceId,
          style: voiceCfg.style,
          rate: voiceCfg.rate,
          pitch: voiceCfg.pitch,
          text: cleanText,
        });
        const { metaPath } = getAudioCachePaths(outputDir, scene.id, key);
        const hit = readCachedAudioMeta(metaPath);
        if (hit) {
          resolvedMeta = hit;
          resolvedKey = key;
          break;
        }
      }
    }

    const fallbackDuration = Math.max(
      1.2,
      splitWords(cleanText).length / MOCK_WORDS_PER_SEC || scene.duration_hint_sec || 2.5,
    );
    let durationSec = scene.duration_hint_sec ?? fallbackDuration;
    let source: StoredAlignmentFile["source"] = options.mock ? "mock" : "forced-estimate";
    let activeProvider: ActiveTTSProvider | undefined;

    const tempo = scenesFile.meta.audio_tempo ?? 1.0;
    if (resolvedMeta) {
      const { audioPath } = getAudioCachePaths(outputDir, scene.id, resolvedKey);
      const probed = probeAudioDetails(audioPath, resolvedMeta.durationSec);
      durationSec = probed.durationSec / tempo;
      activeProvider = resolvedMeta.provider;
      source =
        resolvedMeta.provider === "mock"
          ? "mock"
          : resolvedMeta.provider === "gemini"
            ? "gemini-proportional"
            : "edge-tts-proportional";
    } else if (tempo !== 1.0) {
      durationSec = durationSec / tempo;
    }

    const words = buildWeightedWordTimestamps(cleanText, durationSec);
    const outPath = join(alignOutDir, `${scene.id}.json`);
    const payload: StoredAlignmentFile = {
      sceneId: scene.id,
      cacheKey: resolvedKey || "none",
      provider: activeProvider,
      source,
      durationSec,
      words,
    };

    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, JSON.stringify(payload, null, 2), "utf8");
    console.log(`[align] ${scene.id}: ${words.length} words (${source}, ${durationSec.toFixed(2)}s)`);
  }
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("align.ts")) {
  const args = process.argv.slice(2);
  const projectRoot = resolve(process.cwd());
  const scenesIdx = args.indexOf("--scenes");
  const sceneIdx = args.indexOf("--scene");
  const scenesPath =
    scenesIdx >= 0 && args[scenesIdx + 1]
      ? resolve(args[scenesIdx + 1])
      : join(projectRoot, "public", "scenes.json");
  const sceneId = sceneIdx >= 0 ? args[sceneIdx + 1] : undefined;
  const mock = args.includes("--mock");

  runAlignPipeline({ projectRoot, scenesPath, sceneId, mock }).catch((err) => {
    console.error("[align] Error:", err);
    process.exit(1);
  });
}
