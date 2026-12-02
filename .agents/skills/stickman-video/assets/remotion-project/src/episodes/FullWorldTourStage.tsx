import React, { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { interpolate } from "remotion";
import * as THREE from "three";
import { Character25D } from "../components/three/Character25D";
import { GlbAssetLoader } from "../components/three/DioramaProps3D";
import { PostEffects3D } from "../components/three/PostEffects3D";
import {
  Atmosphere360Extras,
  CanyonRiverWater3D,
  DesertDetails360,
  FieldWorkstationDetailed3D,
  RailTrackSystemFull,
  TerrainHeightfield360,
} from "../components/three/world360/World360FullComponents";
import { SkyDome360, SoftSmokePlume3D, TelegraphLine3D } from "../components/three/world360/World360Kit";
import type { EpisodeStageProps } from "./types";

interface TourWaypoint {
  t: number;
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
  blur: number;
}

const TOUR_WAYPOINTS: TourWaypoint[] = [
  { t: 0.0, pos: [-0.12, 0.98, 5.4], target: [-0.08, 0.72, 1.4], fov: 52, blur: 0.0 },
  { t: 0.06, pos: [-1.55, 1.38, 4.1], target: [-0.05, 1.05, 1.4], fov: 52, blur: 0.0 },
  { t: 0.12, pos: [-2.15, 1.45, -1.2], target: [0.2, 1.1, 1.45], fov: 50, blur: 0.12 },
  { t: 0.18, pos: [8.4, 3.15, 3.2], target: [5.6, 3.2, 11.0], fov: 54, blur: 0.3 },
  { t: 0.24, pos: [10.5, 5.4, 14.5], target: [2.5, 2.2, 6.0], fov: 54, blur: 0.08 },
  { t: 0.29, pos: [1.5, 6.8, 4.0], target: [-3.0, 1.5, 1.5], fov: 54, blur: 0.65 },
  { t: 0.35, pos: [-2.6, 3.2, 13.8], target: [-5.6, 1.2, 4.5], fov: 52, blur: 0.0 },
  { t: 0.41, pos: [-4.4, 2.35, -8.5], target: [0.0, 1.75, -10.5], fov: 52, blur: 0.1 },
  { t: 0.47, pos: [-10.5, 16.5, -16.5], target: [0.0, 10.0, -29.5], fov: 56, blur: 0.9 },
  { t: 0.52, pos: [-11.5, 13.5, -46.5], target: [0.0, 4.2, -40.0], fov: 56, blur: 0.6 },
  { t: 0.57, pos: [-3.6, 4.0, -64.0], target: [0.0, 2.8, -43.5], fov: 54, blur: 0.0 },
  { t: 0.61, pos: [0.0, 2.35, -48.5], target: [0.0, 2.25, -29.5], fov: 58, blur: 0.45 },
  { t: 0.65, pos: [0.0, 2.35, -30.5], target: [0.0, 2.2, -14.0], fov: 60, blur: 0.85 },
  { t: 0.69, pos: [0.0, 2.4, -12.5], target: [0.0, 1.6, 10.0], fov: 54, blur: 0.65 },
  { t: 0.73, pos: [10.2, 2.6, 20.5], target: [1.5, -3.5, 39.0], fov: 54, blur: 0.35 },
  { t: 0.77, pos: [12.5, -5.8, 39.2], target: [-6.0, -3.4, 39.0], fov: 56, blur: 0.1 },
  { t: 0.81, pos: [-9.8, -2.2, 41.5], target: [0.0, 0.8, 39.0], fov: 54, blur: 0.3 },
  { t: 0.85, pos: [2.2, 3.1, 57.5], target: [1.8, 2.8, 76.0], fov: 54, blur: 0.72 },
  { t: 0.88, pos: [2.8, 2.95, 67.5], target: [-2.2, 1.35, 76.5], fov: 56, blur: 0.2 },
  { t: 0.91, pos: [8.0, 6.8, 106.0], target: [0.0, 2.8, 78.0], fov: 56, blur: 0.0 },
  // 4-Quadrant High-Altitude Full 360 Crown Panorama (South-West -> North-West -> North-East -> South-East)
  { t: 0.935, pos: [-48.0, 27.5, 28.0], target: [0.0, 3.5, 14.0], fov: 60, blur: 0.35 },
  { t: 0.96, pos: [-38.0, 29.0, -52.0], target: [0.0, 3.5, 6.0], fov: 60, blur: 0.35 },
  { t: 0.982, pos: [48.0, 29.0, -40.0], target: [0.0, 3.5, 12.0], fov: 60, blur: 0.35 },
  { t: 1.0, pos: [26.0, 24.0, 56.0], target: [0.0, 3.0, 10.0], fov: 58, blur: 0.0 },
];

const TOUR_T_MARKS = TOUR_WAYPOINTS.map((w) => w.t);
const TOUR_FOVS = TOUR_WAYPOINTS.map((w) => w.fov);
const TOUR_BLURS = TOUR_WAYPOINTS.map((w) => w.blur);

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
 * Full 300x300m Multi-Zone 360 Canyon Railway World Tour.
 * Seamless CatmullRom spline touring Center Worksite, East Water Tower, West Work Camp & Express Coach,
 * Over-Mountain Flyover to North Valley, Illuminated Through-Tunnel Interior, Gorge River Under Arch Bridge,
 * Grand Union Terminal + Frontier Town Plaza, and a Full 4-Quadrant Aerial 360 Crown Panorama.
 */
export const FullWorldTourStage: React.FC<EpisodeStageProps> = ({
  globalFrame,
  totalFrames,
  fps,
  mouthOpen,
}) => {
  const progress = Math.max(0, Math.min(1, globalFrame / Math.max(1, totalFrames - 1)));
  const sec = globalFrame / Math.max(1, fps);

  const { posCurve, targetCurve } = useMemo(() => {
    const pPts = TOUR_WAYPOINTS.map((w) => new THREE.Vector3(...w.pos));
    const tPts = TOUR_WAYPOINTS.map((w) => new THREE.Vector3(...w.target));
    return {
      posCurve: new THREE.CatmullRomCurve3(pPts, false, "catmullrom", 0.38),
      targetCurve: new THREE.CatmullRomCurve3(tPts, false, "catmullrom", 0.38),
    };
  }, []);

  // Re-map normalized timeline progress onto uniform curve parameterization by piecewise segments
  const { camPos, camTarget, fov, radialBlur } = useMemo(() => {
    let segIdx = 0;
    for (let i = 0; i < TOUR_T_MARKS.length - 1; i++) {
      if (progress >= TOUR_T_MARKS[i] && progress <= TOUR_T_MARKS[i + 1]) {
        segIdx = i;
        break;
      }
    }
    const t0 = TOUR_T_MARKS[segIdx];
    const t1 = TOUR_T_MARKS[Math.min(TOUR_T_MARKS.length - 1, segIdx + 1)];
    const localU = t1 > t0 ? (progress - t0) / (t1 - t0) : 0;
    const curveU = Math.max(0, Math.min(1, (segIdx + localU) / (TOUR_WAYPOINTS.length - 1)));

    const pVec = posCurve.getPoint(curveU);
    const tVec = targetCurve.getPoint(curveU);
    const curFov = interpolate(progress, TOUR_T_MARKS, TOUR_FOVS, {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const curBlur = interpolate(progress, TOUR_T_MARKS, TOUR_BLURS, {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    return {
      camPos: [pVec.x, pVec.y, pVec.z] as [number, number, number],
      camTarget: [tVec.x, tVec.y, tVec.z] as [number, number, number],
      fov: curFov,
      radialBlur: curBlur,
    };
  }, [posCurve, progress, targetCurve]);

  // Deterministic lighting & fog adaptation when inside mountain_tunnel_through (z = -43.5..-15.5, y < 6)
  const inTunnelDepth =
    camPos[2] > -43.8 && camPos[2] < -15.2 && camPos[1] < 5.8
      ? Math.sin(((camPos[2] + 43.8) / 28.6) * Math.PI)
      : 0;
  const hemiIntensity = interpolate(inTunnelDepth, [0, 1], [0.98, 0.25]);
  const sunIntensity = interpolate(inTunnelDepth, [0, 1], [2.2, 0.35]);
  const fogColor = useMemo(() => {
    const c = new THREE.Color("#fed7aa");
    c.lerp(new THREE.Color("#1c1917"), inTunnelDepth * 0.85);
    return `#${c.getHexString()}`;
  }, [inTunnelDepth]);
  const fogNear = interpolate(inTunnelDepth, [0, 1], [48, 12]);
  const fogFar = interpolate(inTunnelDepth, [0, 1], [235, 65]);

  // Deterministic Moving Train Story Arc:
  // 0..0.46: parked near South tunnel mouth / worksite (-5.5..-4.6) while West side inspects coach interior
  // 0.46..0.72: rolls forward ahead of tunnel exit (+18m)
  // 0.72..0.88: crosses Arch Bridge during Gorge dive (+18..+81m) and arrives at Station Platform 1 (+81m)
  const locoZ = interpolate(progress, [0, 0.44, 0.68, 0.87, 1.0], [-5.4, -4.6, 22.0, 86.0, 86.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const coachZ = locoZ - 7.8;

  const bossAnger = interpolate(progress, [0.04, 0.14, 0.35], [0.05, 0.74, 0.74], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Two moving warm lantern pointLights inside tunnel bore (keeps WebGL shader uniforms compact under ANGLE)
  const tunnelLightZ1 = Math.max(-42, Math.min(-17, camPos[2] - 3.5));
  const tunnelLightZ2 = Math.max(-42, Math.min(-17, camPos[2] + 3.5));

  return (
    <>
      <color attach="background" args={["#3b82f6"]} />
      <fog attach="fog" args={[fogColor, fogNear, fogFar]} />

      <CameraDriver pos={camPos} target={camTarget} fov={fov} />

      {/* Warm Golden Hour Sky + Directional Sun + Tunnel Adaptation */}
      <hemisphereLight args={["#bae6fd", "#c2410c", hemiIntensity]} />
      <directionalLight
        position={[24, 34, 22]}
        intensity={sunIntensity}
        color="#fffbeb"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={135}
        shadow-camera-left={-38}
        shadow-camera-right={38}
        shadow-camera-top={38}
        shadow-camera-bottom={-38}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-22, 16, -24]} intensity={0.75} color="#60a5fa" />

      {/* 2 Compact Tunnel Lantern PointLights (bright & zero ANGLE shader overflow) */}
      <pointLight
        position={[0, 2.75, tunnelLightZ1]}
        color="#fbbf24"
        intensity={2.4 + Math.sin(sec * 9) * 0.25}
        distance={14}
        decay={1.6}
      />
      <pointLight
        position={[0, 2.75, tunnelLightZ2]}
        color="#fbbf24"
        intensity={2.4 + Math.cos(sec * 9) * 0.25}
        distance={14}
        decay={1.6}
      />

      {/* 360 Equirectangular Sky + Clouds + Bird Flock + Dust Motes */}
      <SkyDome360 sunPos={[24, 32, -62]} />
      <Atmosphere360Extras frame={globalFrame} fps={fps} />

      {/* Continuous 300x300m Canyon Terrain + Flowing River Gorge Water + Desert Flora */}
      <TerrainHeightfield360 />
      <CanyonRiverWater3D frame={globalFrame} fps={fps} />
      <DesertDetails360 />

      {/* Full Precision Permanent Way (North Valley -> Tunnel -> Gap -> Bridge -> Siding -> Station) */}
      <RailTrackSystemFull gapZ={1.4} gapWidth={0.16} heatRatio={0} />
      <TelegraphLine3D x={3.8} zList={[-72, -56, -12, 0, 12, 24, 54, 66, 84]} />

      {/* Upgraded Detailed X-Frame Timber Field Workstation */}
      <FieldWorkstationDetailed3D position={[-2.6, 0, 1.6]} month="MAY" caliperGap={0.16} heatRatio={0.42} />

      {/* === 10 BLENDER 5.3 HERO GLBs === */}
      {/* North Through-Mountain Tunnel */}
      <GlbAssetLoader publicPath="models/mountain_tunnel_through.glb" position={[0, 0, -29.5]} anchorBottom={false} />

      {/* Moving Steam Locomotive + See-Through Passenger Coach */}
      <GlbAssetLoader
        publicPath="models/steam_locomotive.glb"
        position={[0, 0.29, locoZ]}
        anchorBottom={false}
        toonOutline={true}
        outlineThickness={1.02}
      />
      <GlbAssetLoader
        publicPath="models/passenger_coach.glb"
        position={[0, 0.29, coachZ]}
        anchorBottom={false}
      />

      {/* Locomotive Smoke Plume */}
      <SoftSmokePlume3D
        position={[0, 3.35, locoZ + 1.85]}
        frame={globalFrame}
        fps={fps}
        variant="black_smoke"
        scale={1.35}
        wind={[0.4, 2.6, -1.8]}
      />

      {/* West Rail Work Camp */}
      <GlbAssetLoader publicPath="models/rail_work_camp.glb" position={[-5.8, 0, 4.5]} anchorBottom={false} />

      {/* East Water Tower & Trackside Semaphores */}
      <GlbAssetLoader publicPath="models/water_tower.glb" position={[5.6, 0, 11.0]} anchorBottom={false} />
      <GlbAssetLoader publicPath="models/semaphore_signal.glb" position={[2.85, 0, 23.5]} anchorBottom={false} />
      <GlbAssetLoader publicPath="models/semaphore_signal.glb" position={[2.95, 0, 54.0]} anchorBottom={false} />

      {/* South Gorge Arch Bridge + Rim Construction Crane */}
      <GlbAssetLoader publicPath="models/arch_bridge.glb" position={[0, 0.04, 39.0]} anchorBottom={false} />
      <GlbAssetLoader publicPath="models/canyon_crane.glb" position={[6.2, 0, 26.2]} anchorBottom={false} />

      {/* South Grand Union Terminal + 4 Frontier Town Blocks & Wagon */}
      <GlbAssetLoader publicPath="models/station_terminal.glb" position={[0, 0, 79.0]} anchorBottom={false} />
      <GlbAssetLoader publicPath="models/frontier_town_blocks.glb" position={[0, 0, 79.0]} anchorBottom={false} />

      {/* === 8 LIVING 2D-IN-3D CARTOON CHARACTERS === */}
      {/* Worksite Engineer & Boss */}
      <Character25D
        preset="engineer"
        position={[-0.95, 0.06, 1.45]}
        scale={0.96}
        billboard={true}
        lookAtCameraPos={camPos}
        stance="crouch_saw"
        eyeStyle="squint_happy"
        mouthStyle="smile"
        mouthOpen={mouthOpen}
        frame={globalFrame}
        fps={fps}
      />
      <Character25D
        preset="boss_gold"
        position={[0.8, 0.06, 1.55]}
        scale={0.98}
        flipX={true}
        billboard={true}
        lookAtCameraPos={camPos}
        stance="point_angry"
        eyeStyle={bossAnger > 0.35 ? "angry" : "calm_half"}
        mouthStyle={bossAnger > 0.35 ? "grit_anger" : "frown"}
        mouthOpen={mouthOpen}
        angerLevel={bossAnger}
        angerSteam={bossAnger > 0.45}
        frame={globalFrame}
        fps={fps}
      />

      {/* West Camp Resting Worker */}
      <Character25D
        preset="citizen"
        outfitColor="#b45309"
        position={[-5.1, 0.02, 5.2]}
        scale={0.94}
        billboard={true}
        lookAtCameraPos={camPos}
        stance="hold_teacup"
        eyeStyle="squint_happy"
        mouthStyle="smile"
        frame={globalFrame}
        fps={fps}
      />

      {/* South Stationmaster & 4 Waiting Passengers */}
      <Character25D
        preset="rival_captain"
        position={[-2.35, 0.46, 73.5]}
        scale={0.98}
        billboard={true}
        lookAtCameraPos={camPos}
        stance="hold_sign"
        propLabel="ALL ABOARD!"
        eyeStyle="open_dots"
        mouthStyle="smile"
        frame={globalFrame}
        fps={fps}
      />
      <Character25D
        preset="citizen"
        outfitColor="#1e40af"
        position={[-2.85, 0.46, 77.2]}
        scale={0.94}
        billboard={true}
        lookAtCameraPos={camPos}
        stance="hold_newspaper"
        propLabel="MESA EXPRESS!"
        eyeStyle="calm_half"
        frame={globalFrame}
        fps={fps}
      />
      <Character25D
        preset="citizen"
        outfitColor="#991b1b"
        position={[-2.95, 0.46, 82.8]}
        scale={0.92}
        billboard={true}
        lookAtCameraPos={camPos}
        stance="hold_money"
        eyeStyle="squint_happy"
        mouthStyle="grin_teeth"
        frame={globalFrame}
        fps={fps}
      />
      <Character25D
        preset="tycoon_tophat"
        position={[6.35, 0.46, 78.5]}
        scale={0.96}
        billboard={true}
        lookAtCameraPos={camPos}
        stance="stand"
        eyeStyle="calm_half"
        frame={globalFrame}
        fps={fps}
      />
      <Character25D
        preset="citizen"
        outfitColor="#3f6212"
        position={[6.5, 0.46, 84.5]}
        scale={0.9}
        billboard={true}
        lookAtCameraPos={camPos}
        stance="hold_teacup"
        eyeStyle="squint_happy"
        frame={globalFrame}
        fps={fps}
      />

      {/* Bloom + Deterministic Radial Optical Speed Blur */}
      <PostEffects3D
        config={{
          bloom: true,
          bloomIntensity: 0.48,
          bloomThreshold: 0.86,
          vignette: false,
          motionBlur: true,
        }}
        radialBlurStrength={radialBlur}
      />
    </>
  );
};
