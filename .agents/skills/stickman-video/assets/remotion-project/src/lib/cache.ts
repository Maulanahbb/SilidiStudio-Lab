import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { WordTimestamp } from "../types/scene";

export type ActiveTTSProvider = "gemini" | "edge-tts" | "mock";

/**
 * Compute deterministic SHA-256 cache key across (provider, voice, style, rate, text)
 * plus modelId and pitch so any synthesis parameter change invalidates only affected scenes.
 */
export function computeAudioCacheKey(params: {
  provider: string;
  modelId?: string;
  voice: string;
  style: string;
  rate: string;
  pitch?: string;
  text: string;
}): string {
  const payload = JSON.stringify([
    params.provider,
    params.modelId ?? "",
    params.voice,
    params.style,
    params.rate,
    params.pitch ?? "",
    params.text,
  ]);
  return createHash("sha256").update(payload).digest("hex").slice(0, 16);
}

export interface CachedAudioMeta {
  sceneId: string;
  cacheKey: string;
  provider: ActiveTTSProvider;
  modelId: string;
  voiceId: string;
  style: string;
  rate: string;
  pitch: string;
  format: "wav";
  sampleRate: number;
  channels: number;
  durationSec: number;
  charCount: number;
  audioFileName: string;
  createdAt: string;
}

export interface TtsManifestEntry {
  sceneId: string;
  cacheKey: string;
  provider: ActiveTTSProvider;
  voiceId: string;
  modelId: string;
  style: string;
  rate: string;
  pitch: string;
  durationSec: number;
  audioFileName: string;
}

export interface TtsManifest {
  version: 1;
  activeProvider: ActiveTTSProvider;
  scenesPath: string;
  generatedAt: string;
  scenes: Record<string, TtsManifestEntry>;
}

export function ensureDir(dirPath: string): void {
  if (!existsSync(dirPath)) {
    mkdirSync(dirPath, { recursive: true });
  }
}

export function getAudioCachePaths(outputDir: string, sceneId: string, cacheKey: string) {
  const audioDir = join(outputDir, "audio");
  ensureDir(audioDir);
  return {
    audioDir,
    audioFileName: `${sceneId}_${cacheKey}.wav`,
    audioPath: join(audioDir, `${sceneId}_${cacheKey}.wav`),
    metaPath: join(audioDir, `${sceneId}_${cacheKey}.meta.json`),
    manifestPath: join(audioDir, "tts-manifest.json"),
  };
}

export function readCachedAudioMeta(metaPath: string): CachedAudioMeta | null {
  if (!existsSync(metaPath)) return null;
  try {
    const parsed = JSON.parse(readFileSync(metaPath, "utf8")) as CachedAudioMeta;
    const audioPath = join(dirname(metaPath), parsed.audioFileName);
    if (!existsSync(audioPath)) return null;
    if (!parsed.durationSec || parsed.durationSec <= 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedAudioMeta(metaPath: string, meta: CachedAudioMeta): void {
  ensureDir(dirname(metaPath));
  writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf8");
}

export function readTtsManifest(outputDir: string): TtsManifest | null {
  const manifestPath = join(outputDir, "audio", "tts-manifest.json");
  if (!existsSync(manifestPath)) return null;
  try {
    return JSON.parse(readFileSync(manifestPath, "utf8")) as TtsManifest;
  } catch {
    return null;
  }
}

export function writeTtsManifest(outputDir: string, manifest: TtsManifest): void {
  const audioDir = join(outputDir, "audio");
  ensureDir(audioDir);
  writeFileSync(join(audioDir, "tts-manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
}

export interface StoredAlignmentFile {
  sceneId: string;
  cacheKey: string;
  provider?: ActiveTTSProvider;
  source: "gemini-proportional" | "edge-tts-proportional" | "mock" | "forced-estimate";
  durationSec: number;
  words: WordTimestamp[];
}
