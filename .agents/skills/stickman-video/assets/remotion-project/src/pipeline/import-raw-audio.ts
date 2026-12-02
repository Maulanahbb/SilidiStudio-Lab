import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  computeAudioCacheKey,
  getAudioCachePaths,
  readTtsManifest,
  writeCachedAudioMeta,
  writeTtsManifest,
  type CachedAudioMeta,
  type StoredAlignmentFile,
  type TtsManifest,
} from "../lib/cache";
import { splitWords, stripAudioTags } from "../lib/text-utils";
import { ScenesFileSchema, type WordTimestamp } from "../types/scene";
import { buildWeightedWordTimestamps } from "./align";
import { probeAudioDetails } from "./tts";

interface SilenceGap {
  start: number;
  end: number;
  duration: number;
  midpoint: number;
}

function detectSilences(audioPath: string, noiseDb: string, minSilenceSec: number): SilenceGap[] {
  const res = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-i",
      audioPath,
      "-af",
      `silencedetect=noise=${noiseDb}:d=${minSilenceSec.toFixed(2)}`,
      "-f",
      "null",
      "-",
    ],
    { encoding: "utf8" },
  );
  const log = res.stderr ?? "";
  const lines = log.split(/\r?\n/);
  const gaps: SilenceGap[] = [];
  let pendingStart: number | null = null;
  for (const line of lines) {
    const sm = line.match(/silence_start:\s*([0-9.]+)/);
    if (sm) {
      pendingStart = Number.parseFloat(sm[1]);
      continue;
    }
    const em = line.match(/silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)/);
    if (em) {
      const end = Number.parseFloat(em[1]);
      const duration = Number.parseFloat(em[2]);
      const start = pendingStart ?? Math.max(0, end - duration);
      gaps.push({
        start,
        end,
        duration,
        midpoint: Number(((start + end) / 2).toFixed(3)),
      });
      pendingStart = null;
    }
  }
  return gaps;
}

function splitClausesForAlignment(cleanText: string): string[] {
  const matches = cleanText.match(/[^.!?,…]+(?:\.{3}|[.!?,…])?/g) ?? [];
  const parts = matches.map((p) => p.trim()).filter(Boolean);
  if (parts.length <= 1) return [cleanText];
  const merged: string[] = [];
  for (const part of parts) {
    const wc = splitWords(part).length;
    if (
      merged.length > 0 &&
      wc <= 2 &&
      !part.endsWith("?") &&
      !part.endsWith("!") &&
      !part.endsWith("...") &&
      !merged[merged.length - 1].endsWith(".") &&
      !merged[merged.length - 1].endsWith("?") &&
      !merged[merged.length - 1].endsWith("!")
    ) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${part}`;
    } else {
      merged.push(part);
    }
  }
  return merged;
}

function detectSpeechSpans(
  wavPath: string,
  durationSec: number,
  noiseDb: string,
): Array<{ start: number; end: number }> {
  const gaps = detectSilences(wavPath, noiseDb, 0.32);
  const spans: Array<{ start: number; end: number }> = [];
  let cursor = 0;
  for (const g of gaps) {
    if (g.start > cursor + 0.08) {
      spans.push({ start: Number(cursor.toFixed(3)), end: Number(g.start.toFixed(3)) });
    }
    cursor = Math.max(cursor, g.end);
  }
  if (cursor < durationSec - 0.08) {
    spans.push({ start: Number(cursor.toFixed(3)), end: Number(durationSec.toFixed(3)) });
  }
  return spans.length > 0 ? spans : [{ start: 0, end: durationSec }];
}

function alignWordsToSpans(cleanText: string, durationSec: number, spans: Array<{ start: number; end: number }>): WordTimestamp[] {
  const clauses = splitClausesForAlignment(cleanText);
  let words: WordTimestamp[] = [];

  if (spans.length === clauses.length && spans.length > 1) {
    for (let i = 0; i < clauses.length; i++) {
      const sp = spans[i];
      const sub = buildWeightedWordTimestamps(clauses[i], Math.max(0.25, sp.end - sp.start));
      for (const w of sub) {
        const startSec = Number((sp.start + w.startSec).toFixed(3));
        const endSec = Number(Math.min(sp.end, sp.start + w.endSec).toFixed(3));
        words.push({
          word: w.word,
          startSec,
          endSec: Math.max(startSec + 0.02, endSec),
          startMs: Math.round(startSec * 1000),
          endMs: Math.round(Math.max(startSec + 0.02, endSec) * 1000),
        });
      }
    }
  } else {
    words = buildWeightedWordTimestamps(cleanText, durationSec);
  }

  for (let i = 1; i < words.length; i++) {
    if (words[i].startSec < words[i - 1].endSec) {
      words[i].startSec = words[i - 1].endSec;
      words[i].startMs = Math.round(words[i].startSec * 1000);
      if (words[i].endSec <= words[i].startSec) {
        words[i].endSec = Number((words[i].startSec + 0.02).toFixed(3));
        words[i].endMs = Math.round(words[i].endSec * 1000);
      }
    }
  }
  return words;
}

export function runImportRawAudio(options: {
  projectRoot: string;
  inputAudioPath: string;
  scenesPath: string;
  voiceId?: string;
  noiseDb?: string;
  minSilenceSec?: number;
  cutsPath?: string;
}): void {
  if (!existsSync(options.inputAudioPath)) {
    throw new Error(`Input audio not found: ${options.inputAudioPath}`);
  }
  const scenesFile = ScenesFileSchema.parse(JSON.parse(readFileSync(options.scenesPath, "utf8")));
  const sceneCount = scenesFile.scenes.length;
  const totalDetails = probeAudioDetails(options.inputAudioPath, 0);
  if (totalDetails.durationSec <= 0) {
    throw new Error(`Could not probe duration for ${options.inputAudioPath}`);
  }

  const noiseDb = options.noiseDb ?? "-35dB";
  let ranges: Array<{ start: number; end: number }> = [];

  if (options.cutsPath && existsSync(options.cutsPath)) {
    const parsedCuts = JSON.parse(readFileSync(options.cutsPath, "utf8")) as Array<{ start: number; end: number }>;
    if (parsedCuts.length !== sceneCount) {
      throw new Error(`cuts JSON has ${parsedCuts.length} entries, expected ${sceneCount}`);
    }
    ranges = parsedCuts;
  } else {
    const neededBoundaries = sceneCount - 1;
    let gaps: SilenceGap[] = [];
    for (const thresh of [options.minSilenceSec ?? 0.85, 0.65, 0.45, 0.30]) {
      const candidate = detectSilences(options.inputAudioPath, noiseDb, thresh).filter(
        (g) => g.start > 0.3 && g.end < totalDetails.durationSec - 0.3,
      );
      if (candidate.length >= neededBoundaries) {
        gaps = candidate;
        break;
      }
      gaps = candidate;
    }

    if (gaps.length < neededBoundaries) {
      throw new Error(
        `Detected only ${gaps.length} inter-scene silences, need ${neededBoundaries}. Provide --cuts <file.json> with explicit ranges.`,
      );
    }

    // Pick the longest N-1 silences, then sort chronologically
    const chosen = [...gaps]
      .sort((a, b) => b.duration - a.duration)
      .slice(0, neededBoundaries)
      .sort((a, b) => a.midpoint - b.midpoint);

    let prev = 0;
    for (const g of chosen) {
      ranges.push({ start: prev, end: g.midpoint });
      prev = g.midpoint;
    }
    ranges.push({ start: prev, end: totalDetails.durationSec });
  }

  const outputDir = join(options.projectRoot, "output");
  const alignDir = join(outputDir, "alignment");
  mkdirSync(alignDir, { recursive: true });

  const voiceId = options.voiceId ?? scenesFile.meta.narrator_voice_id ?? "AIStudio";
  const modelId = "gemini-2.5-pro-preview-tts-aistudio";
  const style = "AI Studio Raw Import";
  const existingManifest = readTtsManifest(outputDir);
  const manifest: TtsManifest = {
    version: 1,
    activeProvider: "gemini",
    scenesPath: options.scenesPath,
    generatedAt: new Date().toISOString(),
    scenes: { ...(existingManifest?.scenes ?? {}) },
  };

  const afFilter = [
    "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB",
    "areverse",
    "silenceremove=start_periods=1:start_duration=0.04:start_threshold=-45dB",
    "areverse",
    "highpass=f=80",
    "equalizer=f=220:width_type=o:width=1.2:g=2.2",
    "equalizer=f=3100:width_type=o:width=1.3:g=2.0",
    "loudnorm=I=-14:TP=-1.0:LRA=11",
  ].join(",");

  for (let i = 0; i < scenesFile.scenes.length; i++) {
    const scene = scenesFile.scenes[i];
    const cleanText = stripAudioTags(scene.text);
    const cacheKey = computeAudioCacheKey({
      provider: "gemini",
      modelId,
      voice: voiceId,
      style,
      rate: "+0%",
      pitch: "+0Hz",
      text: cleanText,
    });
    const { audioFileName, audioPath, metaPath } = getAudioCachePaths(outputDir, scene.id, cacheKey);
    const seg = ranges[i];

    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-ss",
        seg.start.toFixed(3),
        "-to",
        seg.end.toFixed(3),
        "-i",
        options.inputAudioPath,
        "-af",
        afFilter,
        "-ar",
        "44100",
        "-ac",
        "1",
        "-c:a",
        "pcm_s16le",
        audioPath,
      ],
      { stdio: "inherit" },
    );

    const probed = probeAudioDetails(audioPath, seg.end - seg.start);
    const meta: CachedAudioMeta = {
      sceneId: scene.id,
      cacheKey,
      provider: "gemini",
      modelId,
      voiceId,
      style,
      rate: "+0%",
      pitch: "+0Hz",
      format: "wav",
      sampleRate: 44100,
      channels: 1,
      durationSec: Number(probed.durationSec.toFixed(4)),
      charCount: cleanText.length,
      audioFileName,
      createdAt: new Date().toISOString(),
    };
    writeCachedAudioMeta(metaPath, meta);

    manifest.scenes[scene.id] = {
      sceneId: scene.id,
      cacheKey,
      provider: "gemini",
      voiceId,
      modelId,
      style,
      rate: "+0%",
      pitch: "+0Hz",
      durationSec: meta.durationSec,
      audioFileName,
    };

    const spans = detectSpeechSpans(audioPath, meta.durationSec, noiseDb);
    const words = alignWordsToSpans(cleanText, meta.durationSec, spans);
    const alignPayload: StoredAlignmentFile = {
      sceneId: scene.id,
      cacheKey,
      provider: "gemini",
      source: "gemini-proportional",
      durationSec: meta.durationSec,
      words,
    };
    writeFileSync(join(alignDir, `${scene.id}.json`), JSON.stringify(alignPayload, null, 2), "utf8");
    console.log(
      `[import-raw-audio] ${scene.id}: ${seg.start.toFixed(2)}s..${seg.end.toFixed(2)}s -> ${meta.durationSec.toFixed(2)}s (${words.length} words, ${spans.length} spans)`,
    );
  }

  writeTtsManifest(outputDir, manifest);
  console.log(`[import-raw-audio] Updated manifest -> ${join(outputDir, "audio", "tts-manifest.json")}`);
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("import-raw-audio.ts")) {
  const args = process.argv.slice(2);
  const projectRoot = resolve(process.cwd());
  const getArg = (flag: string): string | undefined => {
    const idx = args.indexOf(flag);
    return idx >= 0 ? args[idx + 1] : undefined;
  };
  const inputRaw = getArg("--input");
  if (!inputRaw) {
    console.error("Usage: npx tsx src/pipeline/import-raw-audio.ts --input <audio.wav> [--scenes public/scenes.json] [--voice Charon] [--cuts cuts.json]");
    process.exit(1);
  }
  const scenesPath = resolve(getArg("--scenes") ?? join(projectRoot, "public", "scenes.json"));
  const workspaceRoot = resolve(projectRoot, "..", "..", "..", "..", "..");
  const inputAudioPath = existsSync(resolve(inputRaw))
    ? resolve(inputRaw)
    : resolve(workspaceRoot, inputRaw);
  const cutsRaw = getArg("--cuts");
  const minSilRaw = getArg("--min-silence");
  runImportRawAudio({
    projectRoot,
    inputAudioPath,
    scenesPath,
    voiceId: getArg("--voice"),
    noiseDb: getArg("--noise-db"),
    minSilenceSec: minSilRaw ? Number.parseFloat(minSilRaw) : undefined,
    cutsPath: cutsRaw ? resolve(cutsRaw) : undefined,
  });
}
