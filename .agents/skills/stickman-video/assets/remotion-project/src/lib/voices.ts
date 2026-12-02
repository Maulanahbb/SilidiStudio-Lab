import voicesConfig from "../config/voices.json";
import type { Language } from "../types/scene";
import type { ActiveTTSProvider } from "./cache";

export const GEMINI_ALLOWED_VOICES = new Set(voicesConfig.gemini.availableVoices);

export interface ResolvedVoiceConfig {
  provider: ActiveTTSProvider;
  voiceId: string;
  modelId: string;
  style: string;
  rate: string;
  pitch: string;
}

export function resolveVoiceForProvider(params: {
  provider: ActiveTTSProvider;
  language: Language;
  speaker: string;
  metaNarrator?: string;
  metaCharacters?: Record<string, string>;
  sceneTtsStyle?: string;
  metaTtsStyle?: string;
  metaTtsRate?: string;
  metaTtsPitch?: string;
  voiceOverride?: string;
  styleOverride?: string;
  rateOverride?: string;
  pitchOverride?: string;
}): ResolvedVoiceConfig {
  const {
    provider,
    language,
    speaker,
    metaNarrator,
    metaCharacters,
    sceneTtsStyle,
    metaTtsStyle,
    metaTtsRate,
    metaTtsPitch,
    voiceOverride,
    styleOverride,
    rateOverride,
    pitchOverride,
  } = params;

  if (provider === "mock") {
    return {
      provider: "mock",
      voiceId: speaker,
      modelId: "mock-v1",
      style: "",
      rate: "2.6wps",
      pitch: "",
    };
  }

  if (provider === "gemini") {
    const langVoices = voicesConfig.gemini.voices[language];
    const charMap = langVoices.characters as Record<string, string>;
    const envVoice = process.env.GEMINI_TTS_VOICE?.trim();
    const metaVoice = speaker === "narrator" ? metaNarrator : metaCharacters?.[speaker];

    let voiceId = speaker === "narrator" ? langVoices.narrator : charMap[speaker] ?? langVoices.narrator;
    if (speaker === "narrator" && envVoice && GEMINI_ALLOWED_VOICES.has(envVoice)) {
      voiceId = envVoice;
    }
    if (metaVoice && GEMINI_ALLOWED_VOICES.has(metaVoice)) {
      voiceId = metaVoice;
    }
    if (voiceOverride && GEMINI_ALLOWED_VOICES.has(voiceOverride)) {
      voiceId = voiceOverride;
    }

    const modelId = process.env.GEMINI_TTS_MODEL?.trim() || voicesConfig.gemini.modelId;
    const style =
      styleOverride?.trim() ||
      sceneTtsStyle?.trim() ||
      process.env.GEMINI_TTS_STYLE?.trim() ||
      metaTtsStyle?.trim() ||
      voicesConfig.gemini.defaultStyle[language];

    return {
      provider: "gemini",
      voiceId,
      modelId,
      style,
      rate: "",
      pitch: "",
    };
  }

  // edge-tts
  const edgeCfg = voicesConfig["edge-tts"];
  const langVoices = edgeCfg.voices[language];
  const charMap = langVoices.characters as Record<string, string>;
  const presets = edgeCfg.presets as Record<string, { rate: string; pitch: string }>;
  const envVoice = process.env.EDGE_TTS_VOICE?.trim();
  const metaVoice = speaker === "narrator" ? metaNarrator : metaCharacters?.[speaker];

  let voiceId = speaker === "narrator" ? langVoices.narrator : charMap[speaker] ?? langVoices.narrator;
  if (speaker === "narrator" && envVoice && envVoice.includes("Neural")) {
    voiceId = envVoice;
  }
  if (metaVoice && metaVoice.includes("Neural")) {
    voiceId = metaVoice;
  }
  if (voiceOverride && voiceOverride.includes("Neural")) {
    voiceId = voiceOverride;
  }

  const preset = presets[voiceId] ?? { rate: "+16%", pitch: "-2Hz" };
  const rate =
    rateOverride?.trim() ||
    (speaker === "narrator" ? process.env.EDGE_TTS_RATE?.trim() : undefined) ||
    (speaker === "narrator" ? metaTtsRate?.trim() : undefined) ||
    preset.rate;
  const pitch =
    pitchOverride?.trim() ||
    (speaker === "narrator" ? process.env.EDGE_TTS_PITCH?.trim() : undefined) ||
    (speaker === "narrator" ? metaTtsPitch?.trim() : undefined) ||
    preset.pitch;

  return {
    provider: "edge-tts",
    voiceId,
    modelId: edgeCfg.modelId,
    style: "",
    rate,
    pitch,
  };
}
