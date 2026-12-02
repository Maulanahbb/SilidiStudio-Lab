import { BRUTAL_SKIN } from "./brutal";
import { DETEKTIF_SKIN } from "./detektif";
import { GLASS_SKIN } from "./glass";
import { LIDI_SKIN } from "./lidi";
import { RICK_3D_SKIN } from "./rick_3d";
import { VOX_DOC_SKIN } from "./vox_doc";
import type { SkinAlias, SkinConfig, SkinId, SkinInput } from "./types";

export type {
  HandPropType,
  HatType,
  SkinAlias,
  SkinBackgroundPalette,
  SkinConfig,
  SkinId,
  SkinInput,
} from "./types";

export const SKIN_PRESETS: Record<SkinId, SkinConfig> = {
  lidi: LIDI_SKIN,
  detektif: DETEKTIF_SKIN,
  brutal: BRUTAL_SKIN,
  glass: GLASS_SKIN,
  rick_3d: RICK_3D_SKIN,
  vox_doc: VOX_DOC_SKIN,
};

export const SKIN_ALIASES: Record<SkinAlias, SkinId> = {
  stick: "lidi",
  noir: "detektif",
  pop: "brutal",
  tech: "glass",
  rick: "rick_3d",
  vox: "vox_doc",
};

export const ALL_SKIN_INPUTS: readonly SkinInput[] = [
  "lidi",
  "stick",
  "detektif",
  "noir",
  "brutal",
  "pop",
  "glass",
  "tech",
  "rick_3d",
  "rick",
  "vox_doc",
  "vox",
];

/**
 * Resolve canonical skin ID from `meta.skin` or short alias (case-insensitive).
 * Falls back to `"lidi"` when omitted or unrecognized.
 */
export function resolveSkinId(rawSkin?: string | null): SkinId {
  if (!rawSkin) return "lidi";
  const normalized = rawSkin.trim().toLowerCase();
  if (normalized in SKIN_PRESETS) {
    return normalized as SkinId;
  }
  if (normalized in SKIN_ALIASES) {
    return SKIN_ALIASES[normalized as SkinAlias];
  }
  return "lidi";
}

export function getSkinConfig(rawSkin?: string | null): SkinConfig {
  return SKIN_PRESETS[resolveSkinId(rawSkin)];
}
