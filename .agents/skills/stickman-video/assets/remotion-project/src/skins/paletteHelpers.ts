import type { BackgroundType } from "../types/scene";
import type { SkinBackgroundPalette } from "./types";

const ALL_BACKGROUND_TYPES: readonly BackgroundType[] = [
  "whiteboard",
  "outdoor_field",
  "classroom",
  "office",
  "lab",
  "stage",
  "bedroom_night",
  "night_sky",
  "doorway_hall",
  "archive_vault",
  "room_exit",
  "kitchen_entry",
  "bedroom_3am",
  "sleep_control_room",
  "mind_shadow",
  "music_studio_noir",
  "bathroom_idle",
  "server_room",
  "neural_space",
  "terminal_noir",
];

/**
 * Builds a complete 20-background palette record from a base palette and optional per-scene overrides.
 */
export function buildThemedPalettes(
  base: SkinBackgroundPalette,
  overrides: Partial<Record<BackgroundType, Partial<SkinBackgroundPalette>>> = {},
): Record<BackgroundType, SkinBackgroundPalette> {
  const result = {} as Record<BackgroundType, SkinBackgroundPalette>;
  for (const bg of ALL_BACKGROUND_TYPES) {
    result[bg] = {
      ...base,
      ...(overrides[bg] ?? {}),
    };
  }
  return result;
}
