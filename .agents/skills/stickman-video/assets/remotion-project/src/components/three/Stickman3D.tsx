import React, { useMemo } from "react";
import * as THREE from "three";
import type { JointPose } from "../../lib/poses";
import type { ActionName, HandPropItem, HandPropType, HatType, MouthStyle } from "../../types/scene";
import { StickmanHandProp3D, StickmanHairAndHat3D, StickmanNeckwear3D } from "./StickmanCostumes3D";
import { StickmanFace3D } from "./StickmanFace3D";

const DEG2RAD = Math.PI / 180;

interface Stickman3DProps {
  pose: JointPose;
  position?: [number, number, number];
  facing?: "left" | "right";
  yaw3d?: number;
  scale?: number;
  outfitColor?: string;
  limbColor?: string;
  headColor?: string;
  hat?: HatType;
  handProp?: HandPropType;
  handPropItem?: HandPropItem;
  handPropLabel?: string;
  glasses?: boolean;
  glassesReflectRed?: number;
  trenchCoat?: boolean;
  toonOutline?: boolean;
  outlineColor?: string;
  hairStyle?: "none" | "side_part" | "spiky" | "bob";
  hairColor?: string;
  mustache?: "none" | "handlebar" | "walrus";
  neckwear?: "none" | "bandana" | "bowtie" | "tie";
  neckwearColor?: string;
  pocketWatch?: boolean;
  vestButtons?: boolean;
  faceTint?: string;
  angerSteam?: boolean;
  sweatDrops?: boolean;
  mouthStyle?: MouthStyle;
  wink?: boolean;
  eyeLook?: [number, number];
  activeAction?: ActionName;
  mouthOpen?: number;
  expression?: string;
  frame?: number;
  fps?: number;
}

const LimbSegment: React.FC<{
  start: [number, number, number];
  end: [number, number, number];
  radius: number;
  color: string;
}> = ({ start, end, radius, color }) => {
  const { mid, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const dir = new THREE.Vector3().subVectors(b, a);
    const length = Math.max(0.001, dir.length());
    const midpoint = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return { mid: midpoint, quat: q, len: length };
  }, [start, end]);

  return (
    <group>
      <mesh position={mid} quaternion={quat} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, len, 14]} />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.08} />
      </mesh>
      <mesh position={end} castShadow>
        <sphereGeometry args={[radius * 1.06, 12, 12]} />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.08} />
      </mesh>
    </group>
  );
};

function downJoint(origin: [number, number, number], angleDeg: number, length: number): [number, number, number] {
  const rad = angleDeg * DEG2RAD;
  return [origin[0] + Math.sin(rad) * length, origin[1] - Math.cos(rad) * length, origin[2]];
}

function upJoint(origin: [number, number, number], angleDeg: number, length: number): [number, number, number] {
  const rad = angleDeg * DEG2RAD;
  return [origin[0] + Math.sin(rad) * length, origin[1] + Math.cos(rad) * length, origin[2]];
}

/**
 * Deterministic 3D Stickman v3 driven by shared JointPose angles from `poses.ts`,
 * enhanced with inverted-hull toon outlines, expressive face rig, modular costumes, and prop sockets.
 */
export const Stickman3D: React.FC<Stickman3DProps> = ({
  pose,
  position = [0, 0, 0],
  facing = "right",
  yaw3d,
  scale = 1,
  outfitColor = "#d97706",
  limbColor = "#1e293b",
  headColor = "#fffbeb",
  hat = "deerstalker",
  handProp = "auto",
  handPropItem,
  handPropLabel,
  glasses = false,
  glassesReflectRed = 0,
  trenchCoat = false,
  toonOutline = false,
  outlineColor = "#0f172a",
  hairStyle = "none",
  hairColor = "#5c3419",
  mustache = "none",
  neckwear = "none",
  neckwearColor = "#ef4444",
  pocketWatch = false,
  vestButtons = false,
  faceTint,
  angerSteam = false,
  sweatDrops = false,
  mouthStyle = "auto",
  wink = false,
  eyeLook = [0, 0],
  activeAction = "idle",
  mouthOpen = 0,
  expression = "neutral",
  frame = 0,
  fps = 30,
}) => {
  const thighLen = 0.44;
  const shinLen = 0.44;
  const torsoLen = 0.72;
  const neckLen = 0.1;
  const headRadius = 0.27;
  const upperArmLen = 0.36;
  const forearmLen = 0.34;

  const baseHipY = thighLen + shinLen + 0.04;
  const hip: [number, number, number] = [0, baseHipY - pose.hipOffsetY * 0.01, 0];
  const shoulder = upJoint(hip, pose.torsoTilt, torsoLen);
  const headCenter = upJoint(shoulder, pose.torsoTilt + pose.headTilt, neckLen + headRadius);

  const lElbow = downJoint([shoulder[0], shoulder[1], -0.14], pose.leftShoulder, upperArmLen);
  const lHand = downJoint(lElbow, pose.leftShoulder + pose.leftElbow, forearmLen);
  const rElbow = downJoint([shoulder[0], shoulder[1], 0.14], pose.rightShoulder, upperArmLen);
  const rHand = downJoint(rElbow, pose.rightShoulder + pose.rightElbow, forearmLen);

  const lKnee = downJoint([hip[0], hip[1], -0.09], pose.leftHip, thighLen);
  const lFoot = downJoint(lKnee, pose.leftHip + pose.leftKnee, shinLen);
  const rKnee = downJoint([hip[0], hip[1], 0.09], pose.rightHip, thighLen);
  const rFoot = downJoint(rKnee, pose.rightHip + pose.rightKnee, shinLen);

  const flipY = yaw3d !== undefined ? yaw3d : facing === "left" ? -Math.PI + 0.42 : -0.42;
  const timeSec = frame / Math.max(1, fps);

  const showAutoMagGlass =
    handProp === "magnifying_glass" ||
    (handProp === "auto" &&
      !handPropItem &&
      activeAction !== "jump" &&
      activeAction !== "shocked" &&
      activeAction !== "yawn" &&
      activeAction !== "suppress_yawn" &&
      activeAction !== "wave" &&
      activeAction !== "pour_can" &&
      activeAction !== "scribble_notebook" &&
      activeAction !== "facepalm" &&
      activeAction !== "crouch_hide" &&
      activeAction !== "lift_lid" &&
      activeAction !== "stir_trowel");

  const resolvedHandItem: HandPropItem =
    handPropItem ??
    (activeAction === "pour_can"
      ? "watering_can"
      : activeAction === "scribble_notebook"
        ? "notebook"
        : activeAction === "stir_trowel"
          ? "trowel"
          : showAutoMagGlass
            ? "magnifying_glass"
            : "none");

  const torsoMid: [number, number, number] = [(hip[0] + shoulder[0]) * 0.5, (hip[1] + shoulder[1]) * 0.5, 0];
  const torsoRotZ = -pose.torsoTilt * DEG2RAD;
  const headRotZ = -(pose.torsoTilt + pose.headTilt) * DEG2RAD;
  const effectiveHeadColor = faceTint ?? headColor;
  const effectiveLimbColor = toonOutline ? "#0f172a" : limbColor;

  return (
    <group position={position} rotation={[0, flipY, 0]} scale={[scale * pose.squashX, scale * pose.squashY, scale]}>
      {/* Torso Spine + Vest/Coat Jacket + Optional Toon Outline */}
      <LimbSegment start={hip} end={shoulder} radius={0.068} color={effectiveLimbColor} />
      <group position={torsoMid} rotation={[0, 0, torsoRotZ]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.145, trenchCoat ? 0.17 : 0.115, torsoLen * (trenchCoat ? 0.94 : 0.86), 18]} />
          <meshStandardMaterial color={outfitColor} roughness={toonOutline ? 0.55 : 0.42} metalness={0.08} />
        </mesh>
        {toonOutline && (
          <mesh scale={[1.11, 1.03, 1.11]}>
            <cylinderGeometry args={[0.145, trenchCoat ? 0.17 : 0.115, torsoLen * (trenchCoat ? 0.94 : 0.86), 18]} />
            <meshBasicMaterial color={outlineColor} side={THREE.BackSide} />
          </mesh>
        )}

        {/* Modular Vest Buttons & Pocket Watch Chain */}
        {vestButtons &&
          [-0.14, -0.04, 0.06, 0.16].map((by, i) => (
            <mesh key={i} position={[0.132 - i * 0.004, by, 0]}>
              <sphereGeometry args={[0.018, 8, 8]} />
              <meshStandardMaterial color="#0f172a" roughness={0.35} />
            </mesh>
          ))}
        {pocketWatch && (
          <mesh position={[0.125, -0.09, 0.06]} rotation={[0.25, 0, 0.35]}>
            <torusGeometry args={[0.065, 0.008, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#facc15" metalness={0.75} roughness={0.22} />
          </mesh>
        )}
      </group>

      {/* Neckwear (Bandana / Bowtie / Tie) */}
      <group position={[shoulder[0], shoulder[1] - 0.01, 0]} rotation={[0, 0, torsoRotZ]}>
        <StickmanNeckwear3D neckwear={neckwear} color={neckwearColor} />
      </group>

      {trenchCoat && (
        <group position={[shoulder[0], shoulder[1] - 0.04, 0]} rotation={[0, 0, torsoRotZ]}>
          <mesh position={[0.04, 0.03, -0.11]} rotation={[0.25, 0, -0.3]}>
            <boxGeometry args={[0.12, 0.11, 0.04]} />
            <meshStandardMaterial color="#92400e" roughness={0.5} />
          </mesh>
          <mesh position={[0.04, 0.03, 0.11]} rotation={[-0.25, 0, -0.3]}>
            <boxGeometry args={[0.12, 0.11, 0.04]} />
            <meshStandardMaterial color="#92400e" roughness={0.5} />
          </mesh>
        </group>
      )}

      {/* Arms & Hands */}
      <mesh position={[shoulder[0], shoulder[1], -0.14]} castShadow>
        <sphereGeometry args={[0.056, 12, 12]} />
        <meshStandardMaterial color={effectiveLimbColor} roughness={0.45} />
      </mesh>
      <LimbSegment start={[shoulder[0], shoulder[1], -0.14]} end={lElbow} radius={0.05} color={effectiveLimbColor} />
      <LimbSegment start={lElbow} end={lHand} radius={0.046} color={effectiveLimbColor} />
      <mesh position={lHand} castShadow>
        <sphereGeometry args={[0.066, 12, 12]} />
        <meshStandardMaterial color={headColor} roughness={0.38} />
      </mesh>
      {toonOutline && (
        <mesh position={lHand} scale={1.18}>
          <sphereGeometry args={[0.066, 12, 12]} />
          <meshBasicMaterial color={outlineColor} side={THREE.BackSide} />
        </mesh>
      )}

      <mesh position={[shoulder[0], shoulder[1], 0.14]} castShadow>
        <sphereGeometry args={[0.056, 12, 12]} />
        <meshStandardMaterial color={effectiveLimbColor} roughness={0.45} />
      </mesh>
      <LimbSegment start={[shoulder[0], shoulder[1], 0.14]} end={rElbow} radius={0.05} color={effectiveLimbColor} />
      <LimbSegment start={rElbow} end={rHand} radius={0.046} color={effectiveLimbColor} />
      <mesh position={rHand} castShadow>
        <sphereGeometry args={[0.066, 12, 12]} />
        <meshStandardMaterial color={headColor} roughness={0.38} />
      </mesh>
      {toonOutline && (
        <mesh position={rHand} scale={1.18}>
          <sphereGeometry args={[0.066, 12, 12]} />
          <meshBasicMaterial color={outlineColor} side={THREE.BackSide} />
        </mesh>
      )}

      {/* Legs & Shoes */}
      <LimbSegment start={[hip[0], hip[1], -0.09]} end={lKnee} radius={0.056} color={effectiveLimbColor} />
      <LimbSegment start={lKnee} end={lFoot} radius={0.05} color={effectiveLimbColor} />
      <mesh position={[lFoot[0] + 0.045, lFoot[1] - 0.015, lFoot[2]]} scale={[1.45, 0.72, 1]} castShadow receiveShadow>
        <sphereGeometry args={[0.068, 12, 10]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} />
      </mesh>

      <LimbSegment start={[hip[0], hip[1], 0.09]} end={rKnee} radius={0.056} color={effectiveLimbColor} />
      <LimbSegment start={rKnee} end={rFoot} radius={0.05} color={effectiveLimbColor} />
      <mesh position={[rFoot[0] + 0.045, rFoot[1] - 0.015, rFoot[2]]} scale={[1.45, 0.72, 1]} castShadow receiveShadow>
        <sphereGeometry args={[0.068, 12, 10]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} />
      </mesh>

      {/* 3D Held Props */}
      <StickmanHandProp3D
        item={resolvedHandItem}
        lHand={lHand}
        rHand={rHand}
        label={handPropLabel}
        timeSec={timeSec}
      />

      {/* 3D Head + Expressive Face Rig + Round Glasses + Hats */}
      <group position={headCenter} rotation={[0, 0, headRotZ]}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[headRadius, 24, 24]} />
          <meshStandardMaterial color={effectiveHeadColor} roughness={0.35} metalness={0.04} />
        </mesh>
        {toonOutline && (
          <mesh scale={1.06}>
            <sphereGeometry args={[headRadius, 24, 24]} />
            <meshBasicMaterial color={outlineColor} side={THREE.BackSide} />
          </mesh>
        )}

        <StickmanFace3D
          headRadius={headRadius}
          expression={expression}
          activeAction={activeAction}
          mouthOpen={mouthOpen}
          mouthStyle={mouthStyle}
          wink={wink}
          eyeLook={eyeLook}
          mustache={mustache}
          sweatDrops={sweatDrops}
          angerSteam={angerSteam}
          timeSec={timeSec}
        />

        {/* Snug Round Glasses mounted cleanly at eye socket */}
        {glasses && (
          <group position={[0.278, 0.04, 0]}>
            {[-0.076, 0.076].map((zOff, gIdx) => (
              <group key={gIdx} position={[0, 0, zOff]} rotation={[0, Math.PI * 0.5, 0]}>
                <mesh>
                  <torusGeometry args={[0.06, 0.0075, 10, 24]} />
                  <meshStandardMaterial color="#facc15" metalness={0.7} roughness={0.2} />
                </mesh>
                <mesh>
                  <cylinderGeometry args={[0.056, 0.056, 0.004, 20]} />
                  <meshStandardMaterial
                    color={glassesReflectRed > 0.1 ? "#fca5a5" : "#bae6fd"}
                    emissive="#ef4444"
                    emissiveIntensity={glassesReflectRed * 0.85}
                    transparent
                    opacity={glassesReflectRed > 0.1 ? 0.32 : 0.18}
                    roughness={0.08}
                    metalness={0.2}
                  />
                </mesh>
              </group>
            ))}
            <mesh rotation={[Math.PI * 0.5, 0, 0]}>
              <cylinderGeometry args={[0.006, 0.006, 0.04, 8]} />
              <meshStandardMaterial color="#facc15" metalness={0.65} roughness={0.25} />
            </mesh>
            {[-0.136, 0.136].map((sideZ, aIdx) => (
              <mesh
                key={aIdx}
                position={[-0.085, 0, sideZ * 1.15]}
                rotation={[0, aIdx === 0 ? -0.32 : 0.32, Math.PI * 0.5]}
              >
                <cylinderGeometry args={[0.006, 0.006, 0.18, 8]} />
                <meshStandardMaterial color="#facc15" metalness={0.65} roughness={0.25} />
              </mesh>
            ))}
            {glassesReflectRed > 0.1 && (
              <>
                <mesh position={[0.008, 0.022, -0.095]}>
                  <sphereGeometry args={[0.015, 8, 8]} />
                  <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2.8} />
                </mesh>
                <mesh position={[0.008, 0.022, 0.055]}>
                  <sphereGeometry args={[0.015, 8, 8]} />
                  <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2.8} />
                </mesh>
              </>
            )}
          </group>
        )}

        <StickmanHairAndHat3D
          hat={hat}
          hairStyle={hairStyle}
          hairColor={hairColor}
          toonOutline={toonOutline}
          outlineColor={outlineColor}
        />
      </group>
    </group>
  );
};
