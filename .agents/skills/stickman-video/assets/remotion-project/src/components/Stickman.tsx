import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { JointPose } from "../lib/poses";
import { getSkinConfig } from "../skins";
import type { AccessoryType, ActionName, HandPropType, HatType, SkinId } from "../types/scene";

export type StickmanExpression = "neutral" | "happy" | "surprised" | "thinking" | "tired" | "inspired";

interface StickmanProps {
  pose: JointPose;
  facing?: "left" | "right";
  scale?: number;
  color?: string;
  outfitColor?: string;
  accessory?: AccessoryType;
  hat?: HatType;
  handProp?: HandPropType;
  activeAction?: ActionName;
  skin?: SkinId;
  mouthOpen?: number;
  expression?: StickmanExpression;
  emotionTags?: string[];
  label?: string;
  showLabel?: boolean;
  strokeWidth?: number;
}

const DEG_TO_RAD = Math.PI / 180;

function downLimbEnd(
  origin: { x: number; y: number },
  angleDeg: number,
  length: number,
): { x: number; y: number } {
  const rad = angleDeg * DEG_TO_RAD;
  return {
    x: origin.x + Math.sin(rad) * length,
    y: origin.y + Math.cos(rad) * length,
  };
}

function upSegmentEnd(
  origin: { x: number; y: number },
  angleDeg: number,
  length: number,
): { x: number; y: number } {
  const rad = angleDeg * DEG_TO_RAD;
  return {
    x: origin.x + Math.sin(rad) * length,
    y: origin.y - Math.cos(rad) * length,
  };
}

export const Stickman: React.FC<StickmanProps> = ({
  pose,
  facing = "right",
  scale = 1,
  color = "#111827",
  outfitColor = "#2563eb",
  accessory = "shirt",
  hat,
  handProp,
  activeAction,
  skin = "lidi",
  mouthOpen = 0,
  expression = "neutral",
  emotionTags = [],
  label,
  showLabel = false,
  strokeWidth,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const skinCfg = getSkinConfig(skin);
  const charSkin = skinCfg.character;
  const effStrokeWidth = strokeWidth ?? charSkin.strokeWidth;
  const effColor = charSkin.lineColorOverride ?? color;
  const effHeadStroke = charSkin.headStrokeOverride ?? effColor;
  const effOutfitColor = charSkin.outfitColorOverride ?? outfitColor;
  const effHat: HatType = hat ?? charSkin.defaultHat;
  const effHandProp: HandPropType = handProp ?? charSkin.optionalHandProp;

  const thighLen = 44;
  const shinLen = 44;
  const torsoLen = 72;
  const neckLen = 10;
  const headRadius = 27;
  const upperArmLen = 36;
  const forearmLen = 34;

  const baseHipY = -(thighLen + shinLen);
  const hip = { x: 0, y: baseHipY + pose.hipOffsetY };
  const shoulder = upSegmentEnd(hip, pose.torsoTilt, torsoLen);
  const headCenter = upSegmentEnd(
    shoulder,
    pose.torsoTilt + pose.headTilt,
    neckLen + headRadius,
  );

  // Arms
  const leftElbowPos = downLimbEnd(shoulder, pose.leftShoulder, upperArmLen);
  const leftHandPos = downLimbEnd(
    leftElbowPos,
    pose.leftShoulder + pose.leftElbow,
    forearmLen,
  );

  const rightElbowPos = downLimbEnd(shoulder, pose.rightShoulder, upperArmLen);
  const rightHandPos = downLimbEnd(
    rightElbowPos,
    pose.rightShoulder + pose.rightElbow,
    forearmLen,
  );

  // Legs
  const leftKneePos = downLimbEnd(hip, pose.leftHip, thighLen);
  const leftFootPos = downLimbEnd(
    leftKneePos,
    pose.leftHip + pose.leftKnee,
    shinLen,
  );

  const rightKneePos = downLimbEnd(hip, pose.rightHip, thighLen);
  const rightFootPos = downLimbEnd(
    rightKneePos,
    pose.rightHip + pose.rightKnee,
    shinLen,
  );

  const flipSign = facing === "left" ? -1 : 1;
  const mouthHeight = 2 + mouthOpen * 8.5;
  const headDeg = pose.torsoTilt + pose.headTilt;

  const tagsLower = emotionTags.map((t) => t.toLowerCase());
  const isTired = expression === "tired" || tagsLower.includes("tired") || tagsLower.includes("sleepy");
  const isCurious = expression === "thinking" || tagsLower.includes("curious") || tagsLower.includes("confused");
  const isSurprised = expression === "surprised" || tagsLower.includes("surprised") || tagsLower.includes("panic");
  const isHappy = expression === "happy" || tagsLower.includes("excited") || tagsLower.includes("happy");
  const isInspired = expression === "inspired" || tagsLower.includes("inspired") || tagsLower.includes("idea");

  const showMagnifyingGlass =
    effHandProp === "magnifying_glass" ||
    (effHandProp === "auto" &&
      activeAction !== "jump" &&
      activeAction !== "laugh" &&
      activeAction !== "shocked" &&
      activeAction !== "wave" &&
      activeAction !== "wake_startle" &&
      activeAction !== "lying_sleep" &&
      activeAction !== "lying_awake" &&
      activeAction !== "sit_in_bed" &&
      activeAction !== "check_phone" &&
      activeAction !== "read_book" &&
      activeAction !== "cover_ears" &&
      activeAction !== "yawn" &&
      activeAction !== "suppress_yawn" &&
      (isCurious ||
        isInspired ||
        activeAction === "think" ||
        activeAction === "point" ||
        activeAction === "shrug" ||
        activeAction === "look_up" ||
        activeAction === "sit" ||
        activeAction === "idle" ||
        activeAction === "walk" ||
        activeAction === "chew_gum"));

  const showPhoneProp = activeAction === "check_phone";
  const showBookProp = activeAction === "read_book";
  const showGumBubble = activeAction === "chew_gum";
  const isYawning = activeAction === "yawn";
  const isSuppressingYawn = activeAction === "suppress_yawn";
  const yawnMouthPulse = 0.72 + 0.28 * Math.sin(frame * 0.14);
  const isInBedAction =
    activeAction === "lying_sleep" ||
    activeAction === "lying_awake" ||
    activeAction === "wake_startle" ||
    activeAction === "sit_in_bed" ||
    activeAction === "check_phone";
  const isSleepingEyes = activeAction === "lying_sleep";

  // Compute safe forward-oriented magnifying glass angle so lens never occludes face or thought bubble
  const rawForearmDeg = -(pose.rightShoulder + pose.rightElbow);
  const magAngleDeg =
    activeAction === "think"
      ? -76
      : rawForearmDeg > -40
        ? -72
        : rawForearmDeg < -145
          ? -125
          : rawForearmDeg;
  const magOffsetX = activeAction === "think" ? 14 : 0;
  const magOffsetY = activeAction === "think" ? 4 : 0;

  // Deterministic emotion micro-animations
  const floatCycle = (frame % 45) / 45;
  const pulse = 0.85 + 0.15 * Math.sin(frame * 0.25);
  const bob = Math.sin(frame * 0.16) * 4;
  const sweatDropY = ((frame * 0.9) % 14);
  const jumpLiftPx = Math.max(0, -pose.hipOffsetY);
  const shadowScale = Math.max(0.55, 1 - jumpLiftPx / 120);

  return (
    <div
      style={{
        position: "relative",
        width: 280,
        height: 280,
        marginLeft: -140,
        marginTop: -260,
        pointerEvents: "none",
        scale: `${flipSign * scale * pose.squashX} ${scale * pose.squashY}`,
        transformOrigin: "140px 260px",
      }}
    >
      <svg
        width={280}
        height={280}
        viewBox="-140 -260 280 280"
        overflow="visible"
      >
        {/* Ground shadow directly locked to character stage coordinates (hidden while tucked in bed) */}
        {!isInBedAction && (
          <>
            <ellipse cx={2} cy={4} rx={48 * shadowScale} ry={8 * shadowScale} fill={charSkin.shadowColor} />
            <ellipse cx={2} cy={4} rx={32 * shadowScale} ry={5 * shadowScale} fill={charSkin.shadowColor} opacity={0.65} />
          </>
        )}

        {/* Brutal hard offset shadow silhouette */}
        {charSkin.hardShadowOffset ? (
          <g
            transform={`translate(${charSkin.hardShadowOffset.x}, ${charSkin.hardShadowOffset.y})`}
            stroke={charSkin.hardShadowOffset.color}
            strokeWidth={effStrokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            <polyline points={`${shoulder.x},${shoulder.y} ${leftElbowPos.x},${leftElbowPos.y} ${leftHandPos.x},${leftHandPos.y}`} />
            <polyline points={`${hip.x},${hip.y} ${leftKneePos.x},${leftKneePos.y} ${leftFootPos.x},${leftFootPos.y}`} />
            <line x1={hip.x} y1={hip.y} x2={shoulder.x} y2={shoulder.y} />
            <line x1={shoulder.x} y1={shoulder.y} x2={headCenter.x} y2={headCenter.y} />
            <polyline points={`${shoulder.x},${shoulder.y} ${rightElbowPos.x},${rightElbowPos.y} ${rightHandPos.x},${rightHandPos.y}`} />
            <polyline points={`${hip.x},${hip.y} ${rightKneePos.x},${rightKneePos.y} ${rightFootPos.x},${rightFootPos.y}`} />
            <circle cx={headCenter.x} cy={headCenter.y} r={headRadius} fill={charSkin.hardShadowOffset.color} />
          </g>
        ) : null}

        {/* Optional luminous/contrast rim halo behind limbs (detektif / glass) */}
        {charSkin.limbRimColor ? (
          <g
            stroke={charSkin.limbRimColor}
            strokeWidth={effStrokeWidth + (charSkin.limbRimWidthExtra ?? 4)}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            <polyline points={`${shoulder.x},${shoulder.y} ${leftElbowPos.x},${leftElbowPos.y} ${leftHandPos.x},${leftHandPos.y}`} />
            <polyline points={`${hip.x},${hip.y} ${leftKneePos.x},${leftKneePos.y} ${leftFootPos.x},${leftFootPos.y}`} />
            <line x1={hip.x} y1={hip.y} x2={shoulder.x} y2={shoulder.y} />
            <line x1={shoulder.x} y1={shoulder.y} x2={headCenter.x} y2={headCenter.y} />
            <polyline points={`${shoulder.x},${shoulder.y} ${rightElbowPos.x},${rightElbowPos.y} ${rightHandPos.x},${rightHandPos.y}`} />
            <polyline points={`${hip.x},${hip.y} ${rightKneePos.x},${rightKneePos.y} ${rightFootPos.x},${rightFootPos.y}`} />
          </g>
        ) : null}

        {/* Back/left limbs */}
        <g
          stroke={effColor}
          strokeWidth={effStrokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={0.88}
        >
          <polyline
            points={`${shoulder.x},${shoulder.y} ${leftElbowPos.x},${leftElbowPos.y} ${leftHandPos.x},${leftHandPos.y}`}
          />
          <polyline
            points={`${hip.x},${hip.y} ${leftKneePos.x},${leftKneePos.y} ${leftFootPos.x},${leftFootPos.y}`}
          />
          {/* Subtle rounded shoe cap on back foot */}
          <circle cx={leftFootPos.x + 4} cy={leftFootPos.y} r={4.5} fill={effColor} stroke="none" />
        </g>

        {/* Torso & Neck */}
        <line
          x1={hip.x}
          y1={hip.y}
          x2={shoulder.x}
          y2={shoulder.y}
          stroke={effColor}
          strokeWidth={effStrokeWidth}
          strokeLinecap="round"
        />
        <line
          x1={shoulder.x}
          y1={shoulder.y}
          x2={headCenter.x}
          y2={headCenter.y}
          stroke={effColor}
          strokeWidth={effStrokeWidth * 0.9}
          strokeLinecap="round"
        />

        {/* Colorful Torso Outfit Accent (shirt / vest / tie / detective trench collar) */}
        {accessory !== "none" && (
          <g transform={`translate(${hip.x}, ${hip.y}) rotate(${pose.torsoTilt})`}>
            <path
              d={`M -15 -6 L -19 ${-torsoLen + 4} Q 0 ${-torsoLen - 6} 19 ${-torsoLen + 4} L 15 -6 Q 0 -2 -15 -6 Z`}
              fill={effOutfitColor}
              stroke={effHeadStroke}
              strokeWidth={4.2}
              strokeLinejoin="round"
            />
            {/* Highlight sheen on shirt */}
            <path
              d={`M -10 -14 L -12 ${-torsoLen + 14}`}
              stroke="rgba(255,255,255,0.42)"
              strokeWidth={3.2}
              strokeLinecap="round"
            />
            {charSkin.trenchCollar && (
              <g>
                <polygon
                  points={`-13,${-torsoLen + 3} -2,${-torsoLen + 26} -17,${-torsoLen + 22}`}
                  fill="#b45309"
                  stroke={effHeadStroke}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
                <polygon
                  points={`13,${-torsoLen + 3} 2,${-torsoLen + 26} 17,${-torsoLen + 22}`}
                  fill="#b45309"
                  stroke={effHeadStroke}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
                <line
                  x1={-15}
                  y1={-22}
                  x2={15}
                  y2={-22}
                  stroke="#78350f"
                  strokeWidth={5}
                  strokeLinecap="round"
                />
                <rect x={-4} y={-25} width={8} height={6} rx={1.5} fill="#facc15" stroke="#0f172a" strokeWidth={1.6} />
              </g>
            )}
            {accessory === "vest" && !charSkin.trenchCollar && (
              <path
                d={`M -7 ${-torsoLen + 4} L 0 ${-torsoLen + 26} L 7 ${-torsoLen + 4} Z`}
                fill="#ffffff"
                stroke={effHeadStroke}
                strokeWidth={2.4}
              />
            )}
            {accessory === "tie" && (
              <g>
                <path
                  d={`M -6 ${-torsoLen + 4} L 0 ${-torsoLen + 16} L 6 ${-torsoLen + 4} Z`}
                  fill="#ffffff"
                />
                <polygon
                  points={`0,${-torsoLen + 14} 4,${-torsoLen + 36} 0,${-torsoLen + 46} -4,${-torsoLen + 36}`}
                  fill="#ef4444"
                  stroke={effHeadStroke}
                  strokeWidth={2}
                />
              </g>
            )}
          </g>
        )}

        {/* Front/right limbs */}
        <g
          stroke={effColor}
          strokeWidth={effStrokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          <polyline
            points={`${shoulder.x},${shoulder.y} ${rightElbowPos.x},${rightElbowPos.y} ${rightHandPos.x},${rightHandPos.y}`}
          />
          <polyline
            points={`${hip.x},${hip.y} ${rightKneePos.x},${rightKneePos.y} ${rightFootPos.x},${rightFootPos.y}`}
          />
          {/* Subtle rounded shoe cap on front foot matching limb color */}
          <circle cx={rightFootPos.x + 4} cy={rightFootPos.y} r={4.5} fill={effColor} stroke="none" />
        </g>

        {/* Optional Detective Magnifying Glass in right hand */}
        {showMagnifyingGlass && (
          <g transform={`translate(${rightHandPos.x + magOffsetX}, ${rightHandPos.y + magOffsetY}) rotate(${magAngleDeg})`}>
            {/* Handle */}
            <line
              x1={0}
              y1={-2}
              x2={0}
              y2={20}
              stroke="#78350f"
              strokeWidth={6}
              strokeLinecap="round"
            />
            <line
              x1={0}
              y1={-2}
              x2={0}
              y2={20}
              stroke="#0f172a"
              strokeWidth={2}
              strokeLinecap="round"
              opacity={0.45}
            />
            {/* Brass collar */}
            <rect x={-3.5} y={17} width={7} height={6} rx={2} fill="#facc15" stroke="#0f172a" strokeWidth={2} />
            {/* Lens rim & translucent glass */}
            <circle cx={0} cy={38} r={16} fill="rgba(186, 230, 253, 0.45)" stroke="#0f172a" strokeWidth={5.5} />
            <circle cx={0} cy={38} r={16} fill="none" stroke="#eab308" strokeWidth={3} />
            {/* Specular highlight */}
            <path d="M -8 32 Q -3 27 5 30" stroke="#ffffff" strokeWidth={2.5} strokeLinecap="round" fill="none" opacity={0.9} />
          </g>
        )}

        {/* Optional Glowing Phone in right hand (for check_phone) */}
        {showPhoneProp && (
          <g transform={`translate(${rightHandPos.x + 2}, ${rightHandPos.y - 4})`}>
            {/* Blue screen light beam onto face */}
            <polygon
              points="0,-6 -44,-72 -6,-82 8,-6"
              fill="rgba(56, 189, 248, 0.34)"
            />
            <g transform="rotate(-24)">
              <rect x={-7} y={-16} width={14} height={24} rx={3} fill="#0f172a" stroke="#38bdf8" strokeWidth={2.5} />
              <rect x={-5} y={-13} width={10} height={17} rx={1.5} fill="#7dd3fc" />
              <line x1={-3} y1={-8} x2={3} y2={-8} stroke="#0284c7" strokeWidth={1.8} />
            </g>
          </g>
        )}

        {/* Optional Open Book in hands (for read_book) */}
        {showBookProp && (
          <g transform={`translate(${rightHandPos.x + 4}, ${rightHandPos.y - 2}) rotate(-12)`}>
            <polygon points="-24,-10 0,-4 0,14 -24,8" fill="#fef3c7" stroke="#78350f" strokeWidth={2.6} strokeLinejoin="round" />
            <polygon points="0,-4 24,-10 24,8 0,14" fill="#fffbeb" stroke="#78350f" strokeWidth={2.6} strokeLinejoin="round" />
            <line x1={-18} y1={-2} x2={-5} y2={1} stroke="#d97706" strokeWidth={1.6} />
            <line x1={-18} y1={3} x2={-5} y2={6} stroke="#d97706" strokeWidth={1.6} />
            <line x1={5} y1={1} x2={18} y2={-2} stroke="#d97706" strokeWidth={1.6} />
            <line x1={5} y1={6} x2={18} y2={3} stroke="#d97706" strokeWidth={1.6} />
          </g>
        )}

        {/* Head & facial expression */}
        <g transform={`translate(${headCenter.x}, ${headCenter.y}) rotate(${headDeg})`}>
          {/* Soft head fill + crisp outline */}
          <circle
            cx={0}
            cy={0}
            r={headRadius}
            fill={charSkin.headFillColor}
            stroke={effHeadStroke}
            strokeWidth={effStrokeWidth * 0.88}
          />

          {/* Optional headband accessory */}
          {accessory === "headband" && (
            <path
              d="M -25 -10 Q 0 -17 25 -10"
              stroke={effOutfitColor}
              strokeWidth={6}
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Deerstalker Detective Cap (Siliditahu Mascot) */}
          {effHat === "deerstalker" && (
            <g>
              {/* Back brim */}
              <path
                d="M -18 -17 Q -34 -16 -38 -9 Q -25 -10 -15 -14 Z"
                fill="#78350f"
                stroke="#0f172a"
                strokeWidth={3.2}
                strokeLinejoin="round"
              />
              {/* Main domed crown */}
              <path
                d="M -25 -16 C -25 -38 -12 -45 0 -45 C 12 -45 25 -38 25 -16 Z"
                fill="#b45309"
                stroke="#0f172a"
                strokeWidth={3.6}
                strokeLinejoin="round"
              />
              {/* Subtle tweed cross-stripe */}
              <path d="M -14 -37 Q 0 -30 14 -37" stroke="#78350f" strokeWidth={2.4} fill="none" opacity={0.6} />
              <path d="M -21 -26 Q 0 -22 21 -26" stroke="#78350f" strokeWidth={2.2} fill="none" opacity={0.55} />
              {/* Gold detective hatband */}
              <path
                d="M -25 -18 Q 0 -15 25 -18 L 24 -14 Q 0 -11 -24 -14 Z"
                fill="#eab308"
                stroke="#0f172a"
                strokeWidth={2.2}
              />
              {/* Folded ear-flap tucked cleanly behind forehead */}
              <path
                d="M -16 -18 C -18 -31 -8 -39 0 -43 C 4 -35 1 -24 -7 -16 Z"
                fill="#92400e"
                stroke="#0f172a"
                strokeWidth={2.8}
                strokeLinejoin="round"
              />
              {/* Top ribbon bow */}
              <circle cx={0} cy={-45} r={4} fill="#eab308" stroke="#0f172a" strokeWidth={2.2} />
              {/* Front brim visor */}
              <path
                d="M 15 -16 Q 29 -16 39 -10 Q 26 -9 14 -13 Z"
                fill="#78350f"
                stroke="#0f172a"
                strokeWidth={3.2}
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* Writer / LLM Beret Cap */}
          {effHat === "writer_cap" && (
            <g>
              <path
                d="M -26 -17 C -30 -36 -8 -44 10 -40 C 26 -37 32 -25 26 -16 Z"
                fill="#2563eb"
                stroke="#0f172a"
                strokeWidth={3.2}
                strokeLinejoin="round"
              />
              <line x1={0} y1={-40} x2={4} y2={-47} stroke="#0f172a" strokeWidth={3.2} strokeLinecap="round" />
              <path d="M -25 -17 Q 0 -13 26 -17" stroke="#facc15" strokeWidth={4} fill="none" strokeLinecap="round" />
            </g>
          )}

          {/* Camera Lens Helm (Vision Model) */}
          {effHat === "camera_lens" && (
            <g>
              <rect x={-26} y={-40} width={52} height={24} rx={8} fill="#1e293b" stroke="#0f172a" strokeWidth={3.2} />
              <circle cx={14} cy={-28} r={11} fill="#38bdf8" stroke="#0f172a" strokeWidth={3} />
              <circle cx={14} cy={-28} r={5} fill="#0f172a" />
              <circle cx={16} cy={-30} r={2} fill="#ffffff" />
              <rect x={-18} y={-46} width={16} height={6} rx={2} fill="#ef4444" stroke="#0f172a" strokeWidth={2} />
            </g>
          )}

          {/* Futuristic Visor (Multimodal Model) */}
          {effHat === "visor_futuristic" && (
            <g>
              <path
                d="M -24 -18 C -24 -39 24 -39 24 -18 Z"
                fill="#7c3aed"
                stroke="#0f172a"
                strokeWidth={3.2}
              />
              <rect x={-4} y={-12} width={32} height={13} rx={6} fill="#22d3ee" stroke="#0f172a" strokeWidth={2.6} opacity={0.92} />
              <line x1={2} y1={-6} x2={22} y2={-6} stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" opacity={0.85} />
            </g>
          )}

          {/* Coder Headset (Code Model / Coder Agent) */}
          {effHat === "coder_headset" && (
            <g>
              <path
                d="M -26 -2 C -28 -34 28 -34 26 -2"
                fill="none"
                stroke="#10b981"
                strokeWidth={6}
                strokeLinecap="round"
              />
              <rect x={-31} y={-10} width={10} height={20} rx={4} fill="#0f172a" stroke="#10b981" strokeWidth={2.4} />
              <rect x={21} y={-10} width={10} height={20} rx={4} fill="#0f172a" stroke="#10b981" strokeWidth={2.4} />
              <path d="M 24 6 Q 24 17 12 16" fill="none" stroke="#0f172a" strokeWidth={3} strokeLinecap="round" />
              <circle cx={11} cy={16} r={3} fill="#10b981" />
            </g>
          )}

          {/* Magnet Helm (Embedding Model) */}
          {effHat === "magnet_helm" && (
            <g>
              <path
                d="M -24 -18 C -24 -36 24 -36 24 -18 Z"
                fill="#475569"
                stroke="#0f172a"
                strokeWidth={3.2}
              />
              <path
                d="M -12 -32 L -12 -46 A 12 12 0 0 1 12 -46 L 12 -32"
                fill="none"
                stroke="#ef4444"
                strokeWidth={7}
                strokeLinecap="butt"
              />
              <rect x={-15.5} y={-37} width={7} height={7} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
              <rect x={8.5} y={-37} width={7} height={7} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            </g>
          )}

          {/* Architect Hardhat (Architect Agent / Stack Builder) */}
          {effHat === "architect_hardhat" && (
            <g>
              <path
                d="M -26 -17 C -26 -40 26 -40 26 -17 Z"
                fill="#facc15"
                stroke="#0f172a"
                strokeWidth={3.4}
                strokeLinejoin="round"
              />
              <rect x={-29} y={-19} width={60} height={6} rx={3} fill="#eab308" stroke="#0f172a" strokeWidth={2.6} />
              <rect x={-5} y={-40} width={10} height={21} rx={3} fill="#fef08a" stroke="#0f172a" strokeWidth={2} />
            </g>
          )}

          {/* QA Cap (QA Tester Agent) */}
          {effHat === "qa_cap" && (
            <g>
              <path
                d="M -25 -17 C -25 -37 25 -37 25 -17 Z"
                fill="#ec4899"
                stroke="#0f172a"
                strokeWidth={3.2}
              />
              <path d="M 14 -17 L 36 -13 Q 26 -9 12 -14 Z" fill="#be185d" stroke="#0f172a" strokeWidth={2.6} />
              <path d="M -8 -28 L -2 -22 L 9 -33" fill="none" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}

          {/* Rosy cheeks when happy/excited */}
          {(isHappy || isInspired) && (
            <g fill="rgba(244, 114, 182, 0.45)">
              <ellipse cx={0} cy={6} rx={5.5} ry={3.2} />
              <ellipse cx={20} cy={6} rx={4.5} ry={3} />
            </g>
          )}

          {/* Eyes */}
          {isSleepingEyes ? (
            <g>
              {/* Peaceful closed sleeping eyelids */}
              <path d="M 3 -3 Q 6.5 1 10 -3" stroke={effHeadStroke} strokeWidth={3.2} strokeLinecap="round" fill="none" />
              <path d="M 13 -3 Q 16.5 1 20 -3" stroke={effHeadStroke} strokeWidth={3.2} strokeLinecap="round" fill="none" />
            </g>
          ) : isTired ? (
            <g>
              {/* Droopy half-closed eyes */}
              <path d="M 3 -4 Q 6.5 -1 10 -4" stroke={effHeadStroke} strokeWidth={2.8} strokeLinecap="round" fill="none" />
              <path d="M 13 -4 Q 16.5 -1 20 -4" stroke={effHeadStroke} strokeWidth={2.8} strokeLinecap="round" fill="none" />
              {/* Under-eye dark circles (kantung mata) */}
              <path d="M 3 1 Q 6.5 4.5 10 1" stroke="#6366f1" strokeWidth={2.2} strokeLinecap="round" fill="none" opacity={0.85} />
              <path d="M 13 1 Q 16.5 4.5 20 1" stroke="#6366f1" strokeWidth={2.2} strokeLinecap="round" fill="none" opacity={0.85} />
            </g>
          ) : isHappy ? (
            <g>
              {/* Sparkling bright eyes */}
              <circle cx={6.5} cy={-4} r={3.6} fill={effHeadStroke} />
              <circle cx={16.5} cy={-4} r={3.6} fill={effHeadStroke} />
              <circle cx={7.6} cy={-5.3} r={1.3} fill="#ffffff" />
              <circle cx={17.6} cy={-5.3} r={1.3} fill="#ffffff" />
            </g>
          ) : isSurprised ? (
            <g>
              <circle cx={6.5} cy={-4} r={4.2} fill="#ffffff" stroke={effHeadStroke} strokeWidth={2.2} />
              <circle cx={16.5} cy={-4} r={4.2} fill="#ffffff" stroke={effHeadStroke} strokeWidth={2.2} />
              <circle cx={7.2} cy={-4} r={1.8} fill={effHeadStroke} />
              <circle cx={17.2} cy={-4} r={1.8} fill={effHeadStroke} />
            </g>
          ) : (
            <g>
              <circle cx={6.5} cy={-4} r={3} fill={effHeadStroke} />
              <circle cx={16.5} cy={-4} r={3} fill={effHeadStroke} />
              <circle cx={7.3} cy={-5} r={0.9} fill="#ffffff" />
              <circle cx={17.3} cy={-5} r={0.9} fill="#ffffff" />
            </g>
          )}

          {/* Eyebrows */}
          {isSurprised && (
            <g stroke={effHeadStroke} strokeWidth={2.5} strokeLinecap="round" fill="none">
              <path d="M 3 -12 Q 6.5 -16 10 -12" />
              <path d="M 13 -12 Q 16.5 -16 20 -12" />
            </g>
          )}
          {isCurious && !isTired && (
            <g stroke={effHeadStroke} strokeWidth={2.5} strokeLinecap="round" fill="none">
              <line x1={3} y1={-10} x2={9.5} y2={-9} />
              <path d="M 13 -12 Q 16.5 -15.5 20 -12" />
            </g>
          )}
          {isTired && (
            <g stroke={effHeadStroke} strokeWidth={2.2} strokeLinecap="round" fill="none">
              <line x1={3} y1={-9} x2={9.5} y2={-11} />
              <line x1={13} y1={-11} x2={20} y2={-9} />
            </g>
          )}

          {/* Sweat drop when surprised/overworked */}
          {isSurprised && (
            <path
              d={`M -16 ${-10 + sweatDropY * 0.4} Q -20 ${-2 + sweatDropY * 0.4} -16 ${2 + sweatDropY * 0.4} Q -12 ${-2 + sweatDropY * 0.4} -16 ${-10 + sweatDropY * 0.4} Z`}
              fill="#38bdf8"
              stroke="#0284c7"
              strokeWidth={1.6}
            />
          )}

          {/* Mouth: animated by word timestamps (with lively chew bounce during chew_gum or wide yawn during yawn) */}
          {isYawning ? (
            <g>
              <ellipse
                cx={11.5}
                cy={11.5}
                rx={6.8}
                ry={8.4 * yawnMouthPulse + 2.5}
                fill={effHeadStroke}
              />
              <ellipse
                cx={11.5}
                cy={15.0}
                rx={4.2}
                ry={3.2 * yawnMouthPulse}
                fill="#ef4444"
                opacity={0.78}
              />
              <path
                d={`M ${24} ${7 - floatCycle * 6} Q ${29} ${11 - floatCycle * 6} ${25} ${16 - floatCycle * 6}`}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={2.2}
                strokeLinecap="round"
                opacity={0.75 * (1 - floatCycle * 0.5)}
              />
            </g>
          ) : isSuppressingYawn ? (
            <ellipse cx={11.5} cy={10.5} rx={3.6} ry={2.2} fill={effHeadStroke} />
          ) : showGumBubble ? (
            <g transform={`translate(11.5, 10.5) scale(1, ${0.85 + 0.3 * Math.abs(Math.sin(frame * 0.34))})`}>
              <ellipse cx={0} cy={0} rx={5.2} ry={3.4} fill={effHeadStroke} />
              <g transform="translate(10, 0)">
                <circle
                  cx={4}
                  cy={0}
                  r={5.2 + 3.8 * Math.abs(Math.sin(frame * 0.30))}
                  fill="rgba(244, 114, 182, 0.90)"
                  stroke="#be185d"
                  strokeWidth={2}
                />
                <circle cx={2.2} cy={-2} r={1.8} fill="rgba(255, 255, 255, 0.8)" />
              </g>
            </g>
          ) : mouthOpen > 0.08 ? (
            <ellipse
              cx={11.5}
              cy={10.5}
              rx={5.8}
              ry={mouthHeight * 0.65}
              fill={effHeadStroke}
            />
          ) : isHappy ? (
            <path
              d="M 5 8 Q 11.5 16 18 8"
              stroke={effHeadStroke}
              strokeWidth={2.8}
              strokeLinecap="round"
              fill="none"
            />
          ) : isSurprised ? (
            <circle cx={11.5} cy={10.5} r={4.2} fill="none" stroke={effHeadStroke} strokeWidth={2.6} />
          ) : isTired ? (
            <path
              d="M 6 12 Q 11.5 8.5 17 12"
              stroke={effHeadStroke}
              strokeWidth={2.6}
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            <line
              x1={6}
              y1={10.5}
              x2={17}
              y2={10.5}
              stroke={effHeadStroke}
              strokeWidth={2.6}
              strokeLinecap="round"
            />
          )}
        </g>

        {/* Emotion floating micro-VFX around head (zzz_float, question_bounce, idea_sparks) */}
        {isTired && (
          <g
            transform={`translate(${headCenter.x + 28 * flipSign}, ${headCenter.y - 26}) scale(${flipSign}, 1)`}
            fontFamily="system-ui, sans-serif"
            fontWeight={900}
            fill={skinCfg.id === "detektif" || skinCfg.id === "glass" ? "#facc15" : "#4f46e5"}
          >
            <text
              x={Math.sin(frame * 0.12) * 3}
              y={-floatCycle * 20}
              fontSize={19}
              opacity={1 - floatCycle * 0.65}
            >
              Z
            </text>
            <text
              x={14 + Math.cos(frame * 0.12) * 3}
              y={-12 - ((floatCycle + 0.33) % 1) * 19}
              fontSize={15}
              opacity={0.9 - ((floatCycle + 0.33) % 1) * 0.6}
            >
              z
            </text>
            <text
              x={24}
              y={-22 - ((floatCycle + 0.66) % 1) * 16}
              fontSize={11}
              opacity={0.85 - ((floatCycle + 0.66) % 1) * 0.6}
            >
              z
            </text>
          </g>
        )}

        {isCurious && !isTired && (
          <g
            transform={`translate(${headCenter.x + (effHat === "deerstalker" ? 36 : 28) * flipSign}, ${headCenter.y - (effHat === "deerstalker" ? 44 : 32) + bob}) scale(${flipSign * (0.75 + 0.25 * spring({ frame: frame % 45, fps, config: { damping: 10, stiffness: 220, mass: 0.5 } }))}, ${0.75 + 0.25 * spring({ frame: frame % 45, fps, config: { damping: 10, stiffness: 220, mass: 0.5 } })})`}
          >
            <circle cx={0} cy={0} r={13} fill="#fef3c7" stroke="#f59e0b" strokeWidth={2.5} />
            <text
              x={0}
              y={6}
              textAnchor="middle"
              fontFamily="system-ui, sans-serif"
              fontSize={18}
              fontWeight={900}
              fill="#d97706"
            >
              ?
            </text>
          </g>
        )}

        {(isInspired || isHappy) && (
          <g
            transform={`translate(${headCenter.x}, ${headCenter.y - (effHat === "deerstalker" ? 56 : 42)}) scale(${pulse})`}
            stroke="#f59e0b"
            strokeWidth={3.2}
            strokeLinecap="round"
          >
            <line x1={-22} y1={4} x2={-30} y2={-4} />
            <line x1={0} y1={-4} x2={0} y2={-16} />
            <line x1={22} y1={4} x2={30} y2={-4} />
            <circle cx={-16} cy={-12} r={2.2} fill="#facc15" stroke="none" />
            <circle cx={16} cy={-12} r={2.2} fill="#facc15" stroke="none" />
          </g>
        )}
      </svg>

      {showLabel && label ? (
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: -14,
            transform: `translateX(-50%) scaleX(${flipSign})`,
            fontFamily: "system-ui, -apple-system, sans-serif",
            fontSize: 18,
            fontWeight: 700,
            color: charSkin.labelTextColor,
            backgroundColor: charSkin.labelBg,
            padding: "2px 10px",
            borderRadius: skinCfg.id === "brutal" ? 4 : 999,
            border: `1.5px solid ${charSkin.labelBorderColor}`,
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};
