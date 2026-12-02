import React from "react";
import { interpolate, spring } from "remotion";
import type { BuiltVisualCue } from "../../types/scene";

interface Case14Stage3DProps {
  cinematicScene: string;
  frame: number;
  fps: number;
  isPortrait: boolean;
  visualCues?: BuiltVisualCue[];
}

const EmptyTerracottaPot3D: React.FC<{
  position: [number, number, number];
  scale?: number;
  showWorms?: boolean;
  sec: number;
}> = ({ position, scale = 1, showWorms = false, sec }) => {
  return (
    <group position={position} scale={scale}>
      {/* Pot body */}
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.16, 0.44, 24]} />
        <meshStandardMaterial color="#b45309" roughness={0.62} metalness={0.05} />
      </mesh>
      {/* Pot collar rim */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.27, 0.26, 0.08, 24]} />
        <meshStandardMaterial color="#c2410c" roughness={0.58} metalness={0.05} />
      </mesh>
      {/* Wet dark soil mound — visibly EMPTY (no plant!) */}
      <mesh position={[0, 0.43, 0]} scale={[1, 0.35, 1]} receiveShadow>
        <sphereGeometry args={[0.22, 18, 12]} />
        <meshStandardMaterial color="#2c1d13" roughness={0.85} />
      </mesh>
      {/* Subtle wet sheen ring */}
      <mesh position={[0, 0.465, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.14, 18]} />
        <meshStandardMaterial color="#1e1b18" roughness={0.2} metalness={0.18} />
      </mesh>
      {/* Animated wiggly earthworms revealed in bait_reveal */}
      {showWorms &&
        [0, 1, 2].map((wIdx) => {
          const wiggle = Math.sin(sec * 7.5 + wIdx * 2.1) * 0.03;
          return (
            <mesh
              key={wIdx}
              position={[-0.08 + wIdx * 0.08, 0.50 + Math.abs(wiggle) * 0.4, (wIdx - 1) * 0.05]}
              rotation={[0.4 + wiggle, wIdx * 0.9, 0.6]}
              castShadow
            >
              <torusGeometry args={[0.042, 0.013, 8, 16, Math.PI * 1.25]} />
              <meshStandardMaterial color="#fb7185" roughness={0.35} />
            </mesh>
          );
        })}
    </group>
  );
};

const WallCctvUnit3D: React.FC<{
  position: [number, number, number];
  panYaw: number;
  tiltPitch: number;
  ledBlink: number;
  beamOpacity?: number;
}> = ({ position, panYaw, tiltPitch, ledBlink, beamOpacity = 0.14 }) => {
  return (
    <group position={position}>
      {/* Mounting plate & arm */}
      <mesh position={[0, 0.14, -0.14]} castShadow>
        <boxGeometry args={[0.16, 0.22, 0.05]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.08, -0.05]} rotation={[0.45, 0, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.028, 0.22, 10]} />
        <meshStandardMaterial color="#475569" metalness={0.45} roughness={0.35} />
      </mesh>
      {/* Articulated camera head */}
      <group rotation={[tiltPitch, panYaw, 0]}>
        <mesh rotation={[Math.PI * 0.5, 0, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.085, 0.28, 16]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.22} />
        </mesh>
        {/* Lens ring */}
        <mesh position={[0, 0, 0.15]} rotation={[Math.PI * 0.5, 0, 0]}>
          <cylinderGeometry args={[0.058, 0.058, 0.04, 16]} />
          <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.6} />
        </mesh>
        {/* Blinking Red LED Clue (#EF4444) */}
        <mesh position={[0.048, 0.055, 0.145]}>
          <sphereGeometry args={[0.022, 10, 10]} />
          <meshStandardMaterial
            color="#ef4444"
            emissive="#ef4444"
            emissiveIntensity={0.4 + ledBlink * 2.4}
          />
        </mesh>
        {/* Subtle volumetric FOV cone */}
        <mesh position={[0, 0, 0.85]} rotation={[-Math.PI * 0.5, 0, 0]}>
          <coneGeometry args={[0.42, 1.4, 20, 1, true]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={beamOpacity * (0.65 + ledBlink * 0.35)} side={2} />
        </mesh>
      </group>
    </group>
  );
};

const BaitBucketCyan3D: React.FC<{
  position: [number, number, number];
  lidOpenProgress: number;
  highlightIntensity?: number;
  sec: number;
}> = ({ position, lidOpenProgress, highlightIntensity = 0.25, sec }) => {
  const lidY = 0.38 + lidOpenProgress * 0.26;
  const lidRotX = -lidOpenProgress * 0.65;
  return (
    <group position={position}>
      {/* Bucket body (#38BDF8 clue) */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.16, 0.36, 22]} />
        <meshStandardMaterial
          color="#0ea5e9"
          emissive="#38bdf8"
          emissiveIntensity={highlightIntensity}
          roughness={0.32}
          metalness={0.18}
        />
      </mesh>
      {/* Rim band */}
      <mesh position={[0, 0.34, 0]}>
        <cylinderGeometry args={[0.212, 0.212, 0.035, 22]} />
        <meshStandardMaterial color="#7dd3fc" roughness={0.25} />
      </mesh>
      {/* White fish sticker badge on front */}
      <mesh position={[0, 0.18, 0.188]} scale={[1.2, 0.75, 0.2]}>
        <sphereGeometry args={[0.065, 14, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      <mesh position={[0.07, 0.18, 0.188]} rotation={[0, 0, Math.PI * 0.5]}>
        <coneGeometry args={[0.04, 0.055, 6]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      {/* Lid */}
      <mesh position={[0, lidY, -lidOpenProgress * 0.14]} rotation={[lidRotX, 0, 0]} castShadow>
        <cylinderGeometry args={[0.215, 0.215, 0.04, 22]} />
        <meshStandardMaterial color="#0284c7" roughness={0.35} />
      </mesh>
      {/* Earthworms visible when lid opens */}
      {lidOpenProgress > 0.25 &&
        [0, 1, 2].map((idx) => (
          <mesh
            key={idx}
            position={[-0.06 + idx * 0.06, 0.39, 0.02 * (idx - 1)]}
            rotation={[0.4 + Math.sin(sec * 7 + idx) * 0.25, idx, 0.3]}
          >
            <torusGeometry args={[0.038, 0.012, 8, 14, Math.PI * 1.3]} />
            <meshStandardMaterial color="#fb7185" roughness={0.35} />
          </mesh>
        ))}
    </group>
  );
};

const PorchBackdrop3D: React.FC<{
  warmMode?: boolean;
  isPortrait: boolean;
}> = ({ warmMode = false, isPortrait }) => {
  const wallX = isPortrait ? 0.95 : 1.7;
  return (
    <group>
      {/* House back wall & porch corner — brighter slate contrast for dark limbs */}
      <mesh position={[0, 1.85, -1.6]} receiveShadow>
        <boxGeometry args={[7.2, 3.8, 0.2]} />
        <meshStandardMaterial color={warmMode ? "#3b3654" : "#25344d"} roughness={0.85} />
      </mesh>
      {/* Warm wooden porch door silhouette in background */}
      <group position={[0.15, 1.12, -1.48]}>
        <mesh>
          <boxGeometry args={[0.92, 1.95, 0.06]} />
          <meshStandardMaterial color={warmMode ? "#78350f" : "#451a03"} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.45, 0.04]}>
          <boxGeometry args={[0.52, 0.42, 0.03]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#f59e0b"
            emissiveIntensity={warmMode ? 0.75 : 0.32}
          />
        </mesh>
      </group>
      {/* Porch plinth step */}
      <mesh position={[0, 0.04, -0.25]} receiveShadow>
        <boxGeometry args={[5.8, 0.08, 2.7]} />
        <meshStandardMaterial color={warmMode ? "#47425c" : "#2b3952"} roughness={0.78} />
      </mesh>
      {/* Gate fence bars on left */}
      <group position={[-wallX - 0.35, 0, -0.7]}>
        {[-0.36, -0.18, 0, 0.18, 0.36].map((xOff, idx) => (
          <mesh key={idx} position={[xOff, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.024, 0.024, 1.3, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, 1.22, 0]} castShadow>
          <boxGeometry args={[0.92, 0.06, 0.06]} />
          <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>
      {/* Amber streetlamp / porch light fixture */}
      <group position={[wallX, 2.25, -1.38]}>
        <mesh castShadow>
          <boxGeometry args={[0.24, 0.32, 0.18]} />
          <meshStandardMaterial color="#1e293b" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.02, 0.02]}>
          <sphereGeometry args={[0.09, 14, 14]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#f59e0b"
            emissiveIntensity={warmMode ? 1.8 : 1.1}
          />
        </mesh>
      </group>
    </group>
  );
};

const RakaWindowInterior3D: React.FC<{
  sec: number;
  isPortrait: boolean;
}> = ({ sec, isPortrait }) => {
  const sway = Math.sin(sec * 2.2) * 0.04;
  return (
    <group>
      {/* Dark interior walls */}
      <mesh position={[0, 1.85, -1.55]} receiveShadow>
        <boxGeometry args={[6.8, 3.8, 0.18]} />
        <meshStandardMaterial color="#0b1324" roughness={0.85} />
      </mesh>
      {/* Window pane overlooking Block B night sky */}
      <group position={[0, 1.72, -1.38]}>
        <mesh>
          <boxGeometry args={[isPortrait ? 1.95 : 2.6, 1.45, 0.06]} />
          <meshStandardMaterial color="#1e3a8a" emissive="#1d4ed8" emissiveIntensity={0.45} roughness={0.2} />
        </mesh>
        {/* Window frame bars */}
        <mesh position={[0, 0.73, 0.04]}>
          <boxGeometry args={[isPortrait ? 2.1 : 2.75, 0.08, 0.08]} />
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.73, 0.04]}>
          <boxGeometry args={[isPortrait ? 2.1 : 2.75, 0.1, 0.12]} />
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <boxGeometry args={[0.06, 1.45, 0.06]} />
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>
        {/* Left & Right Curtains */}
        {[-1, 1].map((side) => (
          <group
            key={side}
            position={[side * (isPortrait ? 0.72 : 0.98), 0, 0.09]}
            rotation={[0, 0, sway * side]}
          >
            {[0, 1, 2].map((fold) => (
              <mesh key={fold} position={[fold * 0.08 * -side, 0, fold * 0.015]} castShadow>
                <cylinderGeometry args={[0.08, 0.095, 1.55, 10]} />
                <meshStandardMaterial color="#1e293b" roughness={0.82} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Tiny distant silhouette of Darman + yellow watering can outside window */}
        <mesh position={[0.35, -0.34, 0.035]}>
          <cylinderGeometry args={[0.08, 0.09, 0.28, 12]} />
          <meshStandardMaterial color="#090d16" />
        </mesh>
        <mesh position={[0.24, -0.32, 0.04]}>
          <cylinderGeometry args={[0.06, 0.07, 0.1, 10]} />
          <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.8} />
        </mesh>
      </group>
      {/* Cool blue glowing monitor silhouette on corner desk */}
      <group position={[-1.05, 0.85, -1.15]} rotation={[0, 0.35, 0]}>
        <mesh>
          <boxGeometry args={[0.56, 0.34, 0.04]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.9} />
        </mesh>
        <mesh position={[0, -0.45, 0]} receiveShadow>
          <boxGeometry args={[0.8, 0.5, 0.45]} />
          <meshStandardMaterial color="#1e293b" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Custom 3D diorama & neighborhood sets for Kasus #014 ("Misteri Pot Kosong Jam Dua Pagi").
 * Driven strictly deterministically by `frame` and `fps`.
 */
export const Case14Stage3D: React.FC<Case14Stage3DProps> = ({
  cinematicScene,
  frame,
  fps,
  isPortrait,
  visualCues = [],
}) => {
  const sec = frame / Math.max(1, fps);
  const blink = 0.5 + 0.5 * Math.sin(sec * Math.PI * 3.8);
  const potX = isPortrait ? -0.48 : -0.75;
  const bucketX = isPortrait ? 0.52 : 0.88;
  const cctvX = isPortrait ? -0.78 : -1.25;

  const isPorchScene =
    cinematicScene === "case014_01_hook_cctv" ||
    cinematicScene === "case014_03_deduction_glare" ||
    cinematicScene === "case014_06_confrontation" ||
    cinematicScene === "case014_07_cctv_twist" ||
    cinematicScene === "case014_08_bait_reveal";

  const isWindowScene =
    cinematicScene === "case014_02_raka_peep" || cinematicScene === "case014_04_window_panic";

  const warmMode =
    cinematicScene === "case014_07_cctv_twist" || cinematicScene === "case014_08_bait_reveal";

  if (isWindowScene) {
    return (
      <group>
        <RakaWindowInterior3D sec={sec} isPortrait={isPortrait} />
        <WallCctvUnit3D
          position={[isPortrait ? 0.82 : 1.35, 2.38, -1.2]}
          panYaw={-0.45}
          tiltPitch={0.35}
          ledBlink={blink}
          beamOpacity={0.08}
        />
      </group>
    );
  }

  if (isPorchScene) {
    const isTwistCctv = cinematicScene === "case014_07_cctv_twist";
    const isBaitReveal = cinematicScene === "case014_08_bait_reveal";
    const isGlareDeduction = cinematicScene === "case014_03_deduction_glare";

    const cctvCue = visualCues.find((c) => c.visual === "cctv_zoom_twist" || c.visual === "cctv_red_led_clue");
    const cctvStart = cctvCue?.startSec ?? 1.8;

    const panYaw = isTwistCctv
      ? interpolate(sec, [cctvStart, cctvStart + 0.9], [0.1, 0.55], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0.42;

    const lidOpen = isBaitReveal
      ? spring({
          frame: Math.max(0, frame - Math.round(fps * 0.45)),
          fps,
          config: { damping: 12, stiffness: 150 },
        })
      : 0;

    return (
      <group>
        <PorchBackdrop3D warmMode={warmMode} isPortrait={isPortrait} />
        <EmptyTerracottaPot3D
          position={[potX, 0.08, 0.25]}
          scale={isPortrait ? 0.92 : 1.08}
          showWorms={isBaitReveal}
          sec={sec}
        />
        <BaitBucketCyan3D
          position={[bucketX, 0.08, -0.05]}
          lidOpenProgress={lidOpen}
          highlightIntensity={isGlareDeduction || isBaitReveal ? 0.42 : 0.16}
          sec={sec}
        />
        <WallCctvUnit3D
          position={[cctvX, 2.42, -1.3]}
          panYaw={panYaw}
          tiltPitch={0.44}
          ledBlink={blink}
          beamOpacity={isTwistCctv ? 0.22 : 0.14}
        />
      </group>
    );
  }

  // case014_05_split_verdict & case014_09_case_closed: Archive Noir Stage with all 3 Clues on display!
  const spinY = sec * 0.65;
  return (
    <group>
      <PorchBackdrop3D warmMode={false} isPortrait={isPortrait} />
      <group position={[isPortrait ? 0.65 : 1.15, 0.08, -0.25]} scale={isPortrait ? 0.85 : 1.0}>
        {/* Evidence pedestal */}
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.38, 0.44, 0.84, 24]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.25} />
        </mesh>
        {/* Rotating evidence prism / case star */}
        <mesh position={[0, 1.24 + Math.sin(frame * 0.08) * 0.07, 0]} rotation={[0.4, spinY, 0.2]} castShadow>
          <octahedronGeometry args={[0.32, 0]} />
          <meshStandardMaterial
            color={cinematicScene === "case014_09_case_closed" ? "#4ade80" : "#facc15"}
            emissive={cinematicScene === "case014_09_case_closed" ? "#16a34a" : "#ca8a04"}
            emissiveIntensity={0.45}
            roughness={0.25}
            metalness={0.45}
          />
        </mesh>
        {/* Glowing evidence ring */}
        <mesh position={[0, 1.24, 0]} rotation={[Math.PI * 0.4, spinY * 0.8, 0]}>
          <torusGeometry args={[0.52, 0.022, 10, 36]} />
          <meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={0.6} />
        </mesh>
      </group>
    </group>
  );
};
