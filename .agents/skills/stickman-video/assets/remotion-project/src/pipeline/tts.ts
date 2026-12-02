import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import {
  computeAudioCacheKey,
  getAudioCachePaths,
  readCachedAudioMeta,
  readTtsManifest,
  writeCachedAudioMeta,
  writeTtsManifest,
  type ActiveTTSProvider,
  type CachedAudioMeta,
  type TtsManifest,
  type TtsManifestEntry,
} from "../lib/cache";
import { loadNearestEnvFiles } from "../lib/env";
import { stripAudioTags } from "../lib/text-utils";
import { resolveVoiceForProvider } from "../lib/voices";
import { ScenesFileSchema, type ScenesFile } from "../types/scene";
import {
  EdgeTTSProvider,
  GeminiTTSProvider,
  MockTTSProvider,
  PermanentProviderError,
  PIPELINE_CHANNELS,
  PIPELINE_SAMPLE_RATE,
  type TTSProvider,
} from "./tts-adapter";

export interface AudioProbeInfo {
  durationSec: number;
  sampleRate: number;
  channels: number;
}

export function probeAudioDetails(filePath: string, fallbackSec: number): AudioProbeInfo {
  try {
    const raw = execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-select_streams",
        "a:0",
        "-show_entries",
        "stream=sample_rate,channels",
        "-show_entries",
        "format=duration",
        "-of",
        "json",
        filePath,
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    );
    const parsed = JSON.parse(raw) as {
      streams?: Array<{ sample_rate?: string; channels?: number }>;
      format?: { duration?: string };
    };
    const stream = parsed.streams?.[0];
    const dur = Number.parseFloat(parsed.format?.duration ?? "");
    const sr = Number.parseInt(stream?.sample_rate ?? "", 10);
    const ch = stream?.channels ?? 0;
    return {
      durationSec: Number.isFinite(dur) && dur > 0 ? dur : fallbackSec,
      sampleRate: Number.isFinite(sr) && sr > 0 ? sr : PIPELINE_SAMPLE_RATE,
      channels: ch > 0 ? ch : PIPELINE_CHANNELS,
    };
  } catch {
    return {
      durationSec: fallbackSec,
      sampleRate: PIPELINE_SAMPLE_RATE,
      channels: PIPELINE_CHANNELS,
    };
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function getInterSceneDelayMs(): number {
  const raw = process.env.GEMINI_INTER_SCENE_DELAY_SEC?.trim();
  const sec = raw ? Number.parseFloat(raw) : 2.0;
  if (!Number.isFinite(sec) || sec < 0) return 2000;
  return Math.round(sec * 1000);
}

interface ProviderPassResult {
  provider: ActiveTTSProvider;
  entries: Record<string, TtsManifestEntry>;
  cacheHits: number;
  charsGenerated: number;
}

async function executeProviderPass(params: {
  provider: TTSProvider;
  scenesFile: ScenesFile;
  scenesToRun: ScenesFile["scenes"];
  outputDir: string;
  voiceOverride?: string;
  styleOverride?: string;
  rateOverride?: string;
  pitchOverride?: string;
  interSceneDelayMs: number;
}): Promise<ProviderPassResult> {
  const { provider, scenesFile, scenesToRun, outputDir } = params;
  const entries: Record<string, TtsManifestEntry> = {};
  let cacheHits = 0;
  let charsGenerated = 0;
  let apiCallsMade = 0;

  for (const scene of scenesToRun) {
    const cleanText = stripAudioTags(scene.text);
    const voiceCfg = resolveVoiceForProvider({
      provider: provider.name,
      language: scenesFile.meta.language,
      speaker: scene.speaker,
      metaNarrator: scenesFile.meta.narrator_voice_id,
      metaCharacters: scenesFile.meta.character_voices,
      sceneTtsStyle: scene.tts_style,
      metaTtsStyle: scenesFile.meta.tts_style,
      metaTtsRate: scenesFile.meta.tts_rate,
      metaTtsPitch: scenesFile.meta.tts_pitch,
      voiceOverride: params.voiceOverride,
      styleOverride: params.styleOverride,
      rateOverride: params.rateOverride,
      pitchOverride: params.pitchOverride,
    });

    const cacheKey = computeAudioCacheKey({
      provider: provider.name,
      modelId: voiceCfg.modelId,
      voice: voiceCfg.voiceId,
      style: voiceCfg.style,
      rate: voiceCfg.rate,
      pitch: voiceCfg.pitch,
      text: cleanText,
    });

    const { audioFileName, audioPath, metaPath } = getAudioCachePaths(outputDir, scene.id, cacheKey);
    const cached = readCachedAudioMeta(metaPath);
    if (cached) {
      const probed = probeAudioDetails(audioPath, cached.durationSec);
      const durationSec = probed.durationSec;
      console.log(`[tts] CACHE HIT ${scene.id} (${cached.provider}, voice=${cached.voiceId}, ${durationSec.toFixed(2)}s)`);
      entries[scene.id] = {
        sceneId: scene.id,
        cacheKey,
        provider: cached.provider,
        voiceId: cached.voiceId,
        modelId: cached.modelId,
        style: cached.style,
        rate: cached.rate,
        pitch: cached.pitch,
        durationSec,
        audioFileName: cached.audioFileName,
      };
      cacheHits++;
      continue;
    }

    // Safe inter-scene delay between live Gemini API calls (skipped on cache hits)
    if (provider.name === "gemini" && apiCallsMade > 0 && params.interSceneDelayMs > 0) {
      console.log(`[tts] Menunggu jeda aman ${(params.interSceneDelayMs / 1000).toFixed(1)}s sebelum ${scene.id}...`);
      await sleep(params.interSceneDelayMs);
    }

    console.log(
      `[tts] Generating ${scene.id} via ${provider.name} (voice=${voiceCfg.voiceId}${voiceCfg.rate ? `, rate=${voiceCfg.rate}` : ""})...`,
    );

    const res = await provider.generate(cleanText, voiceCfg.voiceId, {
      language: scenesFile.meta.language,
      modelId: voiceCfg.modelId,
      style: voiceCfg.style,
      rate: voiceCfg.rate,
      pitch: voiceCfg.pitch,
      durationHintSec: scene.duration_hint_sec,
      outputWavPath: audioPath,
    });

    if (provider.name === "mock" && res.audio) {
      writeFileSync(audioPath, res.audio);
    }
    apiCallsMade++;

    const probed = probeAudioDetails(audioPath, res.durationSec ?? scene.duration_hint_sec ?? 3.0);
    const meta: CachedAudioMeta = {
      sceneId: scene.id,
      cacheKey,
      provider: provider.name,
      modelId: res.modelId,
      voiceId: voiceCfg.voiceId,
      style: voiceCfg.style,
      rate: voiceCfg.rate,
      pitch: voiceCfg.pitch,
      format: "wav",
      sampleRate: probed.sampleRate,
      channels: probed.channels,
      durationSec: probed.durationSec,
      charCount: cleanText.length,
      audioFileName,
      createdAt: new Date().toISOString(),
    };
    writeCachedAudioMeta(metaPath, meta);

    entries[scene.id] = {
      sceneId: scene.id,
      cacheKey,
      provider: provider.name,
      voiceId: voiceCfg.voiceId,
      modelId: res.modelId,
      style: voiceCfg.style,
      rate: voiceCfg.rate,
      pitch: voiceCfg.pitch,
      durationSec: probed.durationSec,
      audioFileName,
    };
    charsGenerated += cleanText.length;
    console.log(
      `[tts] OK ${scene.id} -> ${audioFileName} (${probed.durationSec.toFixed(2)}s, ${probed.sampleRate}Hz, ${probed.channels}ch, ${cleanText.length} chars)`,
    );
  }

  return {
    provider: provider.name,
    entries,
    cacheHits,
    charsGenerated,
  };
}

export async function runTtsPipeline(options: {
  projectRoot: string;
  scenesPath: string;
  sceneId?: string;
  mock?: boolean;
  providerOverride?: "auto" | "gemini" | "edge-tts";
  voiceOverride?: string;
  styleOverride?: string;
  rateOverride?: string;
  pitchOverride?: string;
}): Promise<TtsManifest> {
  loadNearestEnvFiles(options.projectRoot);

  const rawJson = JSON.parse(readFileSync(options.scenesPath, "utf8"));
  const scenesFile = ScenesFileSchema.parse(rawJson);
  const outputDir = join(options.projectRoot, "output");

  const requestedScenes = options.sceneId
    ? scenesFile.scenes.filter((s) => s.id === options.sceneId)
    : scenesFile.scenes;

  if (requestedScenes.length === 0) {
    throw new Error(`Scene '${options.sceneId}' tidak ditemukan di ${options.scenesPath}`);
  }

  const existingManifest = readTtsManifest(outputDir);
  const modeRaw = (options.providerOverride || process.env.TTS_PROVIDER || "auto").toLowerCase();
  const mode: "auto" | "gemini" | "edge-tts" =
    modeRaw === "edge-tts" || modeRaw === "edge"
      ? "edge-tts"
      : modeRaw === "gemini"
        ? "gemini"
        : "auto";

  let result: ProviderPassResult;

  if (options.mock) {
    // If single scene requested but prior manifest used a different provider, run all scenes for consistency.
    const scenesToRun =
      options.sceneId && existingManifest && existingManifest.activeProvider !== "mock"
        ? scenesFile.scenes
        : requestedScenes;
    result = await executeProviderPass({
      provider: new MockTTSProvider(),
      scenesFile,
      scenesToRun,
      outputDir,
      interSceneDelayMs: 0,
    });
  } else if (mode === "edge-tts") {
    const scenesToRun =
      options.sceneId && existingManifest && existingManifest.activeProvider !== "edge-tts"
        ? scenesFile.scenes
        : requestedScenes;
    result = await executeProviderPass({
      provider: new EdgeTTSProvider(),
      scenesFile,
      scenesToRun,
      outputDir,
      voiceOverride: options.voiceOverride,
      rateOverride: options.rateOverride,
      pitchOverride: options.pitchOverride,
      interSceneDelayMs: 0,
    });
  } else {
    // Primary: Gemini TTS, with strict all-or-nothing fallback to Edge-TTS
    const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim());
    if (!hasGeminiKey) {
      console.warn(
        "[tts] GEMINI_API_KEY tidak tersedia. Mengaktifkan all-or-nothing fallback ke edge-tts untuk seluruh scene...",
      );
      result = await executeProviderPass({
        provider: new EdgeTTSProvider(),
        scenesFile,
        scenesToRun: scenesFile.scenes,
        outputDir,
        voiceOverride: options.voiceOverride,
        rateOverride: options.rateOverride,
        pitchOverride: options.pitchOverride,
        interSceneDelayMs: 0,
      });
    } else {
      const scenesForGemini =
        options.sceneId && existingManifest && existingManifest.activeProvider !== "gemini"
          ? scenesFile.scenes
          : requestedScenes;
      try {
        result = await executeProviderPass({
          provider: new GeminiTTSProvider(),
          scenesFile,
          scenesToRun: scenesForGemini,
          outputDir,
          voiceOverride: options.voiceOverride,
          styleOverride: options.styleOverride,
          interSceneDelayMs: getInterSceneDelayMs(),
        });
      } catch (err) {
        const isPermanent = err instanceof PermanentProviderError;
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(
          `[tts] Gemini TTS gagal${isPermanent ? " permanen" : ""}: ${msg}\n` +
            "[tts] Menjalankan kebijakan all-or-nothing consistency: me-regenerate SELURUH scene dengan edge-tts...",
        );
        result = await executeProviderPass({
          provider: new EdgeTTSProvider(),
          scenesFile,
          scenesToRun: scenesFile.scenes,
          outputDir,
          voiceOverride: options.voiceOverride,
          rateOverride: options.rateOverride,
          pitchOverride: options.pitchOverride,
          interSceneDelayMs: 0,
        });
      }
    }
  }

  // Merge with existing manifest entries ONLY when the active provider matches and only a subset was run
  const mergedScenes: Record<string, TtsManifestEntry> =
    existingManifest &&
    existingManifest.activeProvider === result.provider &&
    Object.keys(result.entries).length < scenesFile.scenes.length
      ? { ...existingManifest.scenes, ...result.entries }
      : result.entries;

  const manifestScenesPath =
    relative(options.projectRoot, resolve(options.scenesPath)).replace(/\\/g, "/") || "public/scenes.json";

  const manifest: TtsManifest = {
    version: 1,
    activeProvider: result.provider,
    scenesPath: manifestScenesPath,
    generatedAt: new Date().toISOString(),
    scenes: mergedScenes,
  };
  writeTtsManifest(outputDir, manifest);

  console.log(
    `[tts] Done (provider=${result.provider}). Cache hits: ${result.cacheHits}, Characters generated: ${result.charsGenerated}`,
  );
  return manifest;
}

function readArgValue(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx >= 0 && args[idx + 1] && !args[idx + 1].startsWith("--")) {
    return args[idx + 1];
  }
  const eqArg = args.find((a) => a.startsWith(`${flag}=`));
  return eqArg ? eqArg.slice(flag.length + 1) : undefined;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("tts.ts")) {
  const args = process.argv.slice(2);
  const projectRoot = resolve(process.cwd());
  const scenesPath = readArgValue(args, "--scenes")
    ? resolve(readArgValue(args, "--scenes")!)
    : join(projectRoot, "public", "scenes.json");
  const sceneId = readArgValue(args, "--scene");
  const mock = args.includes("--mock");
  const providerRaw = readArgValue(args, "--provider");
  const providerOverride =
    providerRaw === "gemini" || providerRaw === "edge-tts" || providerRaw === "auto"
      ? providerRaw
      : undefined;

  runTtsPipeline({
    projectRoot,
    scenesPath,
    sceneId,
    mock,
    providerOverride,
    voiceOverride: readArgValue(args, "--voice"),
    styleOverride: readArgValue(args, "--style"),
    rateOverride: readArgValue(args, "--rate"),
    pitchOverride: readArgValue(args, "--pitch"),
  }).catch((err) => {
    console.error("[tts] Fatal error:", err);
    process.exit(1);
  });
}
