import type { BackgroundType } from "../types/scene";

export type SkinId = "lidi" | "detektif" | "brutal" | "glass" | "rick_3d" | "vox_doc";
export type SkinAlias = "stick" | "noir" | "pop" | "tech" | "rick" | "vox";
export type SkinInput = SkinId | SkinAlias;

export type HatType =
  | "none"
  | "deerstalker"
  | "conductor_cap"
  | "top_hat"
  | "bowler_hat"
  | "peaked_cap"
  | "fedora";
export type HandPropType = "none" | "magnifying_glass" | "auto";

export interface SkinBackgroundPalette {
  top: string;
  mid: string;
  bottom: string;
  floorTop: string;
  floorBottom: string;
  floorLine: string;
  dotColor: string;
}

export interface SkinConfig {
  id: SkinId;
  aliases: SkinAlias[];
  name: string;
  description: string;

  background: {
    palettes: Record<BackgroundType, SkinBackgroundPalette>;
    patternStyle: "dots" | "noir_grid" | "brutal_grid" | "cyber_grid";
    patternOpacity: number;
    haloOpacity: number;
    haloColor: string;
    particleColor: string;
    spotlight?: {
      enabled: boolean;
      color: string;
      coreOpacity: number;
      edgeOpacity: number;
    };
    windowFrameColor?: string;
    furnitureOutlineColor?: string;
    furnitureOutlineWidthScale?: number;
  };

  heroCard: {
    surfaceColor: string;
    gradientTopOpacity: number;
    gradientBottomColor: string;
    backdropBlurPx: number;
    borderRadiusPortrait: number;
    borderRadiusLandscape: number;
    borderWidthPortrait: number;
    borderWidthLandscape: number;
    borderColorOverride?: string;
    accentColorOverride?: string;
    badgeBgOverride?: string;
    badgeTextColor: string;
    badgeRadius: number;
    badgeBorder?: string;
    titleColor: string;
    subtitleColor: string;
    boxShadow: string;
    sheenEnabled: boolean;
    sheenColor: string;
    styleMode: "flat" | "evidence" | "brutal" | "glass";
    evidenceStampText?: string;
  };

  stageProp: {
    surfaceColor: string;
    backdropBlurPx: number;
    borderRadius: number;
    borderWidth: number;
    borderColorOverride?: string;
    boxShadow: string;
    labelBg: string;
    labelTextColor: string;
    labelRadius: number;
    labelBorderWidth: number;
  };

  character: {
    strokeWidth: number;
    lineColorOverride?: string;
    limbRimColor?: string;
    limbRimWidthExtra?: number;
    headFillColor: string;
    headStrokeOverride?: string;
    outfitColorOverride?: string;
    defaultHat: HatType;
    optionalHandProp: HandPropType;
    trenchCollar?: boolean;
    toonOutline?: boolean;
    outlineColor?: string;
    hardShadowOffset?: { x: number; y: number; color: string } | null;
    neonGlowColor?: string;
    shadowColor: string;
    labelBg: string;
    labelTextColor: string;
    labelBorderColor: string;
  };

  caption: {
    containerBg: string;
    containerBorder: string;
    containerShadow: string;
    containerRadius: number;
    backdropBlurPx: number;
    activeColor: string;
    activeBg: string;
    activeBorder?: string;
    activeRadius: number;
    activeTextShadow: string;
    spokenColor: string;
    upcomingColor: string;
    defaultTextShadow: string;
    letterSpacing: string;
    textTransform?: "none" | "uppercase";
    displayVariant?: "box" | "clean_outline";
    maxWordsPerPage?: number;
    strokeWidthPx?: number;
    fontFamily?: string;
  };

  vfx: {
    speedLinesColor: string;
    impactBurstColor: string;
    lightRaysColor: string;
    bokehColor: string;
    energySparksColor: string;
    confettiPalette: string[];
    grainOpacityMultiplier: number;
    vignetteGradient: string;
    flashColor: string;
    ambientSpotlightBeam?: boolean;
    sharpEdges?: boolean;
  };

  bgm: {
    defaultTrack: string;
    defaultVolume: number;
  };
}
