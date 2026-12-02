import { execFile, execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import type { ActiveTTSProvider } from "../lib/cache";
import { splitWords, stripAudioTags } from "../lib/text-utils";
import { encodeMonoWav } from "./generate-sfx";

const execFileAsync = promisify(execFile);

export const PIPELINE_SAMPLE_RATE = 44100;
export const PIPELINE_CHANNELS = 1;
export const MOCK_WORDS_PER_SEC = 2.6;

export interface TTSOpts {
  language: "id" | "en";
  modelId?: string;
  style?: string;
  rate?: string;
  pitch?: string;
  durationHintSec?: number;
  outputWavPath?: string;
}

export interface TTSResult {
  audio?: Buffer;
  outputPath?: string;
  format: "wav";
  sampleRate: number;
  channels: number;
  durationSec?: number;
  providerName: ActiveTTSProvider;
  modelId: string;
}

export interface TTSProvider {
  name: ActiveTTSProvider;
  generate(text: string, voiceId: string, opts: TTSOpts): Promise<TTSResult>;
}

export class PermanentProviderError extends Error {
  reason: string;
  statusCode?: number;

  constructor(message: string, reason = "permanent_error", statusCode?: number) {
    super(message);
    this.name = "PermanentProviderError";
    this.reason = reason;
    this.statusCode = statusCode;
  }
}

interface PythonCandidate {
  cmd: string;
  prefixArgs: string[];
}

let cachedPython: PythonCandidate | null = null;

/**
 * Locate a Python executable that has `google.genai`, `edge_tts`, and `wave` installed.
 * Falls back to any Python with `edge_tts` and `wave` if `google-genai` is absent.
 */
export function findPythonExecutable(): PythonCandidate {
  if (cachedPython) return cachedPython;

  const candidates: PythonCandidate[] = [];
  if (process.env.PYTHON_BIN?.trim()) {
    candidates.push({ cmd: process.env.PYTHON_BIN.trim(), prefixArgs: [] });
  }
  candidates.push({ cmd: "python", prefixArgs: [] });
  candidates.push({ cmd: "python3", prefixArgs: [] });
  if (process.platform === "win32") {
    candidates.push({ cmd: "py", prefixArgs: ["-3"] });
  }

  let edgeOnlyFallback: PythonCandidate | null = null;
  for (const cand of candidates) {
    try {
      execFileSync(
        cand.cmd,
        [...cand.prefixArgs, "-c", "import wave, edge_tts, google.genai"],
        { stdio: "ignore", timeout: 8000 },
      );
      cachedPython = cand;
      return cand;
    } catch {
      if (!edgeOnlyFallback) {
        try {
          execFileSync(
            cand.cmd,
            [...cand.prefixArgs, "-c", "import wave, edge_tts"],
            { stdio: "ignore", timeout: 8000 },
          );
          edgeOnlyFallback = cand;
        } catch {
          // try next candidate
        }
      }
    }
  }

  if (edgeOnlyFallback) {
    cachedPython = edgeOnlyFallback;
    return edgeOnlyFallback;
  }

  throw new PermanentProviderError(
    "Tidak ditemukan interpreter Python dengan paket `google-genai` / `edge-tts`. Install via: pip install -r requirements.txt",
    "missing_python_deps",
  );
}

function getPythonWorkerScriptPath(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const scriptPath = join(here, "tts_provider.py");
  if (!existsSync(scriptPath)) {
    throw new PermanentProviderError(`Script Python TTS tidak ditemukan: ${scriptPath}`, "missing_worker");
  }
  return scriptPath;
}

interface PythonWorkerJson {
  ok: boolean;
  permanent?: boolean;
  reason?: string;
  statusCode?: number;
  error?: string;
  durationSec?: number;
  sampleRate?: number;
  channels?: number;
  model?: string;
  outputPath?: string;
}

async function runPythonTTSWorker(params: {
  provider: "gemini" | "edge-tts";
  text: string;
  voiceId: string;
  opts: TTSOpts;
}): Promise<TTSResult> {
  if (!params.opts.outputWavPath) {
    throw new Error("outputWavPath wajib disediakan untuk Python TTS worker.");
  }

  const py = findPythonExecutable();
  const scriptPath = getPythonWorkerScriptPath();
  const textB64 = Buffer.from(params.text, "utf8").toString("base64");

  const workerArgs = [
    ...py.prefixArgs,
    scriptPath,
    "--provider",
    params.provider,
    "--text-b64",
    textB64,
    "--out",
    params.opts.outputWavPath,
    `--voice=${params.voiceId}`,
    "--json-result",
  ];

  if (params.opts.modelId) workerArgs.push(`--model=${params.opts.modelId}`);
  if (params.opts.style) workerArgs.push(`--style=${params.opts.style}`);
  if (params.opts.rate) workerArgs.push(`--rate=${params.opts.rate}`);
  if (params.opts.pitch) workerArgs.push(`--pitch=${params.opts.pitch}`);

  let stdout = "";
  let stderr = "";
  let exitCode = 0;

  try {
    const res = await execFileAsync(py.cmd, workerArgs, {
      encoding: "utf8",
      maxBuffer: 4 * 1024 * 1024,
      env: process.env,
    });
    stdout = res.stdout ?? "";
    stderr = res.stderr ?? "";
  } catch (err: unknown) {
    const e = err as { code?: number; stdout?: string; stderr?: string; message?: string };
    exitCode = typeof e.code === "number" ? e.code : 1;
    stdout = e.stdout ?? "";
    stderr = e.stderr ?? e.message ?? "";
  }

  if (stderr.trim()) {
    for (const line of stderr.trim().split(/\r?\n/)) {
      console.warn(line);
    }
  }

  let parsed: PythonWorkerJson | null = null;
  const lastJsonLine = stdout
    .trim()
    .split(/\r?\n/)
    .reverse()
    .find((line) => line.trim().startsWith("{"));
  if (lastJsonLine) {
    try {
      parsed = JSON.parse(lastJsonLine) as PythonWorkerJson;
    } catch {
      parsed = null;
    }
  }

  if (!parsed?.ok) {
    const message = parsed?.error || stderr.trim() || stdout.trim() || `Python TTS worker failed (exit ${exitCode})`;
    if (exitCode === 2 || parsed?.permanent) {
      throw new PermanentProviderError(message, parsed?.reason || "permanent_error", parsed?.statusCode);
    }
    throw new Error(message);
  }

  if (!existsSync(params.opts.outputWavPath)) {
    throw new Error(`Output WAV tidak ditemukan setelah sintesis: ${params.opts.outputWavPath}`);
  }

  return {
    outputPath: params.opts.outputWavPath,
    audio: readFileSync(params.opts.outputWavPath),
    format: "wav",
    sampleRate: parsed.sampleRate || PIPELINE_SAMPLE_RATE,
    channels: parsed.channels || PIPELINE_CHANNELS,
    durationSec: parsed.durationSec,
    providerName: params.provider,
    modelId: parsed.model || params.opts.modelId || params.provider,
  };
}

export class GeminiTTSProvider implements TTSProvider {
  name: ActiveTTSProvider = "gemini";

  async generate(text: string, voiceId: string, opts: TTSOpts): Promise<TTSResult> {
    if (!process.env.GEMINI_API_KEY?.trim()) {
      throw new PermanentProviderError(
        "GEMINI_API_KEY tidak tersedia di environment.",
        "missing_api_key",
      );
    }
    const clean = stripAudioTags(text);
    return runPythonTTSWorker({
      provider: "gemini",
      text: clean,
      voiceId,
      opts,
    });
  }
}

export class EdgeTTSProvider implements TTSProvider {
  name: ActiveTTSProvider = "edge-tts";

  async generate(text: string, voiceId: string, opts: TTSOpts): Promise<TTSResult> {
    const clean = stripAudioTags(text);
    return runPythonTTSWorker({
      provider: "edge-tts",
      text: clean,
      voiceId,
      opts,
    });
  }
}

/**
 * Deterministic offline mock TTS generator (~2.6 words/sec) outputting exact pipeline
 * 44.1kHz mono 16-bit PCM WAV without requiring API keys or internet access.
 */
export class MockTTSProvider implements TTSProvider {
  name: ActiveTTSProvider = "mock";

  async generate(text: string, _voiceId: string, opts: TTSOpts): Promise<TTSResult> {
    const clean = stripAudioTags(text);
    const words = splitWords(clean);
    const estimatedSec =
      words.length > 0
        ? Math.max(1.2, Number((words.length / MOCK_WORDS_PER_SEC).toFixed(2)))
        : opts.durationHintSec ?? 2.0;

    const sampleRate = PIPELINE_SAMPLE_RATE;
    const totalSamples = Math.floor(estimatedSec * sampleRate);
    const samples = new Float32Array(totalSamples);

    // Soft speech-cadence tone envelope (~2.6 words/sec pulse) at audible normalized level
    const pulseHz = Math.max(1.2, words.length / Math.max(0.5, estimatedSec));
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const fadeIn = Math.min(1, t / 0.03);
      const fadeOut = Math.min(1, Math.max(0, (estimatedSec - t) / 0.04));
      const env = (0.45 + 0.55 * Math.abs(Math.sin(Math.PI * pulseHz * t))) * fadeIn * fadeOut;
      const tone = 0.55 * Math.sin(2 * Math.PI * 210 * t) + 0.25 * Math.sin(2 * Math.PI * 420 * t);
      samples[i] = tone * env * 0.16;
    }

    return {
      audio: encodeMonoWav(samples, sampleRate),
      format: "wav",
      sampleRate,
      channels: PIPELINE_CHANNELS,
      durationSec: estimatedSec,
      providerName: this.name,
      modelId: "mock-v1",
    };
  }
}
