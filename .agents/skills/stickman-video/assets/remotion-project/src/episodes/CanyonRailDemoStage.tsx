import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Easing, interpolate } from "remotion";
import * as THREE from "three";
import { Character25D } from "../components/three/Character25D";
import { GlbAssetLoader } from "../components/three/DioramaProps3D";
import { PostEffects3D } from "../components/three/PostEffects3D";
import {
  CanyonTerrain360,
  FieldWorkstation3D,
  RailTrack3D,
  SkyDome360,
  SoftSmokePlume3D,
  TelegraphLine3D,
} from "../components/three/world360/World360Kit";
import type { EpisodeStageProps } from "./types";

function evaluateCanyonDemoCamera(globalSec: number, scene2StartSec: number): {
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
  radialBlur: number;
} {
  // Act 1 (0 -> scene2StartSec): Full 360-degree orbit around engineer & rail gap!
  if (globalSec < scene2StartSec) {
    const t = Math.max(0, Math.min(1, globalSec / Math.max(0.5, scene2StartSec)));
    const eased = Easing.inOut(Easing.cubic)(t);
    const angle = -0.18 + eased * Math.PI * 2.0; // Full 360-degree sweep!
    const radius = interpolate(t, [0, 0.5, 1], [3.65, 4.55, 3.65]);
    const camY = interpolate(t, [0, 0.35, 0.5, 0.7, 1], [1.16, 2.25, 2.55, 1.95, 1.32]);
    const centerX = -0.35;
    const centerZ = 1.25;
    const pos: [number, number, number] = [
      centerX + Math.sin(angle) * radius,
      camY,
      centerZ + Math.cos(angle) * radius,
    ];
    const target: [number, number, number] = [
      interpolate(t, [0, 0.25, 0.75, 1], [-0.42, -0.25, -0.32, -0.32]),
      interpolate(t, [0, 0.5, 1], [0.96, 1.08, 1.05]),
      interpolate(t, [0, 0.25, 0.75, 1], [0.65, 1.25, 1.15, 0.7]),
    ];
    // Peak radial speed blur during fast mid-orbit swing
    const radialBlur = Math.sin(t * Math.PI) * 0.65;
    return { pos, target, fov: 54, radialBlur };
  }

  // Act 2 (scene2StartSec -> end): Fast swoop + low-angle push-in on purple-flushing Boss
  const s2Local = globalSec - scene2StartSec;
  const swoopT = Math.min(1, s2Local / 0.85);
  const swoopEase = Easing.out(Easing.cubic)(swoopT);

  if (s2Local < 0.85) {
    const pos: [number, number, number] = [
      interpolate(swoopEase, [0, 1], [-0.95, 0.16]),
      interpolate(swoopEase, [0, 1], [1.32, 1.32]),
      interpolate(swoopEase, [0, 1], [4.75, 4.45]),
    ];
    const target: [number, number, number] = [
      interpolate(swoopEase, [0, 1], [-0.42, 0.45]),
      interpolate(swoopEase, [0, 1], [1.05, 1.22]),
      interpolate(swoopEase, [0, 1], [0.85, 1.45]),
    ];
    return {
      pos,
      target,
      fov: interpolate(swoopEase, [0, 1], [54, 52]),
      radialBlur: (1 - swoopEase) * 1.15,
    };
  }

  const pushT = Math.min(1, (s2Local - 0.85) / 2.6);
  const pos: [number, number, number] = [
    interpolate(pushT, [0, 1], [0.16, 0.36]),
    interpolate(pushT, [0, 1], [1.32, 1.35]),
    interpolate(pushT, [0, 1], [4.45, 4.28]),
  ];
  const target: [number, number, number] = [
    interpolate(pushT, [0, 1], [0.45, 0.56]),
    interpolate(pushT, [0, 1], [1.22, 1.24]),
    1.45,
  ];
  return { pos, target, fov: 52, radialBlur: 0 };
}

const CameraDriver: React.FC<{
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
  }, [camera, fov, pos, target]);
  return null;
};

/**
 * Reference-grade 360-degree continuous 3D canyon railway stage with 2D Character25D sprites,
 * Blender GLB hero architecture (tunnel, arch bridge, steam locomotive), cobblestone ballast,
 * thermal I-beam rails, soft alpha-blended smoke plumes, and optical radial speed blur.
 */
export const CanyonRailDemoStage: React.FC<EpisodeStageProps> = ({
  globalFrame,
  globalSec,
  fps,
  activeSceneIdx,
  localSec,
  mouthOpen,
  sceneStarts,
}) => {
  const scene2StartSec = (sceneStarts[1] ?? Math.round(fps * 3.5)) / Math.max(1, fps);
  const cam = evaluateCanyonDemoCamera(globalSec, scene2StartSec);

  const locoZ =
    activeSceneIdx === 0
      ? interpolate(globalSec, [0, scene2StartSec], [-11.8, -3.9], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : -4.4;

  const isBossScene = activeSceneIdx >= 1;
  const angerLevel = isBossScene
    ? interpolate(localSec, [0.4, 1.5], [0.05, 0.74], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;
  const heatRatio = isBossScene
    ? interpolate(localSec, [0, 2.2], [0.15, 0.85], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  return (
    <>
      <color attach="background" args={["#3b82f6"]} />
      <fog attach="fog" args={["#fed7aa", 32, 118]} />

      <CameraDriver pos={cam.pos} target={cam.target} fov={cam.fov} />

      {/* Warm Golden Hour 3-Layer Lighting */}
      <hemisphereLight args={["#bae6fd", "#c2410c", 0.95]} />
      <directionalLight
        position={[18, 22, 14]}
        intensity={2.2}
        color="#fffbeb"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={85}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-14, 10, -16]} intensity={0.8} color="#60a5fa" />

      {/* Full 360 Sky, Terrain, Telegraph Poles, Pebble Ballast & I-Beam Rails */}
      <SkyDome360 sunPos={[18, 22, -48]} />
      <CanyonTerrain360 canyonHalfWidth={11.0} />
      <RailTrack3D
        startZ={-18}
        endZ={28}
        gapZ={1.4}
        gapWidth={0.14}
        heatRatio={heatRatio}
      />
      <RailTrack3D
        startZ={28}
        endZ={52}
        gapZ={null}
        heatRatio={heatRatio}
        showBridgeDeck={true}
      />
      <TelegraphLine3D x={3.6} zList={[-14, -4, 6, 16, 26]} />
      <FieldWorkstation3D position={[-2.6, 0, 1.6]} month="MAY" caliperGap={0.16} />

      {/* Blender 5.3 Hero GLBs */}
      <GlbAssetLoader
        publicPath="models/tunnel_portal.glb"
        position={[0, 0, -15.5]}
        scale={1.55}
        anchorBottom={true}
      />
      <GlbAssetLoader
        publicPath="models/arch_bridge.glb"
        position={[0, 0.05, 39.5]}
        scale={1.05}
        anchorBottom={false}
      />
      <GlbAssetLoader
        publicPath="models/steam_locomotive.glb"
        position={[0, 0.28, locoZ]}
        normalizeHeight={2.5}
        anchorBottom={true}
        toonOutline={true}
        outlineThickness={1.03}
      />

      {/* Soft Feathered Smoke Plume rising from Locomotive Smokestack */}
      <SoftSmokePlume3D
        position={[0, 2.88, locoZ + 1.15]}
        frame={globalFrame}
        fps={fps}
        variant="black_smoke"
        scale={1.25}
        wind={[0.5, 2.5, -1.6]}
      />

      {/* True 2D-in-3D Billboard Characters */}
      <Character25D
        preset="engineer"
        position={[-0.95, 0.06, 1.45]}
        scale={0.96}
        billboard={true}
        lookAtCameraPos={cam.pos}
        stance={isBossScene ? "shrug" : "crouch_saw"}
        eyeStyle={isBossScene ? "calm_half" : "squint_happy"}
        mouthStyle={isBossScene ? "smug" : "smile"}
        mouthOpen={activeSceneIdx === 0 ? mouthOpen : 0}
        frame={globalFrame}
        fps={fps}
      />

      {isBossScene && (
        <Character25D
          preset="boss_gold"
          position={[0.76, 0.06, 1.55]}
          scale={0.98}
          flipX={true}
          billboard={true}
          lookAtCameraPos={cam.pos}
          stance="point_angry"
          eyeStyle={angerLevel > 0.3 ? "angry" : "calm_half"}
          mouthStyle={angerLevel > 0.35 ? "grit_anger" : "frown"}
          mouthOpen={mouthOpen}
          angerLevel={angerLevel}
          angerSteam={angerLevel > 0.45}
          frame={globalFrame}
          fps={fps}
        />
      )}

      {/* Bloom + Radial Speed Blur */}
      <PostEffects3D
        config={{
          bloom: true,
          bloomIntensity: 0.48,
          bloomThreshold: 0.88,
          vignette: false,
          motionBlur: true,
        }}
        radialBlurStrength={cam.radialBlur}
      />
    </>
  );
};
