import React from "react";
import { noise2D } from "@remotion/noise";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { evaluateCharacterAtFrame } from "../lib/actions";
import type {
  BuiltCharacter,
  BuiltSfxEvent,
  CameraConfig,
  CameraShot,
  PovType,
  SceneProp,
  ShotType,
} from "../types/scene";

export interface EvaluatedCameraState {
  scale: number;
  tx: number;
  ty: number;
  rotDeg: number;
  bgBlurPx: number;
  fgBlurPx: number;
  pov: PovType;
  cardOpacity: number;
  canvasOpacity: number;
  stagePropOpacity: number;
  cardFocusHideFactor: number;
  otsHideFactor: number;
  otsSilhouetteOpacity: number;
  otsSwayX: number;
  otsSwayY: number;
}

interface CameraRigProps {
  durationInFrames: number;
  shots?: CameraShot[];
  legacyCamera: CameraConfig;
  characters: BuiltCharacter[];
  propsList: SceneProp[];
  sfxPaths: string[];
  sfxEvents?: BuiltSfxEvent[];
  baseBackdropColor: string;
  farBg: React.ReactNode;
  midBg: React.ReactNode;
  stageContent: React.ReactNode;
  foregroundExtra?: React.ReactNode;
  precomputedState?: EvaluatedCameraState;
}

function getShotBaseScale(
  shotType: ShotType,
  isTargetingCard: boolean,
  isTargetingDiagram: boolean,
  isPortrait: boolean,
): number {
  if (isTargetingDiagram) {
    switch (shotType) {
      case "wide":
        return 1.0;
      case "two_shot":
        return 1.06;
      case "medium":
        return isPortrait ? 1.10 : 1.18;
      case "insert_prop":
        return isPortrait ? 1.16 : 1.26;
      case "closeup":
        return isPortrait ? 1.20 : 1.38;
      case "extreme_closeup":
        return isPortrait ? 1.30 : 1.56;
    }
  }
  switch (shotType) {
    case "wide":
      return 1.0;
    case "two_shot":
      return isPortrait ? 1.02 : 1.08;
    case "medium":
      return 1.35;
    case "insert_prop":
      // Keep 9:16 Hero Card zoomed cleanly above caption safe zone
      return isTargetingCard ? (isPortrait ? 1.10 : 1.12) : 1.75;
    case "closeup":
      return 1.95;
    case "extreme_closeup":
      return 2.35;
  }
}

function mapLegacyCameraToShots(cam: CameraConfig): CameraShot[] {
  const movement =
    cam.move === "push_in"
      ? "push_in"
      : cam.move === "pull_out"
        ? "pull_out"
        : cam.move === "pan_left" || cam.move === "pan_right"
          ? "pan_track"
          : "static";
  return [
    {
      startAt: 0,
      // eslint-disable-next-line @remotion/non-pure-animation
      transition: "smooth",
      shotType: cam.zoom > 1.25 ? "medium" : "wide",
      pov: "eye_level",
      focusTarget: "center",
      movement,
      handheld: false,
      shakeOnSfx: false,
      dofBlur: false,
      zoom: cam.zoom,
      pan_x: cam.pan_x,
      pan_y: cam.pan_y,
    },
  ];
}

function resolveFocusPoint(params: {
  shot: CameraShot;
  frame: number;
  durationInFrames: number;
  fps: number;
  isPortrait: boolean;
  characters: BuiltCharacter[];
  propsList: SceneProp[];
}): { targetX: number; targetY: number; screenX: number; screenY: number; isCard: boolean; isDiagram: boolean } {
  const { shot, frame, durationInFrames, fps, isPortrait, characters, propsList } = params;
  const focus = shot.focusTarget;

  if (focus === "diagram" || focus === "upper_zone") {
    return {
      targetX: isPortrait ? 0.5 : 0.56,
      targetY: isPortrait ? 0.28 : 0.38,
      screenX: 0.5,
      screenY: isPortrait ? 0.41 : 0.46,
      isCard: false,
      isDiagram: true,
    };
  }
  if (focus === "diagram_left") {
    return {
      targetX: isPortrait ? 0.44 : 0.46,
      targetY: isPortrait ? 0.28 : 0.38,
      screenX: 0.5,
      screenY: isPortrait ? 0.40 : 0.46,
      isCard: false,
      isDiagram: true,
    };
  }
  if (focus === "diagram_right") {
    return {
      targetX: isPortrait ? 0.56 : 0.66,
      targetY: isPortrait ? 0.28 : 0.38,
      screenX: 0.5,
      screenY: isPortrait ? 0.40 : 0.46,
      isCard: false,
      isDiagram: true,
    };
  }
  if (focus === "diagram_top") {
    return {
      targetX: isPortrait ? 0.5 : 0.56,
      targetY: isPortrait ? 0.21 : 0.29,
      screenX: 0.5,
      screenY: isPortrait ? 0.38 : 0.43,
      isCard: false,
      isDiagram: true,
    };
  }
  if (focus === "diagram_bottom") {
    return {
      targetX: isPortrait ? 0.5 : 0.56,
      targetY: isPortrait ? 0.35 : 0.47,
      screenX: 0.5,
      screenY: isPortrait ? 0.44 : 0.49,
      isCard: false,
      isDiagram: true,
    };
  }
  if (focus.startsWith("focus:")) {
    const [fxStr, fyStr] = focus.slice(6).split(",");
    const fx = Number.parseFloat(fxStr ?? "0.5");
    const fy = Number.parseFloat(fyStr ?? "0.5");
    if (Number.isFinite(fx) && Number.isFinite(fy)) {
      return {
        targetX: Math.max(0.1, Math.min(0.9, fx)),
        targetY: Math.max(0.1, Math.min(0.9, fy)),
        screenX: 0.5,
        screenY: 0.45,
        isCard: false,
        isDiagram: fy < 0.48,
      };
    }
  }

  const sceneSec = frame / Math.max(1, fps);
  const cardProp = propsList.find(
    (p, idx) => p.variant === "card" || (p.variant !== "prop" && idx === 0 && p.y < 0.48),
  );
  const stagePropsAll = propsList.filter(
    (p, idx) => p.variant === "prop" || (p !== cardProp && (p.y >= 0.48 || idx > 0)),
  );
  const stageProp =
    stagePropsAll.find(
      (p) =>
        sceneSec >= (p.enterAtSec ?? 0) &&
        (p.exitAtSec === undefined || sceneSec <= p.exitAtSec),
    ) ?? stagePropsAll[0];

  if (focus === "card" || (focus === "prop" && !stageProp && cardProp)) {
    const cx = isPortrait ? 0.5 : (cardProp?.x ?? 0.5);
    const cy = isPortrait ? 0.2275 : (cardProp?.y ?? 0.28);
    return {
      targetX: cx,
      targetY: cy,
      screenX: 0.5,
      screenY: isPortrait ? 0.39 : 0.48,
      isCard: true,
      isDiagram: false,
    };
  }

  if (focus === "prop" && stageProp) {
    return {
      targetX: stageProp.x,
      targetY: stageProp.y,
      screenX: 0.5,
      screenY: isPortrait ? 0.46 : 0.48,
      isCard: false,
      isDiagram: false,
    };
  }

  if (focus !== "center") {
    const char = characters.find((c) => c.id === focus) ?? characters[0];
    if (char) {
      const evaluated = evaluateCharacterAtFrame({
        actions: char.actions,
        actionCues: char.actionCues,
        frameInScene: frame,
        durationInFrames,
        fps,
        targetPosition: char.position,
        defaultFacing: char.facing,
        startXOverride: char.startXOverride,
      });
      const isSitting = char.actions.includes("sit");
      const baseFloor =
        Math.abs(char.position.y - 0.72) < 0.08 ? (isPortrait ? 0.72 : 0.76) : evaluated.y;
      const charScale = char.scale * (isPortrait ? 1.96 : 1.35);

      let yLiftNorm = isPortrait
        ? isSitting
          ? 0.120
          : 0.150
        : isSitting
          ? 0.075
          : 0.105;
      let screenY = isPortrait ? 0.47 : 0.49;
      if (shot.shotType === "extreme_closeup") {
        yLiftNorm = isPortrait
          ? isSitting
            ? 0.160
            : 0.200
          : isSitting
            ? 0.098
            : 0.142;
        screenY = isPortrait ? 0.50 : 0.48;
      } else if (shot.shotType === "closeup") {
        yLiftNorm = isPortrait
          ? isSitting
            ? 0.155
            : 0.192
          : isSitting
            ? 0.086
            : 0.122;
        screenY = isPortrait ? 0.48 : 0.48;
      } else if (shot.shotType === "medium") {
        yLiftNorm = isPortrait
          ? isSitting
            ? 0.108
            : 0.138
          : isSitting
            ? 0.068
            : 0.095;
        screenY = isPortrait ? 0.47 : 0.49;
      }
      const jumpLift = evaluated.pose.hipOffsetY < -5 ? (-evaluated.pose.hipOffsetY / 1920) * charScale : 0;
      const targetY = Math.max(0.2, Math.min(0.85, baseFloor - yLiftNorm * (char.scale || 1) - jumpLift));

      return {
        targetX: evaluated.x,
        targetY,
        screenX: 0.5,
        screenY,
        isCard: false,
        isDiagram: false,
      };
    }
  }

  if (shot.shotType === "two_shot" && characters.length >= 2) {
    const avgX = characters.reduce((acc, c) => acc + c.position.x, 0) / characters.length;
    return {
      targetX: avgX,
      targetY: isPortrait ? 0.50 : 0.54,
      screenX: 0.5,
      screenY: 0.5,
      isCard: false,
      isDiagram: false,
    };
  }

  return {
    targetX: 0.5,
    targetY: 0.5,
    screenX: 0.5,
    screenY: 0.5,
    isCard: false,
    isDiagram: false,
  };
}

function evaluateSingleShot(params: {
  shot: CameraShot;
  shotStartFrame: number;
  shotDurationFrames: number;
  frame: number;
  totalDurationFrames: number;
  fps: number;
  width: number;
  height: number;
  isPortrait: boolean;
  characters: BuiltCharacter[];
  propsList: SceneProp[];
  hasSfx: boolean;
  sfxHitFrames: number[];
  isSubShot: boolean;
}): EvaluatedCameraState {
  const {
    shot,
    shotStartFrame,
    shotDurationFrames,
    frame,
    totalDurationFrames,
    fps,
    width,
    height,
    isPortrait,
    characters,
    propsList,
    hasSfx,
    sfxHitFrames,
    isSubShot,
  } = params;

  const localF = Math.max(0, frame - shotStartFrame);
  const progress = Math.min(1, localF / Math.max(1, shotDurationFrames));

  const focus = resolveFocusPoint({
    shot,
    frame,
    durationInFrames: totalDurationFrames,
    fps,
    isPortrait,
    characters,
    propsList,
  });

  const baseScale = shot.zoom ?? getShotBaseScale(shot.shotType, focus.isCard, focus.isDiagram, isPortrait);

  let moveScaleMult = 1.0;
  let movePanX = 0;
  let movePanY = 0;
  let moveRotDeg = 0;

  switch (shot.movement) {
    case "push_in":
      // Gentler push_in ceiling for 9:16 Hero Card so card margins remain safe
      moveScaleMult = focus.isCard && isPortrait
        ? interpolate(progress, [0, 1], [0.98, 1.045], { easing: Easing.inOut(Easing.ease) })
        : interpolate(progress, [0, 1], [0.97, 1.09], { easing: Easing.inOut(Easing.ease) });
      break;
    case "pull_out":
      moveScaleMult = focus.isCard && isPortrait
        ? interpolate(progress, [0, 1], [1.045, 0.98], { easing: Easing.inOut(Easing.ease) })
        : interpolate(progress, [0, 1], [1.09, 0.97], { easing: Easing.inOut(Easing.ease) });
      break;
    case "pan_track":
      movePanX = interpolate(progress, [0, 1], [-22, 22], {
        easing: Easing.inOut(Easing.ease),
      });
      break;
    case "tilt_up":
      movePanY = interpolate(progress, [0, 1], [46, -46], {
        easing: Easing.inOut(Easing.ease),
      });
      break;
    case "tilt_down":
      movePanY = interpolate(progress, [0, 1], [-46, 46], {
        easing: Easing.inOut(Easing.ease),
      });
      break;
    case "dutch_tilt":
      moveRotDeg = interpolate(progress, [0, 1], [-4.0, 4.8], {
        easing: Easing.inOut(Easing.ease),
      });
      moveScaleMult = 1.05;
      break;
    case "static":
    default:
      moveScaleMult = interpolate(progress, [0, 1], [1.0, 1.02]);
      break;
  }

  let povTargetOffsetX = 0;
  let povTargetOffsetY = 0;
  let povScaleMult = 1.0;

  switch (shot.pov) {
    case "low_angle":
      povTargetOffsetY = 0.02;
      povScaleMult = 1.04;
      break;
    case "high_angle":
      povTargetOffsetY = -0.025;
      povScaleMult = 1.03;
      break;
    case "pov_look_up":
      povTargetOffsetY = -0.04;
      movePanY += interpolate(progress, [0, 1], [24, -36]);
      break;
    case "over_shoulder_left":
      povTargetOffsetX = 0.04;
      povScaleMult = 1.04;
      break;
    case "over_shoulder_right":
      povTargetOffsetX = -0.04;
      povScaleMult = 1.04;
      break;
    case "eye_level":
    default:
      break;
  }

  const finalScale = Math.max(0.85, baseScale * moveScaleMult * povScaleMult);
  const effTargetX = Math.max(0.1, Math.min(0.9, focus.targetX + povTargetOffsetX));
  const effTargetY = Math.max(0.1, Math.min(0.88, focus.targetY + povTargetOffsetY));

  let tx = (focus.screenX - 0.5) * width - (effTargetX - 0.5) * width * finalScale + movePanX + (shot.pan_x ?? 0);
  let ty = (focus.screenY - 0.5) * height - (effTargetY - 0.5) * height * finalScale + movePanY + (shot.pan_y ?? 0);
  let rotDeg = moveRotDeg;

  const hhIntensity = typeof shot.handheld === "number" ? shot.handheld : shot.handheld ? 0.5 : 0;
  if (hhIntensity > 0) {
    const nt = frame / Math.max(1, fps);
    tx += (noise2D("hh-x", nt * 0.9, 0.2) * 8.5 + Math.sin(frame * 0.19) * 2.5) * hhIntensity;
    ty += (noise2D("hh-y", 0.4, nt * 0.85) * 6.5 + Math.cos(frame * 0.16) * 2.0) * hhIntensity;
    rotDeg += noise2D("hh-r", nt * 0.7, 1.3) * 0.85 * hhIntensity;
  }

  let activeShakeElapsed: number | null = null;
  if (shot.shakeOnSfx) {
    for (const hf of sfxHitFrames) {
      const diff = frame - hf;
      if (diff >= 0 && diff < 10) {
        activeShakeElapsed = activeShakeElapsed === null ? diff : Math.min(activeShakeElapsed, diff);
      }
    }
    if (activeShakeElapsed === null && (hasSfx || isSubShot) && localF < 8) {
      activeShakeElapsed = localF;
    }
  }
  if (activeShakeElapsed !== null) {
    const damped = Math.exp(-activeShakeElapsed * 0.4);
    tx += Math.sin(activeShakeElapsed * 2.5) * 14 * damped;
    ty += Math.cos(activeShakeElapsed * 3.1) * 10 * damped;
    rotDeg += Math.sin(activeShakeElapsed * 2.8) * 1.15 * damped;
  }

  const isTightShot =
    shot.shotType === "closeup" ||
    shot.shotType === "extreme_closeup" ||
    shot.shotType === "insert_prop";
  const isOverShoulder = shot.pov === "over_shoulder_left" || shot.pov === "over_shoulder_right";
  const bgBlurPx = shot.dofBlur && isTightShot ? (shot.shotType === "extreme_closeup" ? 5.0 : 3.2) : 0;
  const fgBlurPx = isOverShoulder ? (shot.dofBlur ? 5.5 : 3.5) : 0;

  // Visibility rules:
  // 1) Hero Card visible on wide, two_shot, medium centered on stage, or insert_prop targeting card (never during over_shoulder)
  const showCard =
    !isOverShoulder &&
    (shot.shotType === "wide" ||
      shot.shotType === "two_shot" ||
      (shot.shotType === "medium" && shot.focusTarget === "center") ||
      (shot.shotType === "insert_prop" && focus.isCard));

  // 1b) Fade out upper CinematicCanvas smoothly when doing a tight character closeup so diagrams never get cropped half-way at the top edge
  const isCharacterTightCloseup =
    !focus.isDiagram &&
    !focus.isCard &&
    shot.focusTarget !== "center" &&
    (shot.shotType === "closeup" || shot.shotType === "extreme_closeup" || isOverShoulder || (isPortrait && shot.shotType === "medium" && finalScale >= 1.25));

  // 2) Secondary stage props visible ONLY on wide, two_shot, or shots explicitly targeting "prop"
  const showStageProp =
    shot.shotType === "wide" ||
    shot.shotType === "two_shot" ||
    shot.focusTarget === "prop";

  // 3) Hide characters during insert_prop focusing on card or diagram so body is not clipped behind captions
  const cardFocusHideFactor = shot.shotType === "insert_prop" && focus.isCard ? 1 : 0;

  // 4) Hide OTS foreground character silhouette owner when over_shoulder is active
  const otsHideFactor = isOverShoulder ? 1 : 0;
  const otsSilhouetteOpacity = isOverShoulder ? 0.78 : 0;

  return {
    scale: finalScale,
    tx,
    ty,
    rotDeg,
    bgBlurPx,
    fgBlurPx,
    pov: shot.pov,
    cardOpacity: showCard ? 1 : 0,
    canvasOpacity: isCharacterTightCloseup ? 0 : 1,
    stagePropOpacity: showStageProp ? 1 : 0,
    cardFocusHideFactor,
    otsHideFactor,
    otsSilhouetteOpacity,
    otsSwayX: Math.max(-24, Math.min(24, tx * 0.08)),
    otsSwayY: Math.max(-18, Math.min(18, ty * 0.08)),
  };
}

export function useCameraRigState(params: {
  durationInFrames: number;
  shots?: CameraShot[];
  legacyCamera: CameraConfig;
  characters: BuiltCharacter[];
  propsList: SceneProp[];
  sfxPaths: string[];
  sfxEvents?: BuiltSfxEvent[];
}): EvaluatedCameraState {
  const { durationInFrames, shots, legacyCamera, characters, propsList, sfxPaths, sfxEvents = [] } = params;
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;
  const sceneDur = Math.max(2, durationInFrames);

  const sfxHitFrames = sfxEvents
    .filter((ev) => ev.volume >= 0.75)
    .map((ev) => {
      if (ev.atSec !== undefined) {
        return Math.min(sceneDur - 2, Math.max(0, Math.round(ev.atSec * fps)));
      }
      return ev.at > 1.0
        ? Math.min(sceneDur - 2, Math.max(0, Math.round(ev.at * fps)))
        : Math.min(sceneDur - 2, Math.max(0, Math.round(ev.at * sceneDur)));
    });

  const normalizedInput = shots && shots.length > 0 ? shots : mapLegacyCameraToShots(legacyCamera);
  const useSecExplicit = normalizedInput.some((s) => s.startAtSec !== undefined);
  const useSeconds = useSecExplicit || normalizedInput.some((s) => s.startAt > 1.0);
  const sortedShots = [...normalizedInput].sort(
    (a, b) => (a.startAtSec ?? a.startAt) - (b.startAtSec ?? b.startAt),
  );

  const timeline = sortedShots.map((shot, idx) => {
    const startFrame =
      idx === 0
        ? 0
        : shot.startAtSec !== undefined
          ? Math.min(sceneDur - 2, Math.max(1, Math.round(shot.startAtSec * fps)))
          : useSeconds
            ? Math.min(sceneDur - 2, Math.max(1, Math.round(shot.startAt * fps)))
            : Math.min(sceneDur - 2, Math.max(1, Math.round(shot.startAt * sceneDur)));
    return { shot, startFrame };
  });

  let activeIdx = 0;
  for (let i = 0; i < timeline.length; i++) {
    if (frame >= timeline[i].startFrame) {
      activeIdx = i;
    }
  }

  const curEntry = timeline[activeIdx];
  const nextEntry = timeline[activeIdx + 1];
  const curShotDur = Math.max(1, (nextEntry ? nextEntry.startFrame : sceneDur) - curEntry.startFrame);

  const curState = evaluateSingleShot({
    shot: curEntry.shot,
    shotStartFrame: curEntry.startFrame,
    shotDurationFrames: curShotDur,
    frame,
    totalDurationFrames: sceneDur,
    fps,
    width,
    height,
    isPortrait,
    characters,
    propsList,
    hasSfx: sfxPaths.length > 0 || sfxEvents.length > 0,
    sfxHitFrames,
    isSubShot: activeIdx > 0,
  });

  const localShotFrame = frame - curEntry.startFrame;

  if (activeIdx > 0 && curEntry.shot.transition !== "cut") {
    const prevEntry = timeline[activeIdx - 1];
    const prevDur = Math.max(1, curEntry.startFrame - prevEntry.startFrame);
    const transType = curEntry.shot.transition;
    const transFrames = transType === "whip_pan" ? 6 : transType === "zoom_burst" ? 7 : 12;

    if (localShotFrame < transFrames) {
      const prevState = evaluateSingleShot({
        shot: prevEntry.shot,
        shotStartFrame: prevEntry.startFrame,
        shotDurationFrames: prevDur,
        frame,
        totalDurationFrames: sceneDur,
        fps,
        width,
        height,
        isPortrait,
        characters,
        propsList,
        hasSfx: sfxPaths.length > 0 || sfxEvents.length > 0,
        sfxHitFrames,
        isSubShot: activeIdx - 1 > 0,
      });

      const t = spring({
        frame: localShotFrame,
        fps,
        config:
          transType === "whip_pan" || transType === "zoom_burst"
            ? { damping: 14, stiffness: 280, mass: 0.5 }
            : { damping: 18, stiffness: 160, mass: 0.7 },
        durationInFrames: transFrames,
      });

      const lerp = (a: number, b: number, factor = t) => a + (b - a) * factor;
      const whipSpike = transType === "whip_pan" ? Math.sin(t * Math.PI) * 140 : 0;
      const zoomBurstSpike = transType === "zoom_burst" ? Math.sin(t * Math.PI) * 0.16 : 0;
      const tx = lerp(prevState.tx, curState.tx) + whipSpike;
      const ty = lerp(prevState.ty, curState.ty);

      const fastFadeOutT = interpolate(localShotFrame, [0, 2.5], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const fast3FrameT = interpolate(localShotFrame, [0, 3], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const cardOpacity =
        curState.cardOpacity < prevState.cardOpacity
          ? lerp(prevState.cardOpacity, curState.cardOpacity, fastFadeOutT)
          : lerp(prevState.cardOpacity, curState.cardOpacity, t);
      const canvasOpacity =
        curState.canvasOpacity < prevState.canvasOpacity
          ? lerp(prevState.canvasOpacity, curState.canvasOpacity, fastFadeOutT)
          : lerp(prevState.canvasOpacity, curState.canvasOpacity, t);
      const cardFocusHideFactor =
        curState.cardFocusHideFactor !== prevState.cardFocusHideFactor
          ? lerp(prevState.cardFocusHideFactor, curState.cardFocusHideFactor, fast3FrameT)
          : curState.cardFocusHideFactor;
      const otsHideFactor =
        curState.otsHideFactor > prevState.otsHideFactor
          ? lerp(prevState.otsHideFactor, curState.otsHideFactor, fastFadeOutT)
          : lerp(prevState.otsHideFactor, curState.otsHideFactor, t);

      const enteringOts = prevState.otsSilhouetteOpacity === 0 && curState.otsSilhouetteOpacity > 0;
      const exitingOts = prevState.otsSilhouetteOpacity > 0 && curState.otsSilhouetteOpacity === 0;
      const otsSilhouetteOpacity = enteringOts
        ? interpolate(localShotFrame, [2.5, 5.5], [0, curState.otsSilhouetteOpacity], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        : exitingOts
          ? lerp(prevState.otsSilhouetteOpacity, 0, fastFadeOutT)
          : lerp(prevState.otsSilhouetteOpacity, curState.otsSilhouetteOpacity, t);
      const effectivePov = exitingOts && otsSilhouetteOpacity > 0.01 ? prevState.pov : curState.pov;

      return {
        scale: lerp(prevState.scale, curState.scale) + zoomBurstSpike,
        tx,
        ty,
        rotDeg: lerp(prevState.rotDeg, curState.rotDeg),
        bgBlurPx:
          lerp(prevState.bgBlurPx, curState.bgBlurPx) +
          (transType === "whip_pan" ? Math.sin(t * Math.PI) * 3 : 0),
        fgBlurPx: lerp(prevState.fgBlurPx, curState.fgBlurPx),
        pov: effectivePov,
        cardOpacity,
        canvasOpacity,
        stagePropOpacity: lerp(prevState.stagePropOpacity, curState.stagePropOpacity),
        cardFocusHideFactor,
        otsHideFactor,
        otsSilhouetteOpacity,
        otsSwayX: Math.max(-24, Math.min(24, tx * 0.08)),
        otsSwayY: Math.max(-18, Math.min(18, ty * 0.08)),
      };
    }
  }

  return curState;
}

export const CameraRig: React.FC<CameraRigProps> = ({
  durationInFrames,
  shots,
  legacyCamera,
  characters,
  propsList,
  sfxPaths,
  sfxEvents,
  baseBackdropColor,
  farBg,
  midBg,
  stageContent,
  foregroundExtra,
  precomputedState,
}) => {
  const { width, height } = useVideoConfig();
  const computed = useCameraRigState({
    durationInFrames,
    shots,
    legacyCamera,
    characters,
    propsList,
    sfxPaths,
    sfxEvents,
  });
  const finalState = precomputedState ?? computed;

  const buildLayerTransform = (parallaxFactor: number, scaleFactor: number) => {
    const s = 1 + (finalState.scale - 1) * scaleFactor;
    const tx = finalState.tx * parallaxFactor;
    const ty = finalState.ty * parallaxFactor;
    const rot = finalState.rotDeg * Math.min(1, parallaxFactor + 0.15);
    return `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${s.toFixed(4)}) rotate(${rot.toFixed(3)}deg)`;
  };

  const showOtsLeft = finalState.pov === "over_shoulder_left";
  const showOtsRight = finalState.pov === "over_shoulder_right";

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: baseBackdropColor,
        overflow: "visible",
      }}
    >
      {/* Plane 1: far_bg (0.25x parallax) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformOrigin: "50% 50%",
          transform: buildLayerTransform(0.25, 0.25),
          filter: finalState.bgBlurPx > 0.2 ? `blur(${finalState.bgBlurPx.toFixed(1)}px)` : undefined,
          pointerEvents: "none",
        }}
      >
        {farBg}
      </div>

      {/* Plane 2: mid_bg (0.60x parallax) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformOrigin: "50% 50%",
          transform: buildLayerTransform(0.6, 0.6),
          filter: finalState.bgBlurPx > 0.2 ? `blur(${(finalState.bgBlurPx * 0.7).toFixed(1)}px)` : undefined,
          pointerEvents: "none",
        }}
      >
        {midBg}
      </div>

      {/* Plane 3: stage (1.0x parallax - floor, characters, interactive props & cards) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformOrigin: "50% 50%",
          transform: buildLayerTransform(1.0, 1.0),
          pointerEvents: "none",
        }}
      >
        {stageContent}
      </div>

      {/* Plane 4: foreground (1.35x parallax for stage framing + lens-anchored over-shoulder silhouette) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformOrigin: "50% 50%",
          transform: buildLayerTransform(1.35, 0.35),
          pointerEvents: "none",
        }}
      >
        {foregroundExtra}
      </div>

      {(showOtsLeft || showOtsRight) && finalState.otsSilhouetteOpacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: `translate(${finalState.otsSwayX.toFixed(1)}px, ${finalState.otsSwayY.toFixed(1)}px)`,
            filter: `blur(${finalState.fgBlurPx.toFixed(1)}px)`,
            opacity: finalState.otsSilhouetteOpacity,
            pointerEvents: "none",
          }}
        >
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} overflow="visible">
            {showOtsLeft && (
              <g fill="#0f172a">
                <circle cx={width * 0.06} cy={height * 0.66} r={width * 0.14} />
                <ellipse cx={width * 0.04} cy={height * 0.90} rx={width * 0.24} ry={height * 0.18} />
              </g>
            )}
            {showOtsRight && (
              <g fill="#0f172a">
                <circle cx={width * 0.94} cy={height * 0.66} r={width * 0.14} />
                <ellipse cx={width * 0.96} cy={height * 0.90} rx={width * 0.24} ry={height * 0.18} />
              </g>
            )}
          </svg>
        </div>
      )}
    </div>
  );
};
