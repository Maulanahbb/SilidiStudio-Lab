import React, { useMemo } from "react";
import { interpolate, spring } from "remotion";
import * as THREE from "three";
import type { BuiltVisualCue } from "../../types/scene";
import {
  getAsphaltTexture,
  getNightSkyTexture,
  getPorchTileTexture,
  getRoofTileTexture,
  getSoilTexture,
  getWallPlasterTexture,
  getWoodTexture,
} from "./ProceduralTextures";

interface Case14DioramaV2Props {
  cinematicScene: string;
  frame: number;
  fps: number;
  visualCues?: BuiltVisualCue[];
}

const ShrubCluster3D: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 1,
}) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.68, 0.28, 0.34]} />
      <meshStandardMaterial color="#78350f" roughness={0.78} />
    </mesh>
    {[
      [-0.18, 0.34, 0.02, 0.19, "#15803d"],
      [0.02, 0.41, -0.02, 0.23, "#166534"],
      [0.2, 0.33, 0.04, 0.18, "#22c55e"],
      [-0.06, 0.3, 0.08, 0.16, "#15803d"],
    ].map(([bx, by, bz, r, col], idx) => (
      <mesh key={idx} position={[bx as number, by as number, bz as number]} castShadow receiveShadow>
        <dodecahedronGeometry args={[r as number, 1]} />
        <meshStandardMaterial color={col as string} roughness={0.82} />
      </mesh>
    ))}
  </group>
);

/**
 * Persistent, cohesive 2-house 3D neighborhood diorama of Kompleks Merpati Blok B:
 * - Sky dome with gradient + glowing crescent moon + distant neighborhood silhouettes
 * - Paved asphalt street with curbs + warm sodium streetlamp
 * - Left: Raka's 2-story slate-blue house with glowing open window facing East (+X),
 *   pleated curtains, blue desk monitor, & exterior CCTV pointing across the street.
 * - Right: Pak Darman's warm cream-brick house with terracotta roof canopy, wooden pillars,
 *   front gate, shrubbery, warm amber porch lamp, empty terracotta pot, & hinged cyan bucket.
 */
export const Case14DioramaV2: React.FC<Case14DioramaV2Props> = ({
  cinematicScene,
  frame,
  fps,
  visualCues = [],
}) => {
  const sec = frame / Math.max(1, fps);
  const blink = 0.5 + 0.5 * Math.sin(sec * Math.PI * 3.6);
  const sway = Math.sin(sec * 2.1) * 0.045;

  const textures = useMemo(() => {
    return {
      sky: getNightSkyTexture(),
      asphalt: getAsphaltTexture(),
      porchTile: getPorchTileTexture(),
      darmanWall: getWallPlasterTexture("#d6c7b2", "#8b7a65", "darman"),
      rakaWall: getWallPlasterTexture("#2f4666", "#17253b", "raka"),
      wood: getWoodTexture(),
      roof: getRoofTileTexture(),
      soil: getSoilTexture(),
    };
  }, []);

  const isTwistCctv = cinematicScene === "case014_07_cctv_twist";
  const isBaitReveal = cinematicScene === "case014_08_bait_reveal";
  const warmMode = isTwistCctv || isBaitReveal || cinematicScene === "case014_09_case_closed";

  const cctvCue = visualCues.find((c) => c.visual.includes("cctv"));
  const cctvStart = cctvCue?.startSec ?? 1.8;
  const cctvPan = isTwistCctv
    ? interpolate(sec, [cctvStart, cctvStart + 0.85], [1.45, 1.68], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1.68;

  const lidAngle = isBaitReveal
    ? spring({
        frame: Math.max(0, frame - Math.round(fps * 0.45)),
        fps,
        config: { damping: 12, stiffness: 150 },
      }) * 1.9
    : 0;

  return (
    <group>
      {/* 1. Continuous Night Sky Dome + Glowing Moon */}
      <mesh position={[0, 2, -2]} scale={[-1, 1, 1]}>
        <sphereGeometry args={[28, 32, 20]} />
        <meshBasicMaterial map={textures.sky ?? undefined} color={textures.sky ? "#ffffff" : "#112240"} side={THREE.BackSide} />
      </mesh>
      <group position={[-3.8, 6.4, -15]}>
        <mesh>
          <sphereGeometry args={[0.95, 24, 24]} />
          <meshBasicMaterial color="#fef9c3" />
        </mesh>
        <mesh scale={1.55}>
          <sphereGeometry args={[0.95, 20, 20]} />
          <meshBasicMaterial color="#93c5fd" transparent opacity={0.14} />
        </mesh>
      </group>

      {/* Distant Neighborhood Horizon Houses & Trees */}
      <mesh position={[-1.2, -0.32, -5.5]} receiveShadow>
        <boxGeometry args={[28, 0.2, 20]} />
        <meshStandardMaterial color="#182232" roughness={0.92} />
      </mesh>
      {[
        [-5.2, 1.3, -8.5, 2.8, 2.8, 2.2, "#1c2b42"],
        [-0.8, 1.5, -9.2, 3.4, 3.2, 2.4, "#23334d"],
        [4.2, 1.2, -8.4, 3.0, 2.6, 2.2, "#1c2b42"],
      ].map(([hx, hy, hz, hw, hh, hd, hcol], i) => (
        <group key={i} position={[hx as number, hy as number, hz as number]}>
          <mesh>
            <boxGeometry args={[hw as number, hh as number, hd as number]} />
            <meshStandardMaterial color={hcol as string} roughness={0.9} />
          </mesh>
          <mesh position={[0, (hh as number) * 0.5 + 0.55, 0]} rotation={[0, Math.PI * 0.25, 0]}>
            <coneGeometry args={[(hw as number) * 0.78, 1.2, 4]} />
            <meshStandardMaterial color="#3b1d1a" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.2, (hd as number) * 0.5 + 0.02]}>
            <planeGeometry args={[0.45, 0.55]} />
            <meshBasicMaterial color={i === 1 ? "#facc15" : "#38bdf8"} transparent opacity={0.45} />
          </mesh>
        </group>
      ))}
      {[-3.0, 1.8, 6.2].map((tx, idx) => (
        <group key={idx} position={[tx, -0.2, -6.5]}>
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.14, 0.18, 1.6, 8]} />
            <meshStandardMaterial color="#2c1d13" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.85, 0]}>
            <dodecahedronGeometry args={[0.85, 1]} />
            <meshStandardMaterial color="#14532d" roughness={0.88} />
          </mesh>
        </group>
      ))}

      {/* 2. Kompleks Merpati Blok B Asphalt Road, Curbs & Streetlamp */}
      <mesh position={[-1.4, -0.22, 0.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[5.4, 14]} />
        <meshStandardMaterial
          map={textures.asphalt ?? undefined}
          color={textures.asphalt ? "#ffffff" : "#2b3545"}
          roughness={0.88}
        />
      </mesh>
      {/* Dashed center lane stripes */}
      {[-3.2, -1.6, 0.0, 1.6, 3.2].map((sz, idx) => (
        <mesh key={idx} position={[-1.65, -0.212, sz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.1, 0.85]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.7} />
        </mesh>
      ))}
      {/* Warm Streetlamp between the two houses (cleanly clear of moon silhouette) */}
      <group position={[-2.05, -0.22, -3.15]}>
        <mesh position={[0, 1.9, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.08, 3.8, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0.35, 3.75, 0]} rotation={[0, 0, -0.25]} castShadow>
          <cylinderGeometry args={[0.035, 0.04, 0.78, 10]} />
          <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0.68, 3.65, 0]}>
          <sphereGeometry args={[0.14, 16, 14]} />
          <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={2.1} />
        </mesh>
        <pointLight position={[0.68, 3.45, 0]} intensity={3.0} distance={8.5} color="#fbbf24" />
      </group>

      {/* =================================================================== */}
      {/* 3. RIGHT SIDE: PAK DARMAN'S HOUSE & PORCH (y_surface = 0.0)         */}
      {/* =================================================================== */}
      <group position={[0.65, 0, 0]}>
        {/* Porch Concrete Slab & Curbs (top surface cleanly at y = 0.0) */}
        <mesh position={[0.1, -0.11, -0.35]} receiveShadow>
          <boxGeometry args={[4.4, 0.22, 3.3]} />
          <meshStandardMaterial
            map={textures.porchTile ?? undefined}
            color={textures.porchTile ? "#ffffff" : "#9c8f80"}
            roughness={0.72}
          />
        </mesh>
        {/* Porch Stone Step Border */}
        <mesh position={[-2.14, -0.16, 0.1]} receiveShadow>
          <boxGeometry args={[0.18, 0.12, 2.4]} />
          <meshStandardMaterial color="#64748b" roughness={0.75} />
        </mesh>

        {/* Main Textured House Facade Wall */}
        <mesh position={[0.2, 1.75, -1.72]} castShadow receiveShadow>
          <boxGeometry args={[4.2, 3.5, 0.24]} />
          <meshStandardMaterial
            map={textures.darmanWall ?? undefined}
            color={textures.darmanWall ? "#ffffff" : "#d6c7b2"}
            roughness={0.78}
          />
        </mesh>
        {/* Terracotta Brick Base Skirting */}
        <mesh position={[0.2, 0.28, -1.58]} receiveShadow>
          <boxGeometry args={[4.22, 0.56, 0.06]} />
          <meshStandardMaterial color="#9a4b32" roughness={0.82} />
        </mesh>

        {/* Framed Wooden Front Door + Warm Glowing Transom Glass */}
        <group position={[0.45, 1.05, -1.57]}>
          <mesh position={[0, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.04, 2.15, 0.08]} />
            <meshStandardMaterial color="#451a03" roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.02, 0.03]} castShadow receiveShadow>
            <boxGeometry args={[0.9, 2.02, 0.06]} />
            <meshStandardMaterial
              map={textures.wood ?? undefined}
              color={textures.wood ? "#ffffff" : "#7c3f1d"}
              roughness={0.58}
            />
          </mesh>
          {/* Warm Frosted Glass Window in Door */}
          <mesh position={[0, 0.45, 0.065]}>
            <planeGeometry args={[0.52, 0.46]} />
            <meshStandardMaterial
              color="#fef3c7"
              emissive="#f59e0b"
              emissiveIntensity={warmMode ? 1.35 : 0.72}
            />
          </mesh>
          {/* Brass Doorknob */}
          <mesh position={[-0.32, -0.05, 0.085]}>
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshStandardMaterial color="#facc15" metalness={0.75} roughness={0.22} />
          </mesh>
        </group>

        {/* Warm Practical Porch Wall Sconce + Forward Warm Porch Canopy Fill Light */}
        <group position={[-0.42, 2.1, -1.52]}>
          <mesh castShadow>
            <boxGeometry args={[0.2, 0.26, 0.16]} />
            <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.04, 0.04]}>
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshStandardMaterial color="#fef9c3" emissive="#f59e0b" emissiveIntensity={warmMode ? 2.6 : 1.7} />
          </mesh>
          <pointLight
            position={[0.35, 0.45, 1.55]}
            intensity={warmMode ? 6.2 : 4.8}
            distance={8.0}
            color="#fff3c4"
          />
        </group>

        {/* Sloped Terracotta Porch Canopy Roof & Timber Pillars */}
        <mesh position={[0.1, 3.05, -0.55]} rotation={[0.26, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.5, 0.14, 2.75]} />
          <meshStandardMaterial
            map={textures.roof ?? undefined}
            color={textures.roof ? "#ffffff" : "#7f2d1d"}
            roughness={0.68}
          />
        </mesh>
        {/* White Fascia Trim Board */}
        <mesh position={[0.1, 2.68, 0.78]} castShadow>
          <boxGeometry args={[4.55, 0.16, 0.08]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.55} />
        </mesh>
        {/* Porch Front-Edge Columns (left pillar placed at North-front corner z=-0.45? No: keep front-South clear at z=0.95 so Window OTS line of sight is 100% unobstructed!) */}
        {[-1.85, 1.95].map((px, i) => (
          <group key={i} position={[px, 0, i === 0 ? 1.08 : 0.68]}>
            <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.22, 0.3, 0.22]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.7} />
            </mesh>
            <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.14, 2.4, 0.14]} />
              <meshStandardMaterial
                map={textures.wood ?? undefined}
                color={textures.wood ? "#ffffff" : "#78350f"}
                roughness={0.58}
              />
            </mesh>
          </group>
        ))}

        {/* Lush Shrubs along back corners + Open Side Fence (NEVER occluding the empty terracotta pot!) */}
        <group position={[1.4, 0, -1.1]}>
          <ShrubCluster3D position={[0.2, 0, -0.1]} scale={1.15} />
        </group>
        <group position={[-1.45, 0, -1.15]}>
          <ShrubCluster3D position={[0, 0, 0]} scale={0.95} />
        </group>
        <group position={[1.38, 0, 0.88]}>
          <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.15, 0.52, 0.07]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.54, 0]} castShadow>
            <boxGeometry args={[1.22, 0.07, 0.11]} />
            <meshStandardMaterial color="#15803d" roughness={0.65} />
          </mesh>
        </group>

        {/* Porch Wooden Bench on Far Right */}
        <group position={[1.38, 0, -0.95]}>
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.06, 0.4]} />
            <meshStandardMaterial color="#92400e" roughness={0.6} />
          </mesh>
          {[-0.38, 0.38].map((lx, idx) => (
            <mesh key={idx} position={[lx, 0.17, 0]} castShadow>
              <boxGeometry args={[0.07, 0.34, 0.34]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
          ))}
        </group>

        {/* Clue #1 Target: EMPTY Terracotta Pot aligned directly beneath Pak Darman's watering spout */}
        <group position={[-1.24, 0, 0.22]}>
          <mesh position={[0, 0.21, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.23, 0.15, 0.42, 24]} />
            <meshStandardMaterial color="#c2410c" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.40, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.26, 0.25, 0.08, 24]} />
            <meshStandardMaterial color="#ea580c" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.41, 0]} scale={[1, 0.32, 1]} receiveShadow>
            <sphereGeometry args={[0.215, 18, 12]} />
            <meshStandardMaterial
              map={textures.soil ?? undefined}
              color={textures.soil ? "#ffffff" : "#2c1d13"}
              roughness={0.82}
            />
          </mesh>
          {isBaitReveal &&
            [0, 1, 2].map((wIdx) => (
              <mesh
                key={wIdx}
                position={[-0.07 + wIdx * 0.07, 0.48, (wIdx - 1) * 0.04]}
                rotation={[0.4 + Math.sin(sec * 7.5 + wIdx) * 0.25, wIdx * 0.9, 0.6]}
              >
                <torusGeometry args={[0.04, 0.012, 8, 14, Math.PI * 1.25]} />
                <meshStandardMaterial color="#fb7185" roughness={0.35} />
              </mesh>
            ))}
        </group>

        {/* Clue #3: Hinged Cyan Bait Bucket next to Pak Darman (world X = 0.65 + 0.14 = +0.79) */}
        <group position={[0.14, 0, 0.22]}>
          <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.19, 0.15, 0.36, 22]} />
            <meshStandardMaterial color="#0284c7" roughness={0.32} metalness={0.16} />
          </mesh>
          <mesh position={[0, 0.34, 0]}>
            <cylinderGeometry args={[0.205, 0.205, 0.032, 22]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.25} />
          </mesh>
          {/* Fish Emblem */}
          <mesh position={[0, 0.18, 0.18]} scale={[1.2, 0.72, 0.2]}>
            <sphereGeometry args={[0.06, 14, 12]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.4} />
          </mesh>
          {/* Physically Hinged Lid Group (rotates around back rim z = -0.20, NEVER floats) */}
          <group position={[0, 0.365, -0.20]} rotation={[-lidAngle, 0, 0]}>
            <mesh position={[0, 0, 0.20]} castShadow>
              <cylinderGeometry args={[0.205, 0.205, 0.036, 22]} />
              <meshStandardMaterial color="#0369a1" roughness={0.35} />
            </mesh>
          </group>
          {lidAngle > 0.45 &&
            [0, 1, 2].map((idx) => (
              <mesh
                key={idx}
                position={[-0.05 + idx * 0.05, 0.38, (idx - 1) * 0.03]}
                rotation={[0.4 + Math.sin(sec * 7 + idx) * 0.25, idx, 0.3]}
              >
                <torusGeometry args={[0.036, 0.011, 8, 14, Math.PI * 1.25]} />
                <meshStandardMaterial color="#fb7185" roughness={0.35} />
              </mesh>
            ))}
        </group>
      </group>

      {/* =================================================================== */}
      {/* 4. LEFT SIDE: RAKA'S 2-STORY HOUSE + WINDOW + EXTERIOR CCTV         */}
      {/* =================================================================== */}
      <group position={[-4.2, -0.22, 1.15]}>
        {/* Interior Cool Dark Blue Floor & Back/Side Walls (facing East +X toward Darman!) */}
        <mesh position={[0.1, 0.11, 0]} receiveShadow>
          <boxGeometry args={[3.2, 0.22, 3.6]} />
          <meshStandardMaterial color="#1e293b" roughness={0.78} />
        </mesh>
        {/* North & South interior/exterior walls */}
        <mesh position={[0.1, 1.8, -1.72]} castShadow receiveShadow>
          <boxGeometry args={[3.2, 3.4, 0.2]} />
          <meshStandardMaterial
            map={textures.rakaWall ?? undefined}
            color={textures.rakaWall ? "#ffffff" : "#2f4666"}
            roughness={0.8}
          />
        </mesh>
        <mesh position={[-1.4, 1.8, 0]} receiveShadow>
          <boxGeometry args={[0.2, 3.4, 3.6]} />
          <meshStandardMaterial color="#17253b" roughness={0.85} />
        </mesh>
        {/* Pitched Roof above Raka's house */}
        <mesh position={[0.1, 3.65, 0]} rotation={[0, 0, -0.18]} castShadow>
          <boxGeometry args={[3.6, 0.16, 4.0]} />
          <meshStandardMaterial
            map={textures.roof ?? undefined}
            color={textures.roof ? "#ffffff" : "#7f2d1d"}
            roughness={0.72}
          />
        </mesh>

        {/* East-facing Wall with REAL OPEN FRAMED WINDOW looking at Pak Darman's Porch! */}
        {/* Lower wall under window (cut cleanly at +1.15 so South dollhouse camera stays unobstructed) */}
        <mesh position={[1.55, 0.6, -0.325]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 1.2, 2.95]} />
          <meshStandardMaterial
            map={textures.rakaWall ?? undefined}
            color={textures.rakaWall ? "#ffffff" : "#2f4666"}
            roughness={0.8}
          />
        </mesh>
        {/* Upper lintel above window */}
        <mesh position={[1.55, 3.0, -0.325]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 1.0, 2.95]} />
          <meshStandardMaterial
            map={textures.rakaWall ?? undefined}
            color={textures.rakaWall ? "#ffffff" : "#2f4666"}
            roughness={0.8}
          />
        </mesh>
        {/* North Window Jamb Pillar & Low Cutaway South Sill (so dollhouse interior cameras stay 100% unobstructed!) */}
        <mesh position={[1.55, 1.85, -1.35]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 1.4, 0.9]} />
          <meshStandardMaterial
            map={textures.rakaWall ?? undefined}
            color={textures.rakaWall ? "#ffffff" : "#2f4666"}
            roughness={0.8}
          />
        </mesh>
        {/* Cutaway South Frame Edge (slim corner post, never a wide wall blocking +Z interior cameras) */}
        <mesh position={[1.55, 1.85, 1.05]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 1.4, 0.18]} />
          <meshStandardMaterial
            map={textures.rakaWall ?? undefined}
            color={textures.rakaWall ? "#ffffff" : "#2f4666"}
            roughness={0.8}
          />
        </mesh>
        {/* White Window Sill & Mullion Trim */}
        <mesh position={[1.55, 1.22, 0]} castShadow>
          <boxGeometry args={[0.28, 0.08, 1.95]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
        </mesh>
        <mesh position={[1.55, 2.48, 0]} castShadow>
          <boxGeometry args={[0.26, 0.08, 1.95]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
        </mesh>
        {/* Window Pleated Curtains Inside Bedroom */}
        {[-0.82, 0.82].map((cz, sideIdx) => (
          <group key={sideIdx} position={[1.38, 1.84, cz]} rotation={[sway * (sideIdx === 0 ? 1 : -1), 0, 0]}>
            {[0, 1, 2].map((fold) => (
              <mesh key={fold} position={[fold * 0.015, 0, fold * 0.07 * (sideIdx === 0 ? 1 : -1)]} castShadow>
                <cylinderGeometry args={[0.055, 0.068, 1.28, 10]} />
                <meshStandardMaterial color="#1e3a8a" roughness={0.78} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Desk + Cool Cyan Monitor Inside Raka's Room (casting real cyan light!) */}
        <group position={[0.15, 0.22, -1.15]}>
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.15, 0.56, 0.55]} />
            <meshStandardMaterial color="#334155" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.96, -0.08]} castShadow>
            <boxGeometry args={[0.68, 0.42, 0.05]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.25} />
          </mesh>
          <pointLight position={[0.1, 1.25, 0.45]} intensity={2.4} distance={4.8} color="#38bdf8" />
        </group>

        {/* Clue #2: Exterior Wall-Mounted CCTV Camera on OUTSIDE corner of Raka's house aiming at Darman! */}
        <group position={[1.72, 2.95, -0.95]}>
          <mesh position={[-0.08, 0.1, 0]} castShadow>
            <boxGeometry args={[0.06, 0.22, 0.18]} />
            <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.4} />
          </mesh>
          {/* Clean outer-Y pan, inner-X tilt downward toward Pak Darman's porch */}
          <group rotation={[0, cctvPan, 0]}>
            <group rotation={[0.52, 0, 0]}>
              <mesh rotation={[Math.PI * 0.5, 0, 0]} castShadow>
                <cylinderGeometry args={[0.075, 0.085, 0.28, 16]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.3} metalness={0.2} />
              </mesh>
              <mesh position={[0, 0, 0.15]} rotation={[Math.PI * 0.5, 0, 0]}>
                <cylinderGeometry args={[0.055, 0.055, 0.04, 16]} />
                <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.6} />
              </mesh>
              {/* Blinking Red LED */}
              <mesh position={[0.05, 0.055, 0.145]}>
                <sphereGeometry args={[0.024, 10, 10]} />
                <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.6 + blink * 2.5} />
              </mesh>
              {/* Translucent Red CCTV Scan Beam toward Darman's porch */}
              <mesh position={[0, 0, 1.35]} rotation={[-Math.PI * 0.5, 0, 0]}>
                <coneGeometry args={[0.52, 2.5, 20, 1, true]} />
                <meshBasicMaterial
                  color="#ef4444"
                  transparent
                  opacity={(isTwistCctv ? 0.16 : 0.08) * (0.7 + blink * 0.3)}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
