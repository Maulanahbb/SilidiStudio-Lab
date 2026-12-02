import React, { useLayoutEffect, useMemo } from "react";
import { noise2D } from "@remotion/noise";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Easing, interpolate } from "remotion";
import * as THREE from "three";
import { evaluateCharacterAtFrame } from "../../lib/actions";
import { getSkinConfig } from "../../skins";
import type { BuiltScene, CameraShot, SkinId } from "../../types/scene";
import { DioramaProps3D, GlbAssetLoader } from "./DioramaProps3D";
import { Particles3D } from "./Particles3D";
import { PostEffects3D } from "./PostEffects3D";
import { Stickman3D } from "./Stickman3D";

interface ThreeStageProps {
  scene: BuiltScene;
  frame: number;
  fps: number;
  width: number;
  height: number;
  mouthOpen: number;
  skin: SkinId;
}

function resolveCharacterWorldX(xNorm: number, charCount: number, isPortrait: boolean): number {
  const spread = charCount > 1 ? (isPortrait ? 3.05 : 3.8) : isPortrait ? 2.1 : 3.6;
  return (xNorm - 0.5) * spread + (charCount === 1 ? (isPortrait ? -0.28 : -0.55) : 0);
}

function getShotStartFrame(shot: CameraShot, totalFrames: number, fps: number, idx: number): number {
  if (idx === 0 && shot.startAtSec === undefined && shot.startAt <= 0) return 0;
  if (shot.startAtSec !== undefined) return Math.round(shot.startAtSec * fps);
  if (shot.startAt > 1) return Math.round(shot.startAt * fps);
  return Math.round(shot.startAt * totalFrames);
}

function sampleSplinePoint(waypoints: [number, number, number][], t: number): [number, number, number] {
  if (waypoints.length === 0) return [0, 1.5, 5];
  if (waypoints.length === 1) return waypoints[0];
  const curve = new THREE.CatmullRomCurve3(waypoints.map((w) => new THREE.Vector3(w[0], w[1], w[2])));
  const pt = curve.getPoint(Math.max(0, Math.min(1, t)));
  return [pt.x, pt.y, pt.z];
}

function sampleScalarWaypoints(values: number[], t: number): number {
  if (values.length === 0) return 46;
  if (values.length === 1) return values[0];
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (values.length - 1);
  const idx = Math.min(values.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  return values[idx] + (values[idx + 1] - values[idx]) * frac;
}

function resolveShotCameraPose(params: {
  shot: CameraShot;
  progress: number;
  isPortrait: boolean;
  frame: number;
  focusWorldX?: number;
  cinematicScene?: string;
}): { pos: [number, number, number]; target: [number, number, number]; fov: number } {
  const { shot, progress, isPortrait, frame, focusWorldX, cinematicScene } = params;
  const baseZ = isPortrait ? 6.6 : 4.2;
  const charFocusX = focusWorldX ?? (isPortrait ? -0.45 : -0.7);
  const isCase14 = Boolean(cinematicScene?.startsWith("case014_"));
  const cctvX = isPortrait ? -0.78 : -1.25;
  const bucketX = isPortrait ? 0.52 : 0.88;

  let pos: [number, number, number];
  let target: [number, number, number];

  if (shot.cameraPos3d && shot.target3d) {
    pos = [...shot.cameraPos3d];
    target = [...shot.target3d];
  } else if (isCase14 && shot.focusTarget === "diagram_top") {
    pos = [cctvX + 0.65, 1.85, 1.55];
    target = [cctvX, 2.28, -1.25];
  } else if (isCase14 && shot.shotType === "insert_prop" && cinematicScene === "case014_08_bait_reveal") {
    pos = [bucketX - 0.15, 1.48, 2.75];
    target = [bucketX - 0.08, 0.45, 0.05];
  } else if (isCase14 && shot.shotType === "insert_prop" && cinematicScene === "case014_03_deduction_glare") {
    pos = [0.05, 1.52, 4.8];
    target = [-0.05, 1.02, 0.05];
  } else if (shot.shotType === "closeup" || shot.shotType === "extreme_closeup") {
    pos = [charFocusX * 0.72, 1.56, baseZ * 0.5];
    target = [charFocusX, 1.46, 0];
  } else if (shot.shotType === "insert_prop") {
    pos = [isPortrait ? 0.52 : 0.9, 1.48, baseZ * 0.62];
    target = [isPortrait ? 0.52 : 0.95, 1.15, -0.25];
  } else {
    pos = [isPortrait ? 0.0 : 0.15, 1.55, baseZ];
    target = [isPortrait ? 0.0 : 0.1, 1.15, 0];
  }

  if (shot.cameraPos3d) pos = [...shot.cameraPos3d];
  if (shot.target3d) target = [...shot.target3d];

  if (shot.pov === "low_angle" && !shot.cameraPos3d) pos[1] -= 0.45;
  if (shot.pov === "high_angle" && !shot.cameraPos3d) pos[1] += 0.65;

  const mode = shot.cameraMode ?? "2d";
  const ease =
    shot.easing === "linear"
      ? (x: number) => x
      : shot.easing === "spring"
        ? Easing.out(Easing.back(1.1))
        : Easing.inOut(Easing.cubic);

  const easedProgress = ease(Math.max(0, Math.min(1, progress)));
  let fov = shot.fov ?? (isPortrait ? 48 : 42);

  if (mode === "3d_spline" && shot.cameraWaypoints3d && shot.cameraWaypoints3d.length >= 2) {
    pos = sampleSplinePoint(shot.cameraWaypoints3d, easedProgress);
    if (shot.targetWaypoints3d && shot.targetWaypoints3d.length >= 2) {
      target = sampleSplinePoint(shot.targetWaypoints3d, easedProgress);
    } else if (shot.target3d && shot.targetEnd3d) {
      target = [
        interpolate(progress, [0, 1], [shot.target3d[0], shot.targetEnd3d[0]], { easing: ease }),
        interpolate(progress, [0, 1], [shot.target3d[1], shot.targetEnd3d[1]], { easing: ease }),
        interpolate(progress, [0, 1], [shot.target3d[2], shot.targetEnd3d[2]], { easing: ease }),
      ];
    }
    if (shot.fovWaypoints && shot.fovWaypoints.length >= 2) {
      fov = sampleScalarWaypoints(shot.fovWaypoints, easedProgress);
    } else if (shot.endFov !== undefined) {
      fov = interpolate(progress, [0, 1], [fov, shot.endFov], { easing: ease });
    }
  } else if (mode === "3d_path" && shot.cameraPos3d && shot.cameraEndPos3d) {
    pos = [
      interpolate(progress, [0, 1], [shot.cameraPos3d[0], shot.cameraEndPos3d[0]], { easing: ease }),
      interpolate(progress, [0, 1], [shot.cameraPos3d[1], shot.cameraEndPos3d[1]], { easing: ease }),
      interpolate(progress, [0, 1], [shot.cameraPos3d[2], shot.cameraEndPos3d[2]], { easing: ease }),
    ];
    if (shot.target3d && shot.targetEnd3d) {
      target = [
        interpolate(progress, [0, 1], [shot.target3d[0], shot.targetEnd3d[0]], { easing: ease }),
        interpolate(progress, [0, 1], [shot.target3d[1], shot.targetEnd3d[1]], { easing: ease }),
        interpolate(progress, [0, 1], [shot.target3d[2], shot.targetEnd3d[2]], { easing: ease }),
      ];
    }
    if (shot.endFov !== undefined) {
      fov = interpolate(progress, [0, 1], [fov, shot.endFov], { easing: ease });
    }
  } else if (mode === "3d_orbit") {
    const swing = isPortrait ? 0.32 : 0.44;
    const angle = interpolate(progress, [0, 1], [-swing, swing], { easing: ease });
    const radius = Math.hypot(pos[0] - target[0], pos[2] - target[2]);
    pos = [target[0] + Math.sin(angle) * radius, pos[1], target[2] + Math.cos(angle) * radius];
  } else if (mode === "3d_dolly" || shot.movement === "push_in") {
    pos[2] = interpolate(progress, [0, 1], [pos[2] + 0.55, Math.max(1.8, pos[2] - 0.55)]);
  } else if (mode === "3d_truck" || shot.movement === "pan_track") {
    pos[0] += interpolate(progress, [0, 1], [-0.45, 0.45]);
  } else if (mode === "3d_crane" || shot.movement === "tilt_up") {
    pos[1] += interpolate(progress, [0, 1], [-0.35, 0.45]);
  }

  const hh = typeof shot.handheld === "number" ? shot.handheld : shot.handheld ? 0.2 : 0;
  if (hh > 0) {
    pos[0] += noise2D("3dCamX", frame * 0.04, 0) * 0.08 * hh;
    pos[1] += noise2D("3dCamY", 0, frame * 0.04) * 0.06 * hh;
  }

  if (shot.shakeOnSfx && progress < 0.35) {
    const decay = 1 - progress / 0.35;
    pos[0] += noise2D("3dShakeX", frame * 0.45, 3) * 0.14 * decay;
    pos[1] += noise2D("3dShakeY", 7, frame * 0.45) * 0.11 * decay;
  }

  return { pos, target, fov };
}

function evaluateCameraRigAtFrame(params: {
  shots?: CameraShot[];
  characters: BuiltScene["characters"];
  cinematicScene?: string;
  frame: number;
  totalFrames: number;
  fps: number;
  isPortrait: boolean;
}) {
  const { shots, characters, cinematicScene, frame, totalFrames, fps, isPortrait } = params;
  const list: CameraShot[] =
    shots && shots.length > 0
      ? shots
      : [
          {
            startAt: 0,
            // eslint-disable-next-line @remotion/non-pure-animation
            transition: "smooth",
            shotType: "wide",
            pov: "eye_level",
            focusTarget: "center",
            movement: "push_in",
            cameraMode: "3d_orbit",
            handheld: 0.15,
            shakeOnSfx: false,
            dofBlur: false,
          },
        ];

  let activeIdx = 0;
  for (let i = 0; i < list.length; i++) {
    if (frame >= getShotStartFrame(list[i], totalFrames, fps, i)) {
      activeIdx = i;
    }
  }
  const activeShot = list[activeIdx];
  const startF = getShotStartFrame(activeShot, totalFrames, fps, activeIdx);
  const endF = activeIdx + 1 < list.length ? getShotStartFrame(list[activeIdx + 1], totalFrames, fps, activeIdx + 1) : totalFrames;
  const span = Math.max(1, endF - startF);
  const progress = Math.min(1, Math.max(0, (frame - startF) / span));

  const targetChar =
    characters.find((c) => c.id === activeShot.focusTarget) ??
    (characters.length === 1 ? characters[0] : undefined);
  const focusWorldX = targetChar
    ? targetChar.pos3d?.[0] ?? resolveCharacterWorldX(targetChar.position.x, characters.length, isPortrait)
    : undefined;

  let { pos, target, fov } = resolveShotCameraPose({
    shot: activeShot,
    progress,
    isPortrait,
    frame,
    focusWorldX,
    cinematicScene,
  });

  const blendFrames = Math.round(fps * 0.45);
  if (activeIdx > 0 && activeShot.transition === "smooth" && frame - startF < blendFrames) {
    const prevShot = list[activeIdx - 1];
    const prevTargetChar =
      characters.find((c) => c.id === prevShot.focusTarget) ??
      (characters.length === 1 ? characters[0] : undefined);
    const prevFocusX = prevTargetChar
      ? prevTargetChar.pos3d?.[0] ?? resolveCharacterWorldX(prevTargetChar.position.x, characters.length, isPortrait)
      : undefined;
    const prevEnd = resolveShotCameraPose({
      shot: prevShot,
      progress: 1,
      isPortrait,
      frame: startF,
      focusWorldX: prevFocusX,
      cinematicScene,
    });
    const bt = interpolate(frame - startF, [0, blendFrames], [0, 1], {
      easing: Easing.inOut(Easing.cubic),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    pos = [
      prevEnd.pos[0] + (pos[0] - prevEnd.pos[0]) * bt,
      prevEnd.pos[1] + (pos[1] - prevEnd.pos[1]) * bt,
      prevEnd.pos[2] + (pos[2] - prevEnd.pos[2]) * bt,
    ];
    target = [
      prevEnd.target[0] + (target[0] - prevEnd.target[0]) * bt,
      prevEnd.target[1] + (target[1] - prevEnd.target[1]) * bt,
      prevEnd.target[2] + (target[2] - prevEnd.target[2]) * bt,
    ];
    fov = prevEnd.fov + (fov - prevEnd.fov) * bt;
  }

  return { pos, target, fov, activeShot };
}

const DeterministicCameraRig3D: React.FC<{
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
}> = ({ pos, target, fov }) => {
  const { camera } = useThree();

  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(target[0], target[1], target[2]);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, pos, target, fov]);

  return null;
};

/**
 * Deterministic Three.js 3D Stage rendered inside Remotion via @remotion/three.
 * Supports 3d_spline fly-throughs, Blender GLB props, toon outlines, instanced particles, and Bloom post-FX.
 */
export const ThreeStage: React.FC<ThreeStageProps> = ({
  scene,
  frame,
  fps,
  width,
  height,
  mouthOpen,
  skin,
}) => {
  const skinCfg = getSkinConfig(skin);
  const pal = skinCfg.background.palettes[scene.background];
  const isPortrait = height > width;
  const dur = Math.max(1, scene.durationInFrames);
  const isV2Diorama = Boolean(scene.cinematicScene?.startsWith("case014_v2_"));
  const isGoldenOutdoor =
    scene.cinematicScene === "3d_canyon_rail" ||
    scene.cinematicScene === "3d_golden_stage" ||
    (skinCfg.id === "rick_3d" &&
      !scene.cinematicScene?.startsWith("case014_") &&
      scene.background !== "night_sky" &&
      scene.background !== "bedroom_3am");

  const camCur = evaluateCameraRigAtFrame({
    shots: scene.cameraShots,
    characters: scene.characters,
    cinematicScene: scene.cinematicScene,
    frame,
    totalFrames: dur,
    fps,
    isPortrait,
  });

  const motionBlurFilter = useMemo(() => {
    const strength = camCur.activeShot.motionBlurStrength ?? 0;
    if (strength <= 0 || frame <= 0) return undefined;
    const camPrev = evaluateCameraRigAtFrame({
      shots: scene.cameraShots,
      characters: scene.characters,
      cinematicScene: scene.cinematicScene,
      frame: frame - 1,
      totalFrames: dur,
      fps,
      isPortrait,
    });
    const speed = Math.hypot(
      camCur.pos[0] - camPrev.pos[0],
      camCur.pos[1] - camPrev.pos[1],
      camCur.pos[2] - camPrev.pos[2],
    );
    if (speed < 0.14) return undefined;
    const blurPx = Math.min(3.5, (speed - 0.14) * 5.2 * strength);
    return blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px)` : undefined;
  }, [camCur, dur, fps, frame, isPortrait, scene.cameraShots, scene.characters, scene.cinematicScene]);

  const toonDefault = Boolean(skinCfg.character.toonOutline);
  const outlineColorDefault = skinCfg.character.outlineColor ?? "#0f172a";

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", filter: motionBlurFilter }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={[1, 2]}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: isGoldenOutdoor ? 1.08 : isV2Diorama ? 1.18 : 1.0,
        }}
      >
        <color
          attach="background"
          args={[isGoldenOutdoor ? "#7dd3fc" : isV2Diorama ? "#0c182e" : pal.top]}
        />
        <fog
          attach="fog"
          args={[
            isGoldenOutdoor ? "#fde68a" : isV2Diorama ? "#152b4f" : pal.mid,
            isGoldenOutdoor ? 24 : isV2Diorama ? 14 : 6,
            isGoldenOutdoor ? 85 : isV2Diorama ? 36 : 18,
          ]}
        />

        <DeterministicCameraRig3D pos={camCur.pos} target={camCur.target} fov={camCur.fov} />

        {isGoldenOutdoor ? (
          <>
            {/* 3-Layer Golden Hour Outdoor Lighting */}
            <hemisphereLight args={["#bae6fd", "#c2410c", 0.92]} />
            <directionalLight
              position={[14, 18, 12]}
              intensity={2.15}
              color="#fffbeb"
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-camera-near={1}
              shadow-camera-far={65}
              shadow-camera-left={-18}
              shadow-camera-right={18}
              shadow-camera-top={18}
              shadow-camera-bottom={-18}
              shadow-bias={-0.0005}
            />
            <directionalLight position={[-12, 8, -14]} intensity={0.75} color="#60a5fa" />
          </>
        ) : isV2Diorama ? (
          <>
            <hemisphereLight args={["#93c5fd", "#523c2c", 0.85]} />
            <directionalLight
              position={[-4.5, 7.5, 5.5]}
              intensity={1.45}
              color="#f8fafc"
              castShadow
              shadow-mapSize-width={1024}
              shadow-mapSize-height={1024}
            />
            <pointLight position={[-1.5, 3.2, -3.5]} intensity={2.4} distance={13} color="#60a5fa" />
            <pointLight position={[2.2, 2.8, 3.0]} intensity={1.2} distance={10} color="#fef3c7" />
          </>
        ) : (
          <>
            <ambientLight
              intensity={
                scene.cinematicScene === "case014_07_cctv_twist" || scene.cinematicScene === "case014_08_bait_reveal"
                  ? 0.85
                  : 0.68
              }
            />
            <directionalLight
              position={[3.5, 6.5, 4.5]}
              intensity={1.7}
              castShadow
              shadow-mapSize-width={1024}
              shadow-mapSize-height={1024}
            />
            <pointLight position={[-3.2, 2.8, -2.5]} intensity={1.1} color="#facc15" />
            <pointLight
              position={[2.8, 2.2, 2.4]}
              intensity={0.85}
              color={scene.cinematicScene?.startsWith("case014_") ? "#f59e0b" : "#38bdf8"}
            />

            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
              <planeGeometry args={[28, 28]} />
              <meshStandardMaterial color={pal.floorTop} roughness={0.78} metalness={0.1} />
            </mesh>
            <gridHelper args={[20, 24, pal.floorLine, pal.bottom]} position={[0, 0.004, 0]} />
          </>
        )}

        {/* 3D Stickman Characters */}
        {scene.characters.map((char, idx) => {
          const evaluated = evaluateCharacterAtFrame({
            actions: char.actions,
            actionCues: char.actionCues,
            frameInScene: frame,
            durationInFrames: dur,
            fps,
            targetPosition: char.position,
            defaultFacing: char.facing,
            startXOverride: char.startXOverride,
          });
          const worldPos: [number, number, number] = char.pos3d
            ? [...char.pos3d]
            : [resolveCharacterWorldX(evaluated.x, scene.characters.length, isPortrait), 0, idx * 0.25];
          const isSpeaking =
            scene.speaker === char.id ||
            (scene.speaker === "narrator" && (scene.characters.length === 1 || char.id === "lidi"));
          const glassesReflectRed =
            (scene.cinematicScene === "case014_03_deduction_glare" ||
              scene.cinematicScene === "case014_v2_deduction") &&
            char.id === "darman" &&
            frame / dur > 0.62
              ? Math.min(1, (frame / dur - 0.62) / 0.14)
              : 0;

          return (
            <Stickman3D
              key={char.id}
              pose={evaluated.pose}
              position={worldPos}
              facing={evaluated.facing}
              yaw3d={char.yaw3d}
              scale={char.scale}
              outfitColor={char.outfit_color || skinCfg.character.outfitColorOverride}
              limbColor="#1e293b"
              headColor={skinCfg.character.headFillColor}
              hat={evaluated.hat ?? char.hat ?? skinCfg.character.defaultHat}
              handProp={char.hand_prop ?? skinCfg.character.optionalHandProp}
              handPropItem={char.hand_prop_item}
              handPropLabel={char.hand_prop_label}
              glasses={char.glasses ?? char.id === "darman"}
              glassesReflectRed={glassesReflectRed}
              trenchCoat={char.trench_coat ?? char.id === "kael"}
              toonOutline={char.toon_outline ?? toonDefault}
              outlineColor={char.outline_color ?? outlineColorDefault}
              hairStyle={char.hair_style}
              hairColor={char.hair_color}
              mustache={char.mustache}
              neckwear={char.neckwear}
              neckwearColor={char.neckwear_color}
              pocketWatch={char.pocket_watch}
              vestButtons={char.vest_buttons}
              faceTint={char.face_tint}
              angerSteam={char.anger_steam}
              sweatDrops={char.sweat_drops}
              mouthStyle={char.mouth_style}
              wink={char.wink}
              eyeLook={char.eye_look}
              activeAction={evaluated.activeAction}
              mouthOpen={isSpeaking ? mouthOpen : 0}
              expression={evaluated.expression ?? "neutral"}
              frame={frame}
              fps={fps}
            />
          );
        })}

        {/* 3D Diorama Props */}
        <DioramaProps3D
          cinematicScene={scene.cinematicScene}
          frame={frame}
          fps={fps}
          isPortrait={isPortrait}
          visualCues={scene.visualCues}
        />

        {/* Blender GLB Props placed via JSON */}
        {scene.glbProps?.map((gProp, idx) => (
          <GlbAssetLoader
            key={`${gProp.path}-${idx}`}
            publicPath={gProp.path}
            position={gProp.position}
            rotation={gProp.rotation}
            scale={gProp.scale}
            normalizeHeight={gProp.normalizeHeight}
            anchorBottom={gProp.anchorBottom}
            toonOutline={gProp.toonOutline}
            outlineColor={gProp.outlineColor}
            outlineThickness={gProp.outlineThickness}
          />
        ))}

        {/* Deterministic 3D Instanced Particles */}
        {scene.particles3d && scene.particles3d.length > 0 && (
          <Particles3D emitters={scene.particles3d} frame={frame} fps={fps} totalFrames={dur} />
        )}

        {/* Deterministic Post-FX (Bloom / Vignette) */}
        <PostEffects3D config={scene.postFx} />
      </ThreeCanvas>
    </div>
  );
};
