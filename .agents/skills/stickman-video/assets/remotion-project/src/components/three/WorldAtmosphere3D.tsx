import React, { useMemo } from "react";
import * as THREE from "three";
import {
  getDaySkyTexture,
  getDesertSandTexture,
  getMesaCliffTexture,
} from "./ProceduralTextures";

interface WorldAtmosphere3DProps {
  variant?: "golden" | "day";
  frame: number;
  fps: number;
  showCanyonStage?: boolean;
}

const StylizedCloud3D: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 1,
}) => (
  <group position={position} scale={scale}>
    {[
      [0, 0, 0, 1.3],
      [-1.1, -0.25, 0.2, 0.95],
      [1.15, -0.2, -0.1, 1.0],
      [0.3, 0.45, 0.15, 0.85],
    ].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]}>
        <sphereGeometry args={[r, 12, 10]} />
        <meshStandardMaterial color="#ffffff" roughness={0.95} fog={false} />
      </mesh>
    ))}
  </group>
);

/**
 * Macro outdoor 3D sky dome, golden sun disc, drifting clouds, and optional Red Mesa canyon terrain kit.
 */
export const WorldAtmosphere3D: React.FC<WorldAtmosphere3DProps> = ({
  variant = "golden",
  frame,
  fps,
  showCanyonStage = false,
}) => {
  const sec = frame / Math.max(1, fps);
  const skyTex = useMemo(() => getDaySkyTexture(variant), [variant]);
  const sandTex = useMemo(() => (showCanyonStage ? getDesertSandTexture() : null), [showCanyonStage]);
  const cliffTex = useMemo(() => (showCanyonStage ? getMesaCliffTexture() : null), [showCanyonStage]);

  return (
    <group>
      {/* 1. Large Sky Dome (exempt from distance fog so blue-gold gradient stays vivid) */}
      <mesh position={[0, 2, 0]} scale={[-1, 1, 1]}>
        <sphereGeometry args={[68, 32, 20]} />
        <meshBasicMaterial
          map={skyTex ?? undefined}
          color={skyTex ? "#ffffff" : "#38bdf8"}
          side={THREE.BackSide}
          fog={false}
        />
      </mesh>

      {/* 2. Glowing Sun Disc (triggers subtle Bloom glow) */}
      <group position={[12, 16, -34]}>
        <mesh>
          <sphereGeometry args={[2.1, 20, 20]} />
          <meshBasicMaterial color="#fef9c3" fog={false} />
        </mesh>
        <mesh scale={1.55}>
          <sphereGeometry args={[2.1, 16, 16]} />
          <meshBasicMaterial color="#fde68a" transparent opacity={0.22} fog={false} />
        </mesh>
      </group>

      {/* 3. Drifting Stylized Clouds */}
      {[
        [-14, 14, -28, 1.4],
        [4, 17, -36, 1.7],
        [18, 13, -25, 1.2],
      ].map(([cx, cy, cz, cs], idx) => (
        <StylizedCloud3D
          key={idx}
          position={[cx + ((sec * 0.45 + idx * 4) % 16) - 8, cy, cz]}
          scale={cs}
        />
      ))}

      {/* 4. Optional Red Mesa Canyon & Railway Stage */}
      {showCanyonStage && (
        <group>
          {/* Desert Floor */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
            <planeGeometry args={[90, 90]} />
            <meshStandardMaterial
              map={sandTex ?? undefined}
              color={sandTex ? "#ffffff" : "#d9823b"}
              roughness={0.86}
            />
          </mesh>

          {/* Left & Right Striated Mesa Cliff Walls */}
          <mesh position={[-12.5, 6.2, -10]} rotation={[0, 0.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[7, 13, 62]} />
            <meshStandardMaterial
              map={cliffTex ?? undefined}
              color={cliffTex ? "#ffffff" : "#c2410c"}
              roughness={0.88}
            />
          </mesh>
          <mesh position={[14.5, 6.8, -10]} rotation={[0, -0.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[8, 14, 62]} />
            <meshStandardMaterial
              map={cliffTex ?? undefined}
              color={cliffTex ? "#ffffff" : "#c2410c"}
              roughness={0.88}
            />
          </mesh>

          {/* Procedural Railroad Bed, Wooden Sleepers & Steel Rails */}
          <mesh position={[0, 0.03, -6]} receiveShadow>
            <boxGeometry args={[2.9, 0.08, 48]} />
            <meshStandardMaterial color="#78716c" roughness={0.92} />
          </mesh>
          {Array.from({ length: 34 }, (_, idx) => {
            const z = 10 - idx * 0.95;
            return (
              <mesh key={idx} position={[0, 0.09, z]} castShadow receiveShadow>
                <boxGeometry args={[2.1, 0.08, 0.24]} />
                <meshStandardMaterial color="#5c3a21" roughness={0.82} />
              </mesh>
            );
          })}
          {[-0.68, 0.68].map((rx, rIdx) => (
            <group key={rIdx}>
              {/* Foreground split rail with intentional expansion gap at z = 1.4! */}
              <mesh position={[rx, 0.19, 5.8]} castShadow receiveShadow>
                <boxGeometry args={[0.11, 0.14, 8.6]} />
                <meshStandardMaterial color="#64748b" metalness={0.72} roughness={0.28} />
              </mesh>
              <mesh position={[rx, 0.19, -9.8]} castShadow receiveShadow>
                <boxGeometry args={[0.11, 0.14, 22.0]} />
                <meshStandardMaterial color="#64748b" metalness={0.72} roughness={0.28} />
              </mesh>
            </group>
          ))}

          {/* Telegraph Poles & Cacti for Parallax & Ground Shadows */}
          {[-10, -2, 6].map((pz, idx) => (
            <group key={idx} position={[3.6, 0, pz]}>
              <mesh position={[0, 2.2, 0]} castShadow>
                <cylinderGeometry args={[0.07, 0.1, 4.4, 8]} />
                <meshStandardMaterial color="#5c3a21" roughness={0.82} />
              </mesh>
              <mesh position={[0, 4.1, 0]} castShadow>
                <boxGeometry args={[1.1, 0.09, 0.09]} />
                <meshStandardMaterial color="#5c3a21" roughness={0.82} />
              </mesh>
            </group>
          ))}
          {[
            [-3.8, 0, 2.2, 1.0],
            [-4.6, 0, -4.5, 1.25],
            [5.4, 0, -6.2, 1.1],
          ].map(([cx, cy, cz, cs], idx) => (
            <group key={idx} position={[cx, cy, cz]} scale={cs}>
              <mesh position={[0, 0.75, 0]} castShadow>
                <capsuleGeometry args={[0.16, 1.1, 6, 10]} />
                <meshStandardMaterial color="#15803d" roughness={0.75} />
              </mesh>
              <mesh position={[0.24, 0.9, 0]} rotation={[0, 0, -0.35]} castShadow>
                <capsuleGeometry args={[0.1, 0.42, 6, 8]} />
                <meshStandardMaterial color="#166534" roughness={0.75} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
};
