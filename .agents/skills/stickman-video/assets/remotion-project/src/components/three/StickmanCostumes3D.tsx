import React, { useMemo } from "react";
import * as THREE from "three";
import type { HandPropItem, HatType } from "../../types/scene";
import { getNewspaperTexture, getStripedFabricTexture } from "./ProceduralTextures";

export const OutlineShell: React.FC<{
  enabled: boolean;
  color?: string;
  scale?: number | [number, number, number];
  children: React.ReactNode;
}> = ({ enabled, color = "#0f172a", scale = 1.05, children }) => {
  if (!enabled) return null;
  const s: [number, number, number] = Array.isArray(scale) ? scale : [scale, scale, scale];
  return (
    <group scale={s}>
      {children}
      <meshBasicMaterial color={color} side={THREE.BackSide} />
    </group>
  );
};

export const StickmanHairAndHat3D: React.FC<{
  hat: HatType;
  hairStyle?: "none" | "side_part" | "spiky" | "bob";
  hairColor?: string;
  toonOutline?: boolean;
  outlineColor?: string;
}> = ({
  hat,
  hairStyle = "none",
  hairColor = "#5c3419",
  toonOutline = false,
  outlineColor = "#0f172a",
}) => {
  const stripedTex = useMemo(
    () => (hat === "conductor_cap" ? getStripedFabricTexture("#f8fafc", "#1e3a8a", "conductor_cap") : null),
    [hat],
  );

  return (
    <group>
      {/* Optional Hair Tuft beneath cap/head */}
      {hairStyle === "side_part" && (
        <group position={[0.04, 0.14, 0]}>
          <mesh position={[0.06, 0.04, 0.14]} rotation={[0.3, 0.2, -0.3]} scale={[1.2, 0.75, 0.9]}>
            <sphereGeometry args={[0.11, 12, 10]} />
            <meshStandardMaterial color={hairColor} roughness={0.75} />
          </mesh>
          <mesh position={[-0.08, 0.02, 0]} scale={[1.15, 0.85, 1.08]}>
            <sphereGeometry args={[0.23, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color={hairColor} roughness={0.75} />
          </mesh>
        </group>
      )}

      {hairStyle === "spiky" && (
        <group position={[0, 0.22, 0]}>
          {[
            [0.08, 0.08, 0, 0, 0, -0.4],
            [-0.06, 0.1, 0.08, 0.3, 0, 0.25],
            [-0.06, 0.1, -0.08, -0.3, 0, 0.25],
          ].map(([x, y, z, rx, ry, rz], i) => (
            <mesh key={i} position={[x, y, z]} rotation={[rx, ry, rz]} castShadow>
              <coneGeometry args={[0.065, 0.18, 8]} />
              <meshStandardMaterial color={hairColor} roughness={0.72} />
            </mesh>
          ))}
        </group>
      )}

      {/* Hat Variants */}
      {hat === "deerstalker" && (
        <group position={[0, 0.18, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.255, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial color="#b45309" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.258, 0.258, 0.04, 20]} />
            <meshStandardMaterial color="#eab308" roughness={0.35} metalness={0.2} />
          </mesh>
          <mesh position={[0.24, -0.01, 0]} rotation={[0, 0, -0.2]} scale={[1.2, 0.22, 1.0]} castShadow>
            <sphereGeometry args={[0.14, 14, 10]} />
            <meshStandardMaterial color="#78350f" roughness={0.65} />
          </mesh>
          <mesh position={[-0.24, -0.01, 0]} rotation={[0, 0, 0.2]} scale={[1.2, 0.22, 1.0]} castShadow>
            <sphereGeometry args={[0.14, 14, 10]} />
            <meshStandardMaterial color="#78350f" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.26, 0]}>
            <sphereGeometry args={[0.038, 10, 10]} />
            <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.3} />
          </mesh>
        </group>
      )}

      {hat === "conductor_cap" && (
        <group position={[0, 0.17, 0]} rotation={[0, 0, 0.08]}>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.27, 0.24, 0.18, 22]} />
            <meshStandardMaterial
              map={stripedTex ?? undefined}
              color={stripedTex ? "#ffffff" : "#93c5fd"}
              roughness={0.65}
            />
          </mesh>
          {toonOutline && (
            <mesh position={[0, 0.08, 0]} scale={[1.06, 1.08, 1.06]}>
              <cylinderGeometry args={[0.27, 0.24, 0.18, 22]} />
              <meshBasicMaterial color={outlineColor} side={THREE.BackSide} />
            </mesh>
          )}
          <mesh position={[0, 0.17, 0]} scale={[1, 0.3, 1]}>
            <sphereGeometry args={[0.268, 20, 10]} />
            <meshStandardMaterial
              map={stripedTex ?? undefined}
              color={stripedTex ? "#ffffff" : "#93c5fd"}
              roughness={0.65}
            />
          </mesh>
          {/* Dark Navy Visor Brim */}
          <mesh position={[0.23, -0.005, 0]} rotation={[0, 0, -0.18]} scale={[1.18, 0.2, 1.05]} castShadow>
            <cylinderGeometry args={[0.19, 0.2, 0.08, 18]} />
            <meshStandardMaterial color="#0f172a" roughness={0.45} />
          </mesh>
        </group>
      )}

      {hat === "top_hat" && (
        <group position={[0, 0.21, 0]} rotation={[0, 0, -0.05]}>
          <mesh position={[0, 0.01, 0]} castShadow>
            <cylinderGeometry args={[0.34, 0.34, 0.032, 24]} />
            <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.25} />
          </mesh>
          <mesh position={[0, 0.21, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.21, 0.39, 24]} />
            <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.3} />
          </mesh>
          {toonOutline && (
            <mesh position={[0, 0.21, 0]} scale={[1.055, 1.035, 1.055]}>
              <cylinderGeometry args={[0.24, 0.21, 0.39, 24]} />
              <meshBasicMaterial color={outlineColor} side={THREE.BackSide} />
            </mesh>
          )}
          <mesh position={[0, 0.055, 0]}>
            <cylinderGeometry args={[0.218, 0.215, 0.055, 24]} />
            <meshStandardMaterial color="#dc2626" roughness={0.4} />
          </mesh>
        </group>
      )}

      {hat === "bowler_hat" && (
        <group position={[0, 0.19, 0]} rotation={[0, 0, -0.06]}>
          <mesh position={[0, 0.01, 0]} castShadow>
            <cylinderGeometry args={[0.31, 0.32, 0.032, 24]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.02, 0]} scale={[1, 0.88, 1]} castShadow>
            <sphereGeometry args={[0.245, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
            <meshStandardMaterial color="#334155" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.248, 0.248, 0.045, 24]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
        </group>
      )}

      {(hat === "peaked_cap" || hat === "fedora") && (
        <group position={[0, 0.18, 0]}>
          <mesh position={[0, 0.06, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.23, 0.14, 20]} />
            <meshStandardMaterial color={hat === "peaked_cap" ? "#1e3a8a" : "#78350f"} roughness={0.5} />
          </mesh>
          <mesh position={[0.22, -0.005, 0]} rotation={[0, 0, -0.15]} scale={[1.15, 0.2, 1.0]}>
            <cylinderGeometry args={[0.19, 0.2, 0.07, 18]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
          {hat === "peaked_cap" && (
            <mesh position={[0.24, 0.08, 0]}>
              <sphereGeometry args={[0.038, 10, 10]} />
              <meshStandardMaterial color="#facc15" metalness={0.65} roughness={0.25} />
            </mesh>
          )}
        </group>
      )}
    </group>
  );
};

export const StickmanNeckwear3D: React.FC<{
  neckwear?: "none" | "bandana" | "bowtie" | "tie";
  color?: string;
}> = ({ neckwear = "none", color = "#ef4444" }) => {
  if (neckwear === "none") return null;

  if (neckwear === "bandana") {
    return (
      <group>
        <mesh rotation={[Math.PI * 0.5, 0, 0]}>
          <torusGeometry args={[0.135, 0.036, 10, 18]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
        <mesh position={[0.14, -0.07, 0.04]} rotation={[0.18, 0, -0.45]} castShadow>
          <coneGeometry args={[0.065, 0.17, 6]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
      </group>
    );
  }

  if (neckwear === "bowtie") {
    return (
      <group position={[0.138, -0.02, 0]}>
        <mesh position={[0, 0, -0.04]} rotation={[0.3, 0, 0]}>
          <coneGeometry args={[0.038, 0.065, 6]} />
          <meshStandardMaterial color="#0f172a" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.04]} rotation={[-0.3, 0, 0]}>
          <coneGeometry args={[0.038, 0.065, 6]} />
          <meshStandardMaterial color="#0f172a" roughness={0.45} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshStandardMaterial color="#0f172a" roughness={0.45} />
        </mesh>
      </group>
    );
  }

  // Tie
  return (
    <mesh position={[0.14, -0.16, 0]} rotation={[0, 0, 0.06]}>
      <boxGeometry args={[0.022, 0.28, 0.055]} />
      <meshStandardMaterial color={color} roughness={0.5} />
    </mesh>
  );
};

export const StickmanHandProp3D: React.FC<{
  item: HandPropItem;
  lHand: [number, number, number];
  rHand: [number, number, number];
  label?: string;
  timeSec: number;
}> = ({ item, lHand, rHand, label, timeSec }) => {
  const newsTex = useMemo(
    () => (item === "newspaper" ? getNewspaperTexture("THE RED MESA HERALD", label ?? "EXTRA! EXTRA!", label ?? "std") : null),
    [item, label],
  );

  if (item === "none") return null;

  if (item === "crowbar") {
    return (
      <group position={[rHand[0] + 0.04, rHand[1] - 0.05, rHand[2] * 0.2]} rotation={[0.1, 0, -0.95]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.68, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.68} roughness={0.28} />
        </mesh>
        <mesh position={[0.05, -0.19, 0]} rotation={[0, 0, 0.72]} castShadow>
          <boxGeometry args={[0.14, 0.036, 0.044]} />
          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.25} />
        </mesh>
      </group>
    );
  }

  if (item === "cane") {
    return (
      <group position={[rHand[0] + 0.03, rHand[1] - 0.36, rHand[2] + 0.02]} rotation={[0, 0, -0.14]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.018, 0.015, 0.82, 10]} />
          <meshStandardMaterial color="#92400e" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.42, 0]} rotation={[0, Math.PI * 0.5, 0]}>
          <torusGeometry args={[0.045, 0.016, 8, 14, Math.PI]} />
          <meshStandardMaterial color="#facc15" metalness={0.65} roughness={0.25} />
        </mesh>
      </group>
    );
  }

  if (item === "money_bag") {
    return (
      <group position={[rHand[0] + 0.06, rHand[1] - 0.12, rHand[2] + 0.04]}>
        <mesh position={[0, -0.06, 0]} scale={[1.0, 1.15, 0.92]} castShadow>
          <sphereGeometry args={[0.15, 16, 14]} />
          <meshStandardMaterial color="#c29b61" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.095, 0.1, 14]} />
          <meshStandardMaterial color="#a17c47" roughness={0.78} />
        </mesh>
        <mesh position={[0.145, -0.06, 0]} rotation={[0, Math.PI * 0.5, 0]}>
          <torusGeometry args={[0.042, 0.012, 8, 16]} />
          <meshStandardMaterial color="#166534" roughness={0.5} />
        </mesh>
      </group>
    );
  }

  if (item === "newspaper") {
    return (
      <group
        position={[(lHand[0] + rHand[0]) * 0.5 + 0.12, (lHand[1] + rHand[1]) * 0.5 + 0.05, 0]}
        rotation={[0, 0, -0.22]}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.02, 0.44, 0.42]} />
          <meshStandardMaterial
            map={newsTex ?? undefined}
            color={newsTex ? "#ffffff" : "#f4ebd8"}
            roughness={0.72}
          />
        </mesh>
        <mesh scale={[1.2, 1.03, 1.03]}>
          <boxGeometry args={[0.02, 0.44, 0.42]} />
          <meshBasicMaterial color="#0f172a" side={THREE.BackSide} />
        </mesh>
      </group>
    );
  }

  if (item === "teacup") {
    return (
      <group position={[rHand[0] + 0.08, rHand[1] + 0.02, rHand[2]]}>
        <mesh position={[0, -0.03, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.055, 0.018, 16]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.04, 0.08, 16]} />
          <meshStandardMaterial color="#ffffff" roughness={0.2} />
        </mesh>
      </group>
    );
  }

  if (item === "sign") {
    return (
      <group position={[rHand[0] + 0.04, rHand[1] + 0.25, rHand[2]]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.9, 10]} />
          <meshStandardMaterial color="#78350f" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.28, 0]} castShadow>
          <boxGeometry args={[0.035, 0.34, 0.62]} />
          <meshStandardMaterial color="#fde68a" roughness={0.55} />
        </mesh>
      </group>
    );
  }

  if (item === "watering_can") {
    return (
      <group position={[rHand[0] + 0.16, rHand[1] - 0.04, rHand[2]]} rotation={[0, 0, -0.45]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.14, 0.16, 0.24, 18]} />
          <meshStandardMaterial color="#facc15" emissive="#ca8a04" emissiveIntensity={0.22} roughness={0.28} metalness={0.22} />
        </mesh>
        <mesh position={[-0.14, 0.06, 0]} rotation={[0, 0, 0.2]}>
          <torusGeometry args={[0.09, 0.022, 8, 18, Math.PI * 1.1]} />
          <meshStandardMaterial color="#eab308" roughness={0.35} />
        </mesh>
        <mesh position={[0.2, 0.06, 0]} rotation={[0, 0, -0.95]} castShadow>
          <cylinderGeometry args={[0.022, 0.038, 0.26, 12]} />
          <meshStandardMaterial color="#facc15" roughness={0.3} />
        </mesh>
        <mesh position={[0.31, 0.13, 0]} rotation={[0, 0, -0.95]}>
          <cylinderGeometry args={[0.046, 0.024, 0.05, 14]} />
          <meshStandardMaterial color="#fde047" metalness={0.35} roughness={0.25} />
        </mesh>
        {[0, 1, 2, 3].map((dropIdx) => {
          const p = (timeSec * 2.4 + dropIdx * 0.25) % 1;
          return (
            <mesh
              key={dropIdx}
              position={[0.36 + p * 0.06, 0.08 - p * 0.52, (dropIdx % 2 === 0 ? -1 : 1) * 0.025]}
              scale={1 - p * 0.35}
            >
              <sphereGeometry args={[0.024, 8, 8]} />
              <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.45} transparent opacity={0.88} />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (item === "notebook") {
    return (
      <group>
        <group position={[lHand[0] + 0.06, lHand[1] + 0.04, lHand[2] + 0.06]} rotation={[0.25, 0.3, -0.2]}>
          <mesh castShadow>
            <boxGeometry args={[0.18, 0.24, 0.035]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.55} />
          </mesh>
          <mesh position={[-0.08, 0, 0.02]}>
            <boxGeometry args={[0.03, 0.24, 0.04]} />
            <meshStandardMaterial color="#78350f" roughness={0.5} />
          </mesh>
        </group>
        <mesh position={[rHand[0] + 0.04, rHand[1] + 0.04, rHand[2]]} rotation={[0, 0, 0.65]} castShadow>
          <cylinderGeometry args={[0.014, 0.01, 0.2, 10]} />
          <meshStandardMaterial color="#facc15" metalness={0.5} roughness={0.25} />
        </mesh>
      </group>
    );
  }

  if (item === "trowel") {
    return (
      <group position={[rHand[0] + 0.14, rHand[1] - 0.06, rHand[2]]} rotation={[0, 0, -0.7]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.022, 0.024, 0.14, 10]} />
          <meshStandardMaterial color="#92400e" roughness={0.55} />
        </mesh>
        <mesh position={[0, -0.1, 0]} scale={[0.9, 1.3, 0.25]} castShadow>
          <coneGeometry args={[0.07, 0.18, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.25} />
        </mesh>
      </group>
    );
  }

  // Magnifying glass
  return (
    <group position={[rHand[0] + 0.16, rHand[1] + 0.12, rHand[2]]} rotation={[0, 0, -0.5]}>
      <mesh position={[0, -0.12, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.022, 0.22, 10]} />
        <meshStandardMaterial color="#78350f" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.08, 0]} castShadow>
        <torusGeometry args={[0.14, 0.024, 12, 24]} />
        <meshStandardMaterial color="#eab308" metalness={0.55} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.125, 0.125, 0.014, 24]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} roughness={0.1} />
      </mesh>
    </group>
  );
};
