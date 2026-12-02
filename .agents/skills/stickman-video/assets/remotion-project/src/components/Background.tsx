import React, { useId } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { getSkinConfig } from "../skins";
import type { BackgroundType, SkinId } from "../types/scene";

export type BackgroundLayerType = "all" | "far_bg" | "mid_bg" | "stage_floor" | "foreground";

interface BackgroundProps {
  type: BackgroundType;
  width: number;
  height: number;
  layer?: BackgroundLayerType;
  skin?: SkinId;
  doorOpenAtSec?: number;
  moodStage?: string;
}

export function getBackdropBaseColor(type: BackgroundType, skin?: SkinId): string {
  return getSkinConfig(skin).background.palettes[type].mid;
}

const PARTICLE_SEEDS = [
  { x: 0.1, y: 0.14, r: 5, speed: 0.8, phase: 0.2 },
  { x: 0.24, y: 0.52, r: 7, speed: 1.1, phase: 1.4 },
  { x: 0.38, y: 0.22, r: 4, speed: 0.9, phase: 2.6 },
  { x: 0.56, y: 0.48, r: 6, speed: 1.3, phase: 0.8 },
  { x: 0.72, y: 0.18, r: 5, speed: 0.7, phase: 3.1 },
  { x: 0.86, y: 0.54, r: 8, speed: 1.0, phase: 1.9 },
  { x: 0.16, y: 0.66, r: 4, speed: 1.2, phase: 4.0 },
  { x: 0.88, y: 0.32, r: 6, speed: 0.85, phase: 2.1 },
];

export const Background: React.FC<BackgroundProps> = ({
  type,
  width,
  height,
  layer = "all",
  skin = "lidi",
  doorOpenAtSec,
  moodStage,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sceneSec = frame / Math.max(1, fps);
  const uid = useId().replace(/:/g, "");
  const isPortrait = height > width;
  const floorY = isPortrait ? Math.round(height * 0.72) : Math.round(height * 0.76);
  const skinCfg = getSkinConfig(skin);
  const pal = skinCfg.background.palettes[type];
  const patternStyle = skinCfg.background.patternStyle;
  const spotlight = skinCfg.background.spotlight;
  const winStroke = skinCfg.background.windowFrameColor ?? "#f8fafc";
  const inkStroke = skinCfg.background.furnitureOutlineColor ?? "#0f172a";
  const swScale = skinCfg.background.furnitureOutlineWidthScale ?? 1;

  const stageTop = isPortrait ? Math.round(height * 0.40) : Math.round(height * 0.12);
  const stageH = floorY - stageTop;
  const driftX = Math.sin(frame * 0.03) * 18;

  // Generous overscan coordinates for pan/tilt/shake/dutch_tilt/whip_pan safety
  const ox = -width * 0.75;
  const oy = -height * 0.75;
  const ow = width * 2.5;
  const oh = height * 2.5;

  const showFar = layer === "all" || layer === "far_bg";
  const showMid = layer === "all" || layer === "mid_bg";
  const showStage = layer === "all" || layer === "stage_floor";
  const showFg = layer === "all" || layer === "foreground";

  return (
    <AbsoluteFill style={{ overflow: "visible", pointerEvents: "none" }}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        overflow="visible"
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <linearGradient id={`wall-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pal.top} />
            <stop offset="48%" stopColor={pal.mid} />
            <stop offset="100%" stopColor={pal.bottom} />
          </linearGradient>
          <linearGradient id={`floor-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pal.floorTop} />
            <stop offset="100%" stopColor={pal.floorBottom} />
          </linearGradient>
          {patternStyle === "dots" && (
            <pattern id={`dots-${uid}`} width="36" height="36" patternUnits="userSpaceOnUse">
              <circle cx="18" cy="18" r="2.2" fill={pal.dotColor} />
            </pattern>
          )}
          {patternStyle === "noir_grid" && (
            <pattern id={`dots-${uid}`} width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke={pal.dotColor} strokeWidth="1" opacity="0.55" />
              <circle cx="24" cy="24" r="1.8" fill={pal.dotColor} />
            </pattern>
          )}
          {patternStyle === "brutal_grid" && (
            <pattern id={`dots-${uid}`} width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke={pal.dotColor} strokeWidth="1.6" />
              <rect x="18" y="18" width="4" height="4" fill={pal.dotColor} />
            </pattern>
          )}
          {patternStyle === "cyber_grid" && (
            <pattern id={`dots-${uid}`} width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M 44 0 L 0 0 0 44" fill="none" stroke={pal.dotColor} strokeWidth="1.1" opacity="0.7" />
              <circle cx="0" cy="0" r="2" fill={pal.dotColor} />
            </pattern>
          )}
          <radialGradient id={`lamp-${uid}`} cx="50%" cy="0%" r="85%">
            <stop offset="0%" stopColor="rgba(254, 240, 138, 0.58)" />
            <stop offset="100%" stopColor="rgba(254, 240, 138, 0)" />
          </radialGradient>
          {spotlight?.enabled && (
            <>
              <linearGradient id={`spot-beam-${uid}`} x1="0.5" y1="0" x2="0.5" y2="1">
                <stop offset="0%" stopColor={spotlight.color} stopOpacity={spotlight.coreOpacity * 1.15} />
                <stop offset="62%" stopColor={spotlight.color} stopOpacity={spotlight.coreOpacity * 0.72} />
                <stop offset="100%" stopColor={spotlight.color} stopOpacity={spotlight.edgeOpacity} />
              </linearGradient>
              <radialGradient id={`spot-pool-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={spotlight.color} stopOpacity={spotlight.coreOpacity * 1.25} />
                <stop offset="65%" stopColor={spotlight.color} stopOpacity={spotlight.coreOpacity * 0.4} />
                <stop offset="100%" stopColor={spotlight.color} stopOpacity={0} />
              </radialGradient>
            </>
          )}
        </defs>

        {/* ==================== LAYER 1: FAR_BG (0.25x Parallax) ==================== */}
        {showFar && (
          <g>
            {/* Full-overscan gradient wall + pattern */}
            <rect x={ox} y={oy} width={ow} height={oh} fill={`url(#wall-${uid})`} />
            <rect x={ox} y={oy} width={ow} height={oh} fill={`url(#dots-${uid})`} opacity={skinCfg.background.patternOpacity} />

            {/* Subtle far geometric halo arcs */}
            <circle
              cx={width * 0.14}
              cy={height * 0.18}
              r={width * 0.30}
              fill={skinCfg.background.haloColor}
              opacity={skinCfg.background.haloOpacity}
            />
            <circle
              cx={width * 0.88}
              cy={height * 0.36}
              r={width * 0.24}
              fill={skinCfg.background.haloColor}
              opacity={skinCfg.background.haloOpacity * 0.9}
            />

            {type === "outdoor_field" && (
              <g>
                <circle cx={width * 0.84} cy={height * 0.14} r={66} fill="rgba(253, 224, 71, 0.3)" />
                <circle cx={width * 0.84} cy={height * 0.14} r={42} fill="#fde047" stroke="#eab308" strokeWidth={5} />
                <g fill="#ffffff" opacity={0.92} transform={`translate(${driftX}, 0)`}>
                  <ellipse cx={width * 0.20} cy={height * 0.16} rx={58} ry={24} />
                  <circle cx={width * 0.17} cy={height * 0.145} r={26} />
                  <circle cx={width * 0.22} cy={height * 0.14} r={30} />
                </g>
                <polygon
                  points={`${-width * 0.2},${floorY} ${width * 0.22},${floorY - 210} ${width * 0.54},${floorY}`}
                  fill="#7dd3fc"
                  opacity={0.55}
                />
                <polygon
                  points={`${width * 0.34},${floorY} ${width * 0.68},${floorY - 240} ${width * 1.15},${floorY}`}
                  fill="#38bdf8"
                  opacity={0.48}
                />
              </g>
            )}

            {type === "night_sky" && (
              <g>
                <path
                  d={`M ${ox} ${stageTop + stageH * 0.22} Q ${width * 0.3} ${stageTop + Math.sin(frame * 0.05) * 28} ${width * 0.65} ${stageTop + stageH * 0.26} T ${width * 1.6} ${stageTop + stageH * 0.14} L ${width * 1.6} ${stageTop + stageH * 0.55} L ${ox} ${stageTop + stageH * 0.55} Z`}
                  fill="rgba(52, 211, 153, 0.22)"
                />
                <circle cx={width * 0.80} cy={stageTop + stageH * 0.18} r={54} fill="rgba(254, 240, 138, 0.2)" />
                <circle cx={width * 0.80} cy={stageTop + stageH * 0.18} r={36} fill="#fef08a" />
              </g>
            )}

            {type === "neural_space" && (
              <g opacity={0.45}>
                {[
                  { x1: 0.14, y1: 0.22, x2: 0.36, y2: 0.14 },
                  { x1: 0.36, y1: 0.14, x2: 0.64, y2: 0.25 },
                  { x1: 0.64, y1: 0.25, x2: 0.86, y2: 0.18 },
                  { x1: 0.22, y1: 0.44, x2: 0.52, y2: 0.36 },
                  { x1: 0.52, y1: 0.36, x2: 0.78, y2: 0.48 },
                ].map((e, i) => (
                  <g key={`ns-${i}`}>
                    <line
                      x1={width * e.x1}
                      y1={height * e.y1}
                      x2={width * e.x2}
                      y2={height * e.y2}
                      stroke="#facc15"
                      strokeWidth={2}
                      strokeDasharray="6 6"
                    />
                    <circle cx={width * e.x1} cy={height * e.y1} r={5} fill="#38bdf8" />
                    <circle cx={width * e.x2} cy={height * e.y2} r={5} fill="#facc15" />
                  </g>
                ))}
              </g>
            )}

            {/* Ambient Floating Particles */}
            {PARTICLE_SEEDS.map((p, idx) => {
              const yOffset = ((frame * p.speed + p.phase * 30) % 70) - 35;
              const opacity = 0.25 + 0.35 * Math.abs(Math.sin(frame * 0.06 + p.phase));
              return (
                <circle
                  key={`particle-${idx}`}
                  cx={width * p.x}
                  cy={height * p.y + yOffset}
                  r={p.r}
                  fill={type === "outdoor_field" ? "#fef08a" : skinCfg.background.particleColor}
                  opacity={opacity}
                />
              );
            })}
          </g>
        )}

        {/* ==================== LAYER 2: MID_BG (0.60x Parallax) ==================== */}
        {showMid && (
          <g>
            {spotlight?.enabled && (
              <g>
                <polygon
                  points={`${width * 0.44},${oy} ${width * 0.52},${oy} ${width * 0.88},${floorY + 28} ${width * 0.06},${floorY + 28}`}
                  fill={`url(#spot-beam-${uid})`}
                />
              </g>
            )}
            {type === "office" && (
              <g>
                <rect x={ox} y={stageTop + stageH * 0.56} width={ow} height={stageH * 0.8} fill="rgba(99, 102, 241, 0.18)" />
                <line x1={ox} y1={stageTop + stageH * 0.56} x2={width * 1.6} y2={stageTop + stageH * 0.56} stroke={winStroke === "#f8fafc" ? "#818cf8" : winStroke} strokeWidth={4 * swScale} />
                <g>
                  <rect
                    x={width * 0.08}
                    y={stageTop + stageH * 0.08}
                    width={width * 0.26}
                    height={stageH * 0.42}
                    rx={14}
                    fill="#1e1b4b"
                    stroke={winStroke}
                    strokeWidth={7 * swScale}
                  />
                  <circle cx={width * 0.16} cy={stageTop + stageH * 0.19} r={22} fill="#fde047" />
                  <circle cx={width * 0.175} cy={stageTop + stageH * 0.18} r={19} fill="#1e1b4b" />
                  <circle cx={width * 0.26} cy={stageTop + stageH * 0.16} r={3.5} fill="#fef08a" opacity={0.5 + 0.5 * Math.sin(frame * 0.12)} />
                  <circle cx={width * 0.29} cy={stageTop + stageH * 0.28} r={3} fill="#ffffff" opacity={0.5 + 0.5 * Math.cos(frame * 0.1)} />
                  <circle cx={width * 0.14} cy={stageTop + stageH * 0.36} r={2.8} fill="#bae6fd" />
                  <line x1={width * 0.21} y1={stageTop + stageH * 0.08} x2={width * 0.21} y2={stageTop + stageH * 0.5} stroke={winStroke} strokeWidth={4 * swScale} />
                  <line x1={width * 0.08} y1={stageTop + stageH * 0.29} x2={width * 0.34} y2={stageTop + stageH * 0.29} stroke={winStroke} strokeWidth={4 * swScale} />
                </g>
                <g transform={`translate(${width * 0.48}, ${stageTop + stageH * 0.22})`}>
                  <circle r={34} fill="#ffffff" stroke="#334155" strokeWidth={5} />
                  <circle r={3} fill="#ef4444" />
                  <line x1={0} y1={0} x2={12} y2={-10} stroke="#1e293b" strokeWidth={4} strokeLinecap="round" />
                  <line x1={0} y1={0} x2={18} y2={12} stroke="#ef4444" strokeWidth={3} strokeLinecap="round" />
                </g>
                <g>
                  <rect x={width * 0.63} y={stageTop + stageH * 0.24} width={width * 0.29} height={14} rx={5} fill="#78350f" />
                  <rect x={width * 0.65} y={stageTop + stageH * 0.24 - 52} width={22} height={52} rx={3} fill="#ef4444" stroke="#1e293b" strokeWidth={2.5} />
                  <rect x={width * 0.65 + 24} y={stageTop + stageH * 0.24 - 62} width={20} height={62} rx={3} fill="#f59e0b" stroke="#1e293b" strokeWidth={2.5} />
                  <rect x={width * 0.65 + 46} y={stageTop + stageH * 0.24 - 46} width={24} height={46} rx={3} fill="#10b981" stroke="#1e293b" strokeWidth={2.5} />
                  <rect x={width * 0.65 + 72} y={stageTop + stageH * 0.24 - 56} width={20} height={56} rx={3} fill="#3b82f6" stroke="#1e293b" strokeWidth={2.5} />
                  <polygon points={`${width * 0.84},${stageTop + stageH * 0.24 - 28} ${width * 0.88},${stageTop + stageH * 0.24 - 28} ${width * 0.875},${stageTop + stageH * 0.24} ${width * 0.845},${stageTop + stageH * 0.24}`} fill="#f97316" />
                  <circle cx={width * 0.86} cy={stageTop + stageH * 0.24 - 40} r={14} fill="#22c55e" />
                </g>
              </g>
            )}

            {type === "bedroom_night" && (
              <g>
                <rect x={ox} y={stageTop + stageH * 0.58} width={ow} height={stageH * 0.8} fill="rgba(167, 139, 250, 0.25)" />
                <g>
                  <rect
                    x={width * 0.10}
                    y={stageTop + stageH * 0.08}
                    width={width * 0.28}
                    height={stageH * 0.42}
                    rx={24}
                    fill="#1e1b4b"
                    stroke="#ffffff"
                    strokeWidth={7}
                  />
                  <circle cx={width * 0.20} cy={stageTop + stageH * 0.2} r={24} fill="#fde047" />
                  <circle cx={width * 0.22} cy={stageTop + stageH * 0.185} r={20} fill="#1e1b4b" />
                  <circle cx={width * 0.30} cy={stageTop + stageH * 0.17} r={3.5} fill="#fef08a" opacity={0.5 + 0.5 * Math.sin(frame * 0.1)} />
                  <circle cx={width * 0.17} cy={stageTop + stageH * 0.36} r={3} fill="#ffffff" opacity={0.5 + 0.5 * Math.cos(frame * 0.14)} />
                </g>
                <rect x={width * 0.45} y={stageTop + stageH * 0.12} width={width * 0.18} height={stageH * 0.22} rx={12} fill="#ede9fe" stroke="#ffffff" strokeWidth={5} />
                <circle cx={width * 0.54} cy={stageTop + stageH * 0.23} r={20} fill="#8b5cf6" opacity={0.3} />
                <path d={`M ${width * 0.51} ${stageTop + stageH * 0.23} Q ${width * 0.54} ${stageTop + stageH * 0.18} ${width * 0.57} ${stageTop + stageH * 0.23}`} stroke="#6d28d9" strokeWidth={4.5} fill="none" strokeLinecap="round" />
              </g>
            )}

            {type === "night_sky" && (
              <g>
                <path
                  d={`M ${ox} ${floorY + 30} Q ${width * 0.25} ${floorY - 140} ${width * 0.55} ${floorY - 60} T ${width * 1.6} ${floorY - 95} L ${width * 1.6} ${floorY + 120} L ${ox} ${floorY + 120} Z`}
                  fill="#4338ca"
                  opacity={0.55}
                />
                <path
                  d={`M ${ox} ${floorY + 30} Q ${width * 0.35} ${floorY - 70} ${width * 0.7} ${floorY - 110} T ${width * 1.6} ${floorY - 40} L ${width * 1.6} ${floorY + 120} L ${ox} ${floorY + 120} Z`}
                  fill="#312e81"
                  opacity={0.75}
                />
              </g>
            )}

            {type === "lab" && (
              <g>
                <rect x={ox} y={stageTop + stageH * 0.55} width={ow} height={stageH * 0.8} fill="rgba(255, 255, 255, 0.26)" />
                <rect x={width * 0.08} y={stageTop + stageH * 0.08} width={width * 0.34} height={stageH * 0.34} rx={16} fill="#ffffff" stroke="#0284c7" strokeWidth={5} />
                <circle cx={width * 0.19} cy={stageTop + stageH * 0.22} r={22} fill="#e0f2fe" stroke="#0284c7" strokeWidth={4} />
                <circle cx={width * 0.30} cy={stageTop + stageH * 0.28} r={16} fill="#fae8ff" stroke="#a855f7" strokeWidth={4} />
                <line x1={width * 0.21} y1={stageTop + stageH * 0.23} x2={width * 0.28} y2={stageTop + stageH * 0.27} stroke="#0ea5e9" strokeWidth={4} />
                <rect x={width * 0.54} y={stageTop + stageH * 0.25} width={width * 0.38} height={14} rx={5} fill="#0f172a" />
                {[
                  { x: 0.59, color: "#ec4899" },
                  { x: 0.65, color: "#10b981" },
                  { x: 0.71, color: "#f59e0b" },
                  { x: 0.77, color: "#8b5cf6" },
                ].map((tube, idx) => (
                  <g key={tube.color}>
                    <rect
                      x={width * tube.x}
                      y={stageTop + stageH * 0.25 - 66}
                      width={20}
                      height={66}
                      rx={10}
                      fill="#ffffff"
                      stroke="#334155"
                      strokeWidth={3.5}
                    />
                    <rect
                      x={width * tube.x + 3}
                      y={stageTop + stageH * 0.25 - 40}
                      width={14}
                      height={37}
                      rx={7}
                      fill={tube.color}
                    />
                    <circle
                      cx={width * tube.x + 10}
                      cy={stageTop + stageH * 0.25 - 44 - ((frame * 0.7 + idx * 9) % 24)}
                      r={4}
                      fill="#ffffff"
                      opacity={0.85}
                    />
                  </g>
                ))}
              </g>
            )}

            {type === "classroom" && (
              <g>
                <rect x={width * 0.07} y={stageTop + stageH * 0.12} width={width * 0.23} height={stageH * 0.36} rx={14} fill="#bae6fd" stroke="#ffffff" strokeWidth={7} />
                <circle cx={width * 0.14} cy={stageTop + stageH * 0.22} r={18} fill="#fde047" />
                <ellipse cx={width * 0.22} cy={stageTop + stageH * 0.32} rx={24} ry={12} fill="#ffffff" />
                <rect x={width * 0.34} y={stageTop + stageH * 0.10} width={width * 0.59} height={stageH * 0.44} rx={16} fill="#065f46" stroke="#b45309" strokeWidth={9} />
                <line x1={width * 0.40} y1={stageTop + stageH * 0.24} x2={width * 0.68} y2={stageTop + stageH * 0.24} stroke="rgba(255,255,255,0.6)" strokeWidth={6} strokeLinecap="round" />
                <line x1={width * 0.40} y1={stageTop + stageH * 0.34} x2={width * 0.80} y2={stageTop + stageH * 0.34} stroke="rgba(254, 240, 138, 0.75)" strokeWidth={6} strokeLinecap="round" />
                <line x1={width * 0.40} y1={stageTop + stageH * 0.43} x2={width * 0.62} y2={stageTop + stageH * 0.43} stroke="rgba(255,255,255,0.45)" strokeWidth={6} strokeLinecap="round" />
              </g>
            )}

            {type === "whiteboard" && (
              <g>
                <circle cx={width * 0.16} cy={stageTop + stageH * 0.18 + Math.sin(frame * 0.06) * 8} r={34} fill="rgba(244, 114, 182, 0.26)" />
                <rect
                  x={width * 0.78}
                  y={stageTop + stageH * 0.12 + Math.cos(frame * 0.05) * 8}
                  width={66}
                  height={66}
                  rx={16}
                  fill="rgba(52, 211, 153, 0.28)"
                  transform={`rotate(14 ${width * 0.81} ${stageTop + stageH * 0.16})`}
                />
                <rect x={width * 0.56} y={stageTop + stageH * 0.22} width={width * 0.36} height={stageH * 0.44} rx={16} fill="#ffffff" stroke="#4f46e5" strokeWidth={6} />
                <rect x={width * 0.60} y={stageTop + stageH * 0.28} width={width * 0.18} height={14} rx={7} fill="#6366f1" />
                <rect x={width * 0.60} y={stageTop + stageH * 0.36} width={width * 0.28} height={12} rx={6} fill="#cbd5e1" />
                <rect x={width * 0.60} y={stageTop + stageH * 0.43} width={width * 0.22} height={12} rx={6} fill="#cbd5e1" />
              </g>
            )}

            {type === "outdoor_field" && (
              <g>
                <g fill="#ffffff" opacity={0.86} transform={`translate(${-driftX * 0.7}, 0)`}>
                  <ellipse cx={width * 0.62} cy={stageTop + stageH * 0.12} rx={68} ry={26} />
                  <circle cx={width * 0.59} cy={stageTop + stageH * 0.10} r={28} />
                  <circle cx={width * 0.64} cy={stageTop + stageH * 0.095} r={32} />
                </g>
                <path
                  d={`M ${ox} ${floorY + 30} Q ${width * 0.28} ${floorY - 120} ${width * 0.62} ${floorY - 45} T ${width * 1.6} ${floorY - 85} L ${width * 1.6} ${floorY + 140} L ${ox} ${floorY + 140} Z`}
                  fill="#4ade80"
                />
                <path
                  d={`M ${ox} ${floorY + 30} Q ${width * 0.36} ${floorY - 45} ${width * 0.72} ${floorY - 85} T ${width * 1.6} ${floorY - 30} L ${width * 1.6} ${floorY + 140} L ${ox} ${floorY + 140} Z`}
                  fill="#22c55e"
                />
              </g>
            )}

            {type === "stage" && (
              <g>
                <polygon
                  points={`${width * 0.5},0 ${width * 0.12},${floorY} ${width * 0.88},${floorY}`}
                  fill="rgba(253, 224, 71, 0.24)"
                />
                <path d={`M ${ox} ${oy} L ${width * 0.14} ${oy} Q ${width * 0.10} ${floorY * 0.5} ${width * 0.16} ${floorY + 40} L ${ox} ${floorY + 40} Z`} fill="#be123c" />
                <path d={`M ${width * 1.6} ${oy} L ${width * 0.86} ${oy} Q ${width * 0.90} ${floorY * 0.5} ${width * 0.84} ${floorY + 40} L ${width * 1.6} ${floorY + 40} Z`} fill="#be123c" />
              </g>
            )}

            {type === "doorway_hall" && (
              <g>
                {/* Left room wainscoting (0..0.42) */}
                <rect x={ox} y={stageTop + stageH * 0.58} width={width * 0.42 - ox} height={stageH * 0.8} fill="rgba(255, 255, 255, 0.05)" />
                <line
                  x1={ox}
                  y1={stageTop + stageH * 0.58}
                  x2={width * 0.42}
                  y2={stageTop + stageH * 0.58}
                  stroke={winStroke}
                  strokeWidth={4 * swScale}
                  opacity={0.7}
                />
                {/* Right kitchen zone bright tint + subway tile wall (0.42..width*1.6) */}
                <rect x={width * 0.42} y={oy} width={width * 1.2} height={floorY - oy} fill="rgba(254, 243, 199, 0.11)" />
                {/* Kitchen partition wall column */}
                <rect x={width * 0.415} y={oy} width={14} height={floorY - oy} fill="#1e293b" stroke={inkStroke} strokeWidth={3} />
                {/* Left room: Detective photo frame & hallway clock */}
                <rect
                  x={width * 0.06}
                  y={stageTop + stageH * 0.15}
                  width={width * 0.16}
                  height={stageH * 0.22}
                  rx={10}
                  fill="#1e293b"
                  stroke={winStroke}
                  strokeWidth={5 * swScale}
                />
                <circle cx={width * 0.14} cy={stageTop + stageH * 0.26} r={20} fill="#fde047" opacity={0.35} />
                <path
                  d={`M ${width * 0.09} ${stageTop + stageH * 0.33} L ${width * 0.14} ${stageTop + stageH * 0.23} L ${width * 0.19} ${stageTop + stageH * 0.33}`}
                  fill="none"
                  stroke="#facc15"
                  strokeWidth={4}
                  strokeLinejoin="round"
                />
                <g transform={`translate(${width * 0.28}, ${stageTop + stageH * 0.22})`}>
                  <circle r={24} fill="#fffbeb" stroke={inkStroke} strokeWidth={4.5 * swScale} />
                  <circle r={2.5} fill="#dc2626" />
                  <line x1={0} y1={0} x2={7} y2={-8} stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" />
                  <line x1={0} y1={0} x2={12} y2={5} stroke="#dc2626" strokeWidth={2.5} strokeLinecap="round" />
                </g>

                {/* Right kitchen: Subway tile backsplash */}
                <rect
                  x={width * 0.49}
                  y={stageTop + stageH * 0.36}
                  width={width * 0.46}
                  height={stageH * 0.36}
                  rx={8}
                  fill="rgba(255, 255, 255, 0.16)"
                  stroke={winStroke}
                  strokeWidth={3 * swScale}
                />
                {[0.44, 0.52, 0.60].map((ty, ti) => (
                  <line
                    key={`ktile-h-${ti}`}
                    x1={width * 0.49}
                    y1={stageTop + stageH * ty}
                    x2={width * 0.95}
                    y2={stageTop + stageH * ty}
                    stroke="rgba(255, 255, 255, 0.18)"
                    strokeWidth={2}
                  />
                ))}
                {/* Hanging upper kitchen cabinets & range hood */}
                <rect x={width * 0.50} y={stageTop + stageH * 0.10} width={width * 0.15} height={stageH * 0.20} rx={8} fill="#d97706" stroke={inkStroke} strokeWidth={4 * swScale} />
                <line x1={width * 0.575} y1={stageTop + stageH * 0.10} x2={width * 0.575} y2={stageTop + stageH * 0.30} stroke={inkStroke} strokeWidth={3} />
                <polygon
                  points={`${width * 0.70},${stageTop + stageH * 0.08} ${width * 0.78},${stageTop + stageH * 0.08} ${width * 0.83},${stageTop + stageH * 0.25} ${width * 0.65},${stageTop + stageH * 0.25}`}
                  fill="#64748b"
                  stroke={inkStroke}
                  strokeWidth={4 * swScale}
                  strokeLinejoin="round"
                />
                {/* Clear "DAPUR" sign plaque */}
                <rect x={width * 0.51} y={stageTop + stageH * 0.31} width={112} height={32} rx={8} fill="#0f172a" stroke="#facc15" strokeWidth={3} />
                <text
                  x={width * 0.51 + 56}
                  y={stageTop + stageH * 0.31 + 22}
                  textAnchor="middle"
                  fontSize={18}
                  fontWeight={900}
                  fontFamily="system-ui, sans-serif"
                  fill="#facc15"
                  letterSpacing="1.5"
                >
                  DAPUR
                </text>
                {/* Hanging pan / spatula utensil rail */}
                <line x1={width * 0.51} y1={stageTop + stageH * 0.44} x2={width * 0.65} y2={stageTop + stageH * 0.44} stroke="#cbd5e1" strokeWidth={4} strokeLinecap="round" />
                <line x1={width * 0.54} y1={stageTop + stageH * 0.44} x2={width * 0.54} y2={stageTop + stageH * 0.51} stroke="#e2e8f0" strokeWidth={3.5} />
                <rect x={width * 0.54 - 7} y={stageTop + stageH * 0.51} width={14} height={18} rx={3} fill="#94a3b8" />
                <line x1={width * 0.60} y1={stageTop + stageH * 0.44} x2={width * 0.60} y2={stageTop + stageH * 0.51} stroke="#e2e8f0" strokeWidth={3.5} />
                <circle cx={width * 0.60} cy={stageTop + stageH * 0.53} r={10} fill="#475569" stroke="#cbd5e1" strokeWidth={2.5} />
              </g>
            )}

            {type === "archive_vault" && (
              <g>
                {/* Left & Right tall steel filing cabinets */}
                {[0.05, 0.77].map((cx, cIdx) => (
                  <g key={`cab-${cIdx}`}>
                    <rect
                      x={width * cx}
                      y={stageTop + stageH * 0.08}
                      width={width * 0.18}
                      height={stageH * 0.92}
                      rx={10}
                      fill="#334155"
                      stroke={inkStroke}
                      strokeWidth={4.5 * swScale}
                    />
                    {[0.12, 0.33, 0.54, 0.75].map((dy, dIdx) => (
                      <g key={`dr-${cIdx}-${dIdx}`}>
                        <rect
                          x={width * cx + 10}
                          y={stageTop + stageH * dy}
                          width={width * 0.18 - 20}
                          height={stageH * 0.17}
                          rx={6}
                          fill={cIdx === 1 && dIdx === 1 ? "#475569" : "#1e293b"}
                          stroke="#64748b"
                          strokeWidth={2.5}
                        />
                        <rect
                          x={width * (cx + 0.09) - 18}
                          y={stageTop + stageH * dy + 14}
                          width={36}
                          height={12}
                          rx={3}
                          fill="#fef3c7"
                        />
                        <rect
                          x={width * (cx + 0.09) - 14}
                          y={stageTop + stageH * dy + 36}
                          width={28}
                          height={7}
                          rx={3}
                          fill="#eab308"
                        />
                      </g>
                    ))}
                  </g>
                ))}
                {/* Center Detective Evidence Corkboard with red investigation strings */}
                <rect
                  x={width * 0.27}
                  y={stageTop + stageH * 0.08}
                  width={width * 0.46}
                  height={stageH * 0.44}
                  rx={14}
                  fill="#92400e"
                  stroke={winStroke}
                  strokeWidth={6 * swScale}
                />
                <rect
                  x={width * 0.29}
                  y={stageTop + stageH * 0.11}
                  width={width * 0.42}
                  height={stageH * 0.38}
                  rx={8}
                  fill="#b45309"
                />
                <line
                  x1={width * 0.36}
                  y1={stageTop + stageH * 0.21}
                  x2={width * 0.52}
                  y2={stageTop + stageH * 0.36}
                  stroke="#ef4444"
                  strokeWidth={3.5}
                />
                <line
                  x1={width * 0.52}
                  y1={stageTop + stageH * 0.36}
                  x2={width * 0.64}
                  y2={stageTop + stageH * 0.22}
                  stroke="#ef4444"
                  strokeWidth={3.5}
                />
                {[
                  { x: 0.32, y: 0.16, c: "#fef08a" },
                  { x: 0.47, y: 0.29, c: "#ffffff" },
                  { x: 0.59, y: 0.16, c: "#bae6fd" },
                ].map((n, ni) => (
                  <g key={`pin-${ni}`}>
                    <rect
                      x={width * n.x}
                      y={stageTop + stageH * n.y}
                      width={width * 0.09}
                      height={stageH * 0.12}
                      rx={4}
                      fill={n.c}
                      stroke="#1e293b"
                      strokeWidth={2.5}
                    />
                    <circle
                      cx={width * (n.x + 0.045)}
                      cy={stageTop + stageH * n.y + 6}
                      r={4.5}
                      fill="#dc2626"
                    />
                  </g>
                ))}
              </g>
            )}

            {type === "room_exit" && (
              <g>
                {/* Cozy living room wainscoting */}
                <rect x={ox} y={stageTop + stageH * 0.58} width={ow} height={stageH * 0.8} fill="rgba(255, 255, 255, 0.06)" />
                <line
                  x1={ox}
                  y1={stageTop + stageH * 0.58}
                  x2={width * 1.6}
                  y2={stageTop + stageH * 0.58}
                  stroke={winStroke}
                  strokeWidth={4 * swScale}
                  opacity={0.75}
                />
                {/* Framed wall painting on left */}
                <rect
                  x={width * 0.08}
                  y={stageTop + stageH * 0.12}
                  width={width * 0.24}
                  height={stageH * 0.28}
                  rx={12}
                  fill="#1e293b"
                  stroke={winStroke}
                  strokeWidth={6 * swScale}
                />
                <circle cx={width * 0.17} cy={stageTop + stageH * 0.21} r={22} fill="#fde047" opacity={0.45} />
                <path
                  d={`M ${width * 0.11} ${stageTop + stageH * 0.34} L ${width * 0.18} ${stageTop + stageH * 0.22} L ${width * 0.27} ${stageTop + stageH * 0.34}`}
                  fill="none"
                  stroke="#facc15"
                  strokeWidth={5}
                  strokeLinejoin="round"
                />
                {/* Wall clock & small bookshelf */}
                <g transform={`translate(${width * 0.45}, ${stageTop + stageH * 0.20})`}>
                  <circle r={30} fill="#fffbeb" stroke={inkStroke} strokeWidth={5 * swScale} />
                  <circle r={3} fill="#dc2626" />
                  <line x1={0} y1={0} x2={9} y2={-11} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
                  <line x1={0} y1={0} x2={15} y2={7} stroke="#dc2626" strokeWidth={3} strokeLinecap="round" />
                </g>
                <rect x={width * 0.36} y={stageTop + stageH * 0.39} width={width * 0.20} height={12} rx={5} fill="#92400e" />
                <rect x={width * 0.38} y={stageTop + stageH * 0.39 - 40} width={18} height={40} rx={3} fill="#ef4444" stroke={inkStroke} strokeWidth={2.5} />
                <rect x={width * 0.38 + 20} y={stageTop + stageH * 0.39 - 48} width={16} height={48} rx={3} fill="#f59e0b" stroke={inkStroke} strokeWidth={2.5} />
                <rect x={width * 0.38 + 38} y={stageTop + stageH * 0.39 - 36} width={20} height={36} rx={3} fill="#10b981" stroke={inkStroke} strokeWidth={2.5} />
                {/* Directional plaque above doorway: "DAPUR ->" */}
                <rect x={width * 0.65} y={stageTop + stageH * 0.10} width={132} height={34} rx={8} fill="#0f172a" stroke="#facc15" strokeWidth={3} />
                <text
                  x={width * 0.65 + 66}
                  y={stageTop + stageH * 0.10 + 23}
                  textAnchor="middle"
                  fontSize={17}
                  fontWeight={900}
                  fontFamily="system-ui, sans-serif"
                  fill="#facc15"
                  letterSpacing="1"
                >
                  DAPUR →
                </text>
              </g>
            )}

            {type === "kitchen_entry" && (
              <g>
                {/* Full-width brighter warm kitchen wall tint */}
                <rect x={ox} y={oy} width={ow} height={floorY - oy} fill="rgba(254, 243, 199, 0.10)" />
                {/* Spacious subway tile backsplash */}
                <rect
                  x={width * 0.28}
                  y={stageTop + stageH * 0.34}
                  width={width * 0.68}
                  height={stageH * 0.42}
                  rx={10}
                  fill="rgba(255, 255, 255, 0.15)"
                  stroke={winStroke}
                  strokeWidth={3.5 * swScale}
                />
                {[0.42, 0.50, 0.58, 0.66].map((ty, ti) => (
                  <line
                    key={`ke-tile-h-${ti}`}
                    x1={width * 0.28}
                    y1={stageTop + stageH * ty}
                    x2={width * 0.96}
                    y2={stageTop + stageH * ty}
                    stroke="rgba(255, 255, 255, 0.18)"
                    strokeWidth={2}
                  />
                ))}
                {/* Upper Kitchen Cabinets & Range Hood */}
                <rect x={width * 0.30} y={stageTop + stageH * 0.08} width={width * 0.22} height={stageH * 0.21} rx={10} fill="#d97706" stroke={inkStroke} strokeWidth={4.5 * swScale} />
                <line x1={width * 0.41} y1={stageTop + stageH * 0.08} x2={width * 0.41} y2={stageTop + stageH * 0.29} stroke={inkStroke} strokeWidth={3.5} />
                <polygon
                  points={`${width * 0.60},${stageTop + stageH * 0.06} ${width * 0.72},${stageTop + stageH * 0.06} ${width * 0.78},${stageTop + stageH * 0.24} ${width * 0.54},${stageTop + stageH * 0.24}`}
                  fill="#64748b"
                  stroke={inkStroke}
                  strokeWidth={4.5 * swScale}
                  strokeLinejoin="round"
                />
                {/* Bold "DAPUR" kitchen plaque */}
                <rect x={width * 0.32} y={stageTop + stageH * 0.30} width={128} height={36} rx={9} fill="#0f172a" stroke="#facc15" strokeWidth={3.5} />
                <text
                  x={width * 0.32 + 64}
                  y={stageTop + stageH * 0.30 + 25}
                  textAnchor="middle"
                  fontSize={20}
                  fontWeight={900}
                  fontFamily="system-ui, sans-serif"
                  fill="#facc15"
                  letterSpacing="2"
                >
                  DAPUR
                </text>
                {/* Utensil rail */}
                <line x1={width * 0.32} y1={stageTop + stageH * 0.44} x2={width * 0.50} y2={stageTop + stageH * 0.44} stroke="#cbd5e1" strokeWidth={4.5} strokeLinecap="round" />
                <line x1={width * 0.36} y1={stageTop + stageH * 0.44} x2={width * 0.36} y2={stageTop + stageH * 0.52} stroke="#e2e8f0" strokeWidth={3.5} />
                <rect x={width * 0.36 - 8} y={stageTop + stageH * 0.52} width={16} height={22} rx={4} fill="#94a3b8" />
                <line x1={width * 0.44} y1={stageTop + stageH * 0.44} x2={width * 0.44} y2={stageTop + stageH * 0.52} stroke="#e2e8f0" strokeWidth={3.5} />
                <circle cx={width * 0.44} cy={stageTop + stageH * 0.55} r={12} fill="#475569" stroke="#cbd5e1" strokeWidth={3} />
              </g>
            )}

            {type === "bedroom_3am" && (() => {
              const isPhoneGlare = moodStage === "phone_glare";
              const isWarmReading = moodStage === "warm_reading";
              return (
                <g>
                  {/* Dark moody bedroom wainscoting */}
                  <rect x={ox} y={stageTop + stageH * 0.58} width={ow} height={stageH * 0.8} fill={isWarmReading ? "rgba(251, 191, 36, 0.12)" : "rgba(99, 102, 241, 0.14)"} />
                  <line x1={ox} y1={stageTop + stageH * 0.58} x2={width * 1.6} y2={stageTop + stageH * 0.58} stroke={winStroke} strokeWidth={3.5 * swScale} opacity={0.55} />
                  {/* Night window on left with 3AM crescent moon & twinkling stars */}
                  <rect x={width * 0.08} y={stageTop + stageH * 0.08} width={width * 0.28} height={stageH * 0.40} rx={20} fill="#090d24" stroke={winStroke} strokeWidth={6 * swScale} />
                  <circle cx={width * 0.19} cy={stageTop + stageH * 0.21} r={24} fill="#fde047" />
                  <circle cx={width * 0.21} cy={stageTop + stageH * 0.195} r={20} fill="#090d24" />
                  <circle cx={width * 0.29} cy={stageTop + stageH * 0.16} r={3.5} fill="#fef08a" opacity={0.45 + 0.55 * Math.sin(frame * 0.11)} />
                  <circle cx={width * 0.15} cy={stageTop + stageH * 0.36} r={3} fill="#ffffff" opacity={0.45 + 0.55 * Math.cos(frame * 0.14)} />
                  <line x1={width * 0.22} y1={stageTop + stageH * 0.08} x2={width * 0.22} y2={stageTop + stageH * 0.48} stroke={winStroke} strokeWidth={3} opacity={0.55} />
                  <line x1={width * 0.08} y1={stageTop + stageH * 0.28} x2={width * 0.36} y2={stageTop + stageH * 0.28} stroke={winStroke} strokeWidth={3} opacity={0.55} />
                  {/* Wall Analog Clock fixed at 03:00 */}
                  <g transform={`translate(${width * 0.78}, ${stageTop + stageH * 0.20})`}>
                    <circle r={34} fill="#0f172a" stroke="#facc15" strokeWidth={4.5} />
                    <circle r={3.5} fill="#ef4444" />
                    {/* Minute hand at 12 (up) and Hour hand at 3 (right) */}
                    <line x1={0} y1={0} x2={0} y2={-22} stroke="#f8fafc" strokeWidth={3.5} strokeLinecap="round" />
                    <line x1={0} y1={0} x2={16} y2={0} stroke="#ef4444" strokeWidth={4.5} strokeLinecap="round" />
                    <text x={0} y={24} textAnchor="middle" fontSize={10} fontWeight={900} fontFamily="monospace" fill="#facc15">03:00</text>
                  </g>
                  {/* Dynamic ambient screen/lamp wall wash */}
                  {isPhoneGlare && (
                    <rect x={ox} y={oy} width={ow} height={floorY - oy} fill="rgba(56, 189, 248, 0.20)" />
                  )}
                  {isWarmReading && (
                    <rect x={ox} y={oy} width={ow} height={floorY - oy} fill="rgba(251, 191, 36, 0.15)" />
                  )}
                </g>
              );
            })()}

            {type === "sleep_control_room" && (() => {
              const isAwakeStage = moodStage === "hormone_awake";
              const wavePts = Array.from({ length: 18 }, (_, i) => {
                const px = width * 0.09 + i * ((width * 0.44) / 17);
                const amp = isAwakeStage ? 22 : 13;
                const freq = isAwakeStage ? 0.65 : 0.35;
                const py = stageTop + stageH * 0.25 + Math.sin(i * freq + frame * 0.14) * amp;
                return `${px.toFixed(1)},${py.toFixed(1)}`;
              }).join(" ");
              return (
                <g>
                  {/* Left Oscilloscope Brainwave Monitor */}
                  <rect x={width * 0.06} y={stageTop + stageH * 0.08} width={width * 0.50} height={stageH * 0.36} rx={16} fill="#091526" stroke={winStroke} strokeWidth={5 * swScale} />
                  <rect x={width * 0.08} y={stageTop + stageH * 0.11} width={width * 0.46} height={stageH * 0.30} rx={10} fill="#020b14" />
                  <polyline points={wavePts} fill="none" stroke={isAwakeStage ? "#ef4444" : "#38bdf8"} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
                  <text x={width * 0.10} y={stageTop + stageH * 0.17} fontSize={13} fontWeight={900} fontFamily="monospace" fill="#facc15">
                    {isAwakeStage ? "SIAGA · MICRO-AROUSAL!" : "GELOMBANG TIDUR · 90M"}
                  </text>
                  {/* Right Dual Hormone Columns (Melatonin vs Cortisol) */}
                  <rect x={width * 0.63} y={stageTop + stageH * 0.08} width={width * 0.31} height={stageH * 0.42} rx={14} fill="#0f172a" stroke={winStroke} strokeWidth={4.5 * swScale} />
                  {/* Melatonin column (dropping) */}
                  <rect x={width * 0.68} y={stageTop + stageH * 0.15} width={28} height={stageH * 0.26} rx={8} fill="#1e293b" stroke="#6366f1" strokeWidth={2.5} />
                  <rect x={width * 0.68 + 4} y={stageTop + stageH * 0.28} width={20} height={stageH * 0.12} rx={5} fill="#818cf8" />
                  <text x={width * 0.68 + 14} y={stageTop + stageH * 0.45} textAnchor="middle" fontSize={11} fontWeight={800} fontFamily="monospace" fill="#a5b4fc">MEL ↓</text>
                  {/* Cortisol column (rising) */}
                  <rect x={width * 0.80} y={stageTop + stageH * 0.15} width={28} height={stageH * 0.26} rx={8} fill="#1e293b" stroke="#f59e0b" strokeWidth={2.5} />
                  <rect x={width * 0.80 + 4} y={stageTop + stageH * (isAwakeStage ? 0.16 : 0.21)} width={20} height={stageH * (isAwakeStage ? 0.24 : 0.19)} rx={5} fill={isAwakeStage ? "#ef4444" : "#facc15"} />
                  <text x={width * 0.80 + 14} y={stageTop + stageH * 0.45} textAnchor="middle" fontSize={11} fontWeight={800} fontFamily="monospace" fill="#fde047">KORT ↑</text>
                </g>
              );
            })()}

            {type === "mind_shadow" && (
              <g>
                {/* Oversized ghostly clock face dimly looming in midnight thought space */}
                <g transform={`translate(${width * 0.50}, ${stageTop + stageH * 0.32})`} opacity={0.28}>
                  <circle r={width * 0.26} fill="none" stroke="#facc15" strokeWidth={5} strokeDasharray="10 10" />
                  <circle r={width * 0.21} fill="none" stroke="#94a3b8" strokeWidth={2.5} />
                  <line x1={0} y1={0} x2={0} y2={-width * 0.16} stroke="#f8fafc" strokeWidth={5} strokeLinecap="round" />
                  <line x1={0} y1={0} x2={width * 0.12} y2={0} stroke="#ef4444" strokeWidth={6} strokeLinecap="round" />
                </g>
                {/* Drifting overthinking shadow clouds */}
                {[0.18, 0.78].map((cx, ci) => (
                  <g key={`mcloud-${ci}`} opacity={0.35 + 0.15 * Math.sin(frame * 0.08 + ci)} transform={`translate(0, ${Math.sin(frame * 0.05 + ci) * 8})`}>
                    <ellipse cx={width * cx} cy={stageTop + stageH * (0.24 + ci * 0.14)} rx={64} ry={28} fill="#1e1b4b" stroke="#6366f1" strokeWidth={2.5} />
                  </g>
                ))}
              </g>
            )}

            {type === "music_studio_noir" && (
              <g>
                {/* Acoustic Studio Foam Panel Grid on Left */}
                <rect x={width * 0.05} y={stageTop + stageH * 0.14} width={width * 0.25} height={stageH * 0.42} rx={14} fill="rgba(15, 23, 42, 0.75)" stroke={winStroke} strokeWidth={4 * swScale} opacity={0.75} />
                {[0, 1, 2].map((ri) => (
                  <g key={`rec-${ri}`}>
                    <line x1={width * 0.08} y1={stageTop + stageH * (0.24 + ri * 0.11)} x2={width * 0.27} y2={stageTop + stageH * (0.24 + ri * 0.11)} stroke="rgba(250, 204, 21, 0.22)" strokeWidth={2.5} />
                    <circle cx={width * 0.175} cy={stageTop + stageH * (0.20 + ri * 0.11)} r={20} fill="#020617" stroke="#facc15" strokeWidth={2.5} opacity={0.72} />
                    <circle cx={width * 0.175} cy={stageTop + stageH * (0.20 + ri * 0.11)} r={6} fill="#ef4444" opacity={0.78} />
                  </g>
                ))}
                {/* Hanging Noir Pendant Lamp + Soft Volumetric Beam */}
                <line x1={width * 0.81} y1={oy} x2={width * 0.81} y2={stageTop + stageH * 0.15} stroke="#eab308" strokeWidth={3.5} opacity={0.75} />
                <polygon points={`${width * 0.62},${floorY} ${width * 0.96},${floorY} ${width * 0.86},${stageTop + stageH * 0.21} ${width * 0.76},${stageTop + stageH * 0.21}`} fill="rgba(250, 204, 21, 0.08)" />
                <polygon points={`${width * 0.75},${stageTop + stageH * 0.21} ${width * 0.87},${stageTop + stageH * 0.21} ${width * 0.84},${stageTop + stageH * 0.15} ${width * 0.78},${stageTop + stageH * 0.15}`} fill="#eab308" stroke="#0f172a" strokeWidth={2.5} opacity={0.9} />
                {/* Side Vintage Turntable Table Silhouette */}
                <rect x={width * 0.70} y={stageTop + stageH * 0.60} width={width * 0.23} height={stageH * 0.08} rx={6} fill="#1e293b" stroke={winStroke} strokeWidth={2.5} opacity={0.7} />
                <ellipse cx={width * 0.80} cy={stageTop + stageH * 0.59} rx={28} ry={8} fill="#090d16" stroke="#38bdf8" strokeWidth={2} opacity={0.8} />
              </g>
            )}

            {type === "bathroom_idle" && (
              <g>
                {/* Ceramic Tile Wainscoting & Grout Lines */}
                <rect x={ox} y={stageTop + stageH * 0.54} width={ow} height={stageH * 0.65} fill="rgba(14, 165, 233, 0.09)" />
                <line x1={ox} y1={stageTop + stageH * 0.54} x2={width * 1.6} y2={stageTop + stageH * 0.54} stroke="rgba(125, 211, 252, 0.35)" strokeWidth={4} />
                {[0.20, 0.40, 0.60, 0.80].map((tx, ti) => (
                  <line key={`tilex-${ti}`} x1={width * tx} y1={stageTop} x2={width * tx} y2={floorY} stroke="rgba(186, 230, 253, 0.10)" strokeWidth={2} />
                ))}
                {[0.22, 0.38, 0.70].map((ty, ti) => (
                  <line key={`tiley-${ti}`} x1={ox} y1={stageTop + stageH * ty} x2={width * 1.6} y2={stageTop + stageH * ty} stroke="rgba(186, 230, 253, 0.08)" strokeWidth={2} />
                ))}
                {/* Chrome Wall-Mounted Shower Pipe & Gentle Spray Mist */}
                <path d={`M ${ox} ${stageTop + stageH * 0.14} L ${width * 0.25} ${stageTop + stageH * 0.14} Q ${width * 0.29} ${stageTop + stageH * 0.14} ${width * 0.29} ${stageTop + stageH * 0.18}`} fill="none" stroke="#94a3b8" strokeWidth={7} strokeLinecap="round" />
                <path d={`M ${width * 0.25} ${stageTop + stageH * 0.18} L ${width * 0.33} ${stageTop + stageH * 0.18} L ${width * 0.36} ${stageTop + stageH * 0.21} L ${width * 0.22} ${stageTop + stageH * 0.21} Z`} fill="#cbd5e1" stroke="#38bdf8" strokeWidth={2.5} />
                <polygon points={`${width * 0.23},${stageTop + stageH * 0.21} ${width * 0.35},${stageTop + stageH * 0.21} ${width * 0.42},${floorY} ${width * 0.16},${floorY}`} fill="rgba(125, 211, 252, 0.06)" />
                {[0, 1, 2, 3, 4].map((di) => (
                  <line
                    key={`drop-${di}`}
                    x1={width * (0.24 + di * 0.025)}
                    y1={stageTop + stageH * 0.23 + ((frame * 8 + di * 28) % 140)}
                    x2={width * (0.238 + di * 0.025)}
                    y2={stageTop + stageH * 0.255 + ((frame * 8 + di * 28) % 140)}
                    stroke="#7dd3fc"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    opacity={0.55}
                  />
                ))}
                {/* Foggy Oval Bathroom Mirror on Right */}
                <g transform={`translate(${width * 0.80}, ${stageTop + stageH * 0.34})`} opacity={0.72}>
                  <ellipse cx={0} cy={0} rx={58} ry={82} fill="rgba(30, 58, 138, 0.45)" stroke="#7dd3fc" strokeWidth={4} />
                  <line x1={-26} y1={-30} x2={16} y2={-64} stroke="rgba(255, 255, 255, 0.45)" strokeWidth={5} strokeLinecap="round" />
                  <line x1={-16} y1={-8} x2={28} y2={-44} stroke="rgba(255, 255, 255, 0.30)" strokeWidth={3.5} strokeLinecap="round" />
                </g>
              </g>
            )}
          </g>
        )}

        {/* ==================== LAYER 3: STAGE & FLOOR (1.0x Parallax) ==================== */}
        {showStage && (
          <g>
            {/* Stage furniture aligned with character plane */}
            {type === "office" && (
              <g>
                <g
                  transform={
                    isPortrait
                      ? `translate(${width * 0.35}, ${floorY}) scale(1.40) translate(${-width * 0.35}, ${-floorY})`
                      : undefined
                  }
                >
                  <line x1={width * 0.345} y1={floorY - 60} x2={width * 0.345} y2={floorY - 10} stroke="#334155" strokeWidth={10} />
                  <path d={`M ${width * 0.345 - 38} ${floorY - 4} L ${width * 0.345} ${floorY - 14} L ${width * 0.345 + 38} ${floorY - 4}`} stroke="#334155" strokeWidth={7} strokeLinecap="round" fill="none" />
                  <circle cx={width * 0.345 - 38} cy={floorY - 2} r={6} fill="#0f172a" />
                  <circle cx={width * 0.345 + 38} cy={floorY - 2} r={6} fill="#0f172a" />
                  <rect x={width * 0.345 - 52} y={floorY - 165} width={24} height={104} rx={12} fill="#0ea5e9" stroke={inkStroke} strokeWidth={4.5 * swScale} />
                  <rect x={width * 0.345 - 50} y={floorY - 70} width={94} height={22} rx={10} fill="#0284c7" stroke={inkStroke} strokeWidth={4.5 * swScale} />
                </g>
                <g
                  transform={
                    isPortrait
                      ? `translate(${width * 0.50}, ${floorY}) scale(1.06, 1.36) translate(${-width * 0.50}, ${-floorY})`
                      : undefined
                  }
                >
                  <polygon points={`${width * 0.78},${floorY - 190} ${width * 0.56},${floorY - 110} ${width * 0.90},${floorY - 110}`} fill={`url(#lamp-${uid})`} />
                  <rect x={width * 0.52} y={floorY - 112} width={14} height={112} fill="#78350f" stroke="#451a03" strokeWidth={3} />
                  <rect x={width * 0.87} y={floorY - 112} width={14} height={112} fill="#78350f" stroke="#451a03" strokeWidth={3} />
                  <rect x={width * 0.49} y={floorY - 124} width={width * 0.43} height={18} rx={6} fill="#b45309" stroke="#451a03" strokeWidth={4} />
                  <path d={`M ${width * 0.56} ${floorY - 124} L ${width * 0.65} ${floorY - 124} L ${width * 0.68} ${floorY - 196} L ${width * 0.59} ${floorY - 196} Z`} fill="#334155" stroke="#0f172a" strokeWidth={4} strokeLinejoin="round" />
                  <polygon points={`${width * 0.595},${floorY - 190} ${width * 0.672},${floorY - 190} ${width * 0.645},${floorY - 132} ${width * 0.572},${floorY - 132}`} fill="#38bdf8" />
                  <rect x={width * 0.52} y={floorY - 130} width={width * 0.14} height={8} rx={4} fill="#94a3b8" stroke="#0f172a" strokeWidth={3} />
                  <rect x={width * 0.71} y={floorY - 154} width={28} height={30} rx={5} fill="#f43f5e" stroke="#0f172a" strokeWidth={3} />
                  <path
                    d={`M ${width * 0.722} ${floorY - 164 - ((frame * 0.5) % 14)} Q ${width * 0.73} ${floorY - 174 - ((frame * 0.5) % 14)} ${width * 0.72} ${floorY - 184 - ((frame * 0.5) % 14)}`}
                    stroke="rgba(255,255,255,0.75)"
                    strokeWidth={3}
                    strokeLinecap="round"
                    fill="none"
                  />
                  <rect x={width * 0.79} y={floorY - 132} width={44} height={10} rx={5} fill="#334155" />
                  <polyline points={`${width * 0.81},${floorY - 132} ${width * 0.84},${floorY - 180} ${width * 0.78},${floorY - 202}`} fill="none" stroke="#334155" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
                  <polygon points={`${width * 0.755},${floorY - 206} ${width * 0.805},${floorY - 206} ${width * 0.82},${floorY - 182} ${width * 0.74},${floorY - 182}`} fill="#f59e0b" stroke="#0f172a" strokeWidth={3.5} />
                </g>
                <g transform={`translate(${width * 0.12}, ${floorY})`}>
                  <polygon points="-22,-48 22,-48 16,0 -16,0" fill="#ea580c" stroke="#7c2d12" strokeWidth={3.5} />
                  <ellipse cx={-12} cy={-74} rx={16} ry={28} transform="rotate(-24 -12 -74)" fill="#16a34a" />
                  <ellipse cx={12} cy={-72} rx={15} ry={26} transform="rotate(24 12 -72)" fill="#22c55e" />
                  <ellipse cx={0} cy={-86} rx={14} ry={30} fill="#4ade80" />
                </g>
              </g>
            )}

            {type === "bedroom_night" && (
              <g
                transform={
                  isPortrait
                    ? `translate(${width * 0.65}, ${floorY}) scale(1.18) translate(${-width * 0.65}, ${-floorY})`
                    : undefined
                }
              >
                <rect x={width * 0.85} y={floorY - 195} width={24} height={195} rx={8} fill="#78350f" stroke="#451a03" strokeWidth={4} />
                <rect x={width * 0.52} y={floorY - 110} width={width * 0.35} height={70} rx={14} fill="#ffffff" stroke="#1e293b" strokeWidth={4} />
                <rect x={width * 0.51} y={floorY - 98} width={width * 0.27} height={66} rx={16} fill="#6366f1" stroke="#312e81" strokeWidth={4} />
                <rect x={width * 0.51} y={floorY - 98} width={width * 0.27} height={18} rx={8} fill="#a5b4fc" />
                <ellipse cx={width * 0.80} cy={floorY - 112} rx={34} ry={16} fill="#f8fafc" stroke="#94a3b8" strokeWidth={3} />
                <rect x={width * 0.53} y={floorY - 40} width={16} height={40} fill="#78350f" />
                <rect x={width * 0.84} y={floorY - 40} width={16} height={40} fill="#78350f" />
                <rect x={width * 0.42} y={floorY - 92} width={width * 0.08} height={92} rx={6} fill="#92400e" stroke="#451a03" strokeWidth={3.5} />
                <polygon points={`${width * 0.46},${floorY - 144} ${width * 0.39},${floorY - 92} ${width * 0.53},${floorY - 92}`} fill={`url(#lamp-${uid})`} />
                <rect x={width * 0.453} y={floorY - 122} width={10} height={30} fill="#cbd5e1" />
                <polygon points={`${width * 0.43},${floorY - 148} ${width * 0.49},${floorY - 148} ${width * 0.505},${floorY - 120} ${width * 0.415},${floorY - 120}`} fill="#fbbf24" stroke="#78350f" strokeWidth={3} />
              </g>
            )}

            {type === "lab" && (
              <g
                transform={
                  isPortrait
                    ? `translate(${width * 0.74}, ${floorY}) scale(1.18) translate(${-width * 0.74}, ${-floorY})`
                    : undefined
                }
              >
                <rect x={width * 0.54} y={floorY - 118} width={width * 0.40} height={18} rx={6} fill="#334155" stroke="#0f172a" strokeWidth={3.5} />
                <rect x={width * 0.57} y={floorY - 100} width={16} height={100} fill="#475569" />
                <rect x={width * 0.89} y={floorY - 100} width={16} height={100} fill="#475569" />
                <path
                  d={`M ${width * 0.67} ${floorY - 190} L ${width * 0.67} ${floorY - 162} L ${width * 0.63} ${floorY - 118} L ${width * 0.74} ${floorY - 118} L ${width * 0.70} ${floorY - 162} L ${width * 0.70} ${floorY - 190} Z`}
                  fill="#cffafe"
                  stroke="#0f172a"
                  strokeWidth={4}
                  strokeLinejoin="round"
                />
                <polygon points={`${width * 0.642},${floorY - 144} ${width * 0.728},${floorY - 144} ${width * 0.736},${floorY - 120} ${width * 0.634},${floorY - 120}`} fill="#06b6d4" />
                <circle cx={width * 0.685} cy={floorY - 196 - ((frame * 1.1) % 34)} r={6} fill="#38bdf8" opacity={0.8} />
                <circle cx={width * 0.695} cy={floorY - 208 - ((frame * 0.9 + 14) % 34)} r={4.5} fill="#a855f7" opacity={0.8} />
                <path d={`M ${width * 0.82} ${floorY - 118} L ${width * 0.82} ${floorY - 178} L ${width * 0.78} ${floorY - 192}`} stroke="#1e293b" strokeWidth={10} strokeLinecap="round" fill="none" />
                <rect x={width * 0.77} y={floorY - 130} width={54} height={12} rx={4} fill="#0f172a" />
              </g>
            )}

            {type === "classroom" && (
              <g
                transform={
                  isPortrait
                    ? `translate(${width * 0.76}, ${floorY}) scale(1.18) translate(${-width * 0.76}, ${-floorY})`
                    : undefined
                }
              >
                <rect x={width * 0.62} y={floorY - 108} width={width * 0.28} height={16} rx={5} fill="#d97706" stroke="#78350f" strokeWidth={3.5} />
                <rect x={width * 0.65} y={floorY - 92} width={14} height={92} fill="#92400e" />
                <rect x={width * 0.84} y={floorY - 92} width={14} height={92} fill="#92400e" />
                <rect x={width * 0.65} y={floorY - 126} width={54} height={16} rx={4} fill="#3b82f6" stroke="#1e293b" strokeWidth={3} />
                <rect x={width * 0.66} y={floorY - 142} width={48} height={16} rx={4} fill="#ec4899" stroke="#1e293b" strokeWidth={3} />
                <circle cx={width * 0.82} cy={floorY - 140} r={22} fill="#38bdf8" stroke="#1e293b" strokeWidth={3} />
                <path d={`M ${width * 0.80} ${floorY - 145} Q ${width * 0.82} ${floorY - 135} ${width * 0.835} ${floorY - 142}`} stroke="#22c55e" strokeWidth={7} strokeLinecap="round" fill="none" />
              </g>
            )}

            {type === "whiteboard" && (
              <g transform={`translate(${width * 0.14}, ${floorY})`}>
                <polygon points="-24,-52 24,-52 18,0 -18,0" fill="#ec4899" stroke="#831843" strokeWidth={3.5} />
                <ellipse cx={-12} cy={-78} rx={16} ry={28} transform="rotate(-22 -12 -78)" fill="#10b981" />
                <ellipse cx={12} cy={-76} rx={15} ry={26} transform="rotate(22 12 -76)" fill="#34d399" />
              </g>
            )}

            {type === "outdoor_field" && (
              <g>
                <g transform={`translate(${width * 0.14}, ${floorY})`}>
                  <rect x={-10} y={-88} width={20} height={88} rx={4} fill="#92400e" />
                  <circle cx={0} cy={-114} r={44} fill="#16a34a" />
                  <circle cx={-24} cy={-96} r={32} fill="#15803d" />
                  <circle cx={24} cy={-96} r={30} fill="#22c55e" />
                </g>
                <g transform={`translate(${width * 0.87}, ${floorY})`}>
                  <rect x={-8} y={-74} width={16} height={74} rx={4} fill="#92400e" />
                  <circle cx={0} cy={-96} r={36} fill="#16a34a" />
                  <circle cx={18} cy={-80} r={24} fill="#4ade80" />
                </g>
                {[0.28, 0.64, 0.74].map((fx, i) => (
                  <g key={fx} transform={`translate(${width * fx}, ${floorY - 14})`}>
                    <line x1={0} y1={0} x2={0} y2={14} stroke="#15803d" strokeWidth={3} />
                    <circle cx={0} cy={0} r={7} fill={i === 0 ? "#f43f5e" : i === 1 ? "#facc15" : "#a855f7"} />
                    <circle cx={0} cy={0} r={3} fill="#ffffff" />
                  </g>
                ))}
              </g>
            )}

            {type === "doorway_hall" && (() => {
              const doorOpen =
                doorOpenAtSec === undefined
                  ? 1
                  : interpolate(sceneSec, [doorOpenAtSec, doorOpenAtSec + 0.38], [0, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: Easing.out(Easing.cubic),
                    });
              const doorW = isPortrait ? 166 : 144;
              const doorH = isPortrait ? 445 : 285;
              const doorX = width * 0.38;
              const leafWidth = Math.max(20, doorW * Math.cos(doorOpen * 1.18));
              const leafSkewY = doorOpen * 18;
              return (
                <g>
                  {/* Kitchen tile floor strip on right (x: 0.42..width*1.6) */}
                  <rect x={width * 0.42} y={floorY} width={width * 1.2} height={140} fill="rgba(254, 249, 195, 0.14)" />
                  {[0.46, 0.56, 0.66, 0.76, 0.86, 0.96].map((tx, ti) => (
                    <rect
                      key={`kfloor-${ti}`}
                      x={width * tx}
                      y={floorY + 10}
                      width={width * 0.07}
                      height={36}
                      rx={4}
                      fill="rgba(255, 255, 255, 0.10)"
                    />
                  ))}

                  {/* Full Kitchen Countertop: Sink + Stove + Kettle + Mug + Fridge (x: 0.50..0.97) */}
                  <g
                    transform={
                      isPortrait
                        ? `translate(${width * 0.76}, ${floorY}) scale(1.18) translate(${-width * 0.76}, ${-floorY})`
                        : undefined
                    }
                  >
                    {/* Base kitchen cabinets */}
                    <rect x={width * 0.50} y={floorY - 122} width={width * 0.34} height={122} rx={6} fill="#334155" stroke={inkStroke} strokeWidth={4 * swScale} />
                    <line x1={width * 0.62} y1={floorY - 122} x2={width * 0.62} y2={floorY} stroke={inkStroke} strokeWidth={3} />
                    <line x1={width * 0.73} y1={floorY - 122} x2={width * 0.73} y2={floorY} stroke={inkStroke} strokeWidth={3} />
                    {/* Marble/steel countertop */}
                    <rect x={width * 0.49} y={floorY - 134} width={width * 0.36} height={16} rx={5} fill="#e2e8f0" stroke={inkStroke} strokeWidth={3.5 * swScale} />

                    {/* Kitchen Sink & Curved Chrome Faucet (x ~ 0.54) */}
                    <rect x={width * 0.515} y={floorY - 134} width={width * 0.08} height={8} rx={3} fill="#64748b" />
                    <path
                      d={`M ${width * 0.555} ${floorY - 134} L ${width * 0.555} ${floorY - 166} Q ${width * 0.555} ${floorY - 180} ${width * 0.535} ${floorY - 168}`}
                      fill="none"
                      stroke="#cbd5e1"
                      strokeWidth={5.5}
                      strokeLinecap="round"
                    />

                    {/* Gas Stove + Steaming Kettle/Pan (x ~ 0.67..0.75) */}
                    <rect x={width * 0.65} y={floorY - 140} width={width * 0.11} height={8} rx={3} fill="#0f172a" />
                    <path d={`M ${width * 0.665} ${floorY - 140} L ${width * 0.735} ${floorY - 140} L ${width * 0.728} ${floorY - 168} L ${width * 0.672} ${floorY - 168} Z`} fill="#f59e0b" stroke={inkStroke} strokeWidth={3} strokeLinejoin="round" />
                    <rect x={width * 0.682} y={floorY - 176} width={28} height={8} rx={4} fill="#78350f" />
                    <path
                      d={`M ${width * 0.696} ${floorY - 184 - ((frame * 0.7) % 14)} Q ${width * 0.706} ${floorY - 194 - ((frame * 0.7) % 14)} ${width * 0.695} ${floorY - 204 - ((frame * 0.7) % 14)}`}
                      stroke="#fef08a"
                      strokeWidth={3}
                      strokeLinecap="round"
                      fill="none"
                      opacity={0.85}
                    />

                    {/* Coffee mug on right side of counter */}
                    <rect x={width * 0.78} y={floorY - 162} width={26} height={28} rx={5} fill="#f43f5e" stroke={inkStroke} strokeWidth={3} />
                    <path d={`M ${width * 0.78 + 26} ${floorY - 156} Q ${width * 0.78 + 36} ${floorY - 148} ${width * 0.78 + 26} ${floorY - 140}`} fill="none" stroke={inkStroke} strokeWidth={3} />

                    {/* Two-door Refrigerator on far right */}
                    <rect x={width * 0.85} y={floorY - 266} width={width * 0.12} height={266} rx={10} fill="#f1f5f9" stroke={inkStroke} strokeWidth={4 * swScale} />
                    <line x1={width * 0.85} y1={floorY - 178} x2={width * 0.97} y2={floorY - 178} stroke={inkStroke} strokeWidth={3.5} />
                    <rect x={width * 0.865} y={floorY - 216} width={6} height={26} rx={3} fill="#64748b" />
                    <rect x={width * 0.865} y={floorY - 154} width={6} height={38} rx={3} fill="#64748b" />
                  </g>

                  {/* Physical Doorway Frame & Swinging Door Leaf at x = 0.38 */}
                  <g>
                    <rect
                      x={doorX - doorW / 2 - 14}
                      y={floorY - doorH - 14}
                      width={doorW + 28}
                      height={doorH + 14}
                      rx={12}
                      fill="#78350f"
                      stroke={inkStroke}
                      strokeWidth={4.5 * swScale}
                    />
                    <rect
                      x={doorX - doorW / 2}
                      y={floorY - doorH}
                      width={doorW}
                      height={doorH}
                      rx={4}
                      fill="#fef9c3"
                      opacity={0.22 + doorOpen * 0.78}
                    />
                    {doorOpen > 0.05 && (
                      <polygon
                        points={`${doorX - doorW / 2},${floorY} ${doorX + doorW / 2},${floorY} ${doorX + doorW * 1.35},${floorY + 55} ${doorX - doorW * 0.7},${floorY + 55}`}
                        fill="rgba(254, 240, 138, 0.24)"
                        opacity={doorOpen}
                      />
                    )}
                    <polygon
                      points={`${doorX - doorW / 2},${floorY - doorH} ${doorX - doorW / 2 + leafWidth},${floorY - doorH + leafSkewY} ${doorX - doorW / 2 + leafWidth},${floorY + leafSkewY * 0.2} ${doorX - doorW / 2},${floorY}`}
                      fill="#b45309"
                      stroke={inkStroke}
                      strokeWidth={4 * swScale}
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={doorX - doorW / 2 + leafWidth - 15}
                      cy={floorY - doorH * 0.45 + leafSkewY * 0.45}
                      r={Math.max(4, 7 * Math.cos(doorOpen * 0.9))}
                      fill="#facc15"
                      stroke="#0f172a"
                      strokeWidth={2.5}
                    />
                  </g>
                </g>
              );
            })()}

            {type === "archive_vault" && (
              <g
                transform={
                  isPortrait
                    ? `translate(${width * 0.76}, ${floorY}) scale(1.18) translate(${-width * 0.76}, ${-floorY})`
                    : undefined
                }
              >
                {/* Foreground archive desk with stacked case folders & detective lamp */}
                <rect x={width * 0.62} y={floorY - 112} width={width * 0.30} height={18} rx={6} fill="#92400e" stroke={inkStroke} strokeWidth={4 * swScale} />
                <rect x={width * 0.65} y={floorY - 94} width={14} height={94} fill="#78350f" />
                <rect x={width * 0.86} y={floorY - 94} width={14} height={94} fill="#78350f" />
                {/* Stacked manila folders */}
                <rect x={width * 0.66} y={floorY - 128} width={66} height={14} rx={4} fill="#fde047" stroke="#0f172a" strokeWidth={2.8} />
                <rect x={width * 0.67} y={floorY - 142} width={58} height={14} rx={4} fill="#f59e0b" stroke="#0f172a" strokeWidth={2.8} />
                {/* Detective green/gold banker lamp */}
                <rect x={width * 0.81} y={floorY - 120} width={38} height={8} rx={4} fill="#334155" />
                <line x1={width * 0.83} y1={floorY - 120} x2={width * 0.83} y2={floorY - 156} stroke="#eab308" strokeWidth={6} strokeLinecap="round" />
                <polygon
                  points={`${width * 0.79},${floorY - 156} ${width * 0.87},${floorY - 156} ${width * 0.855},${floorY - 174} ${width * 0.805},${floorY - 174}`}
                  fill="#10b981"
                  stroke="#0f172a"
                  strokeWidth={3}
                />
              </g>
            )}

            {type === "room_exit" && (() => {
              const doorOpen =
                doorOpenAtSec === undefined
                  ? 1
                  : interpolate(sceneSec, [doorOpenAtSec, doorOpenAtSec + 0.34], [0, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: Easing.out(Easing.cubic),
                    });
              const doorW = isPortrait ? 186 : 154;
              const doorH = isPortrait ? 450 : 285;
              const doorX = width * 0.74;
              const doorLeft = doorX - doorW / 2;
              const doorRight = doorX + doorW / 2;
              const leafWidth = Math.max(20, doorW * Math.cos(doorOpen * 1.18));
              const leafSkewY = doorOpen * 18;
              return (
                <g>
                  {/* Cozy side plant + coffee table on left */}
                  <g transform={`translate(${width * 0.11}, ${floorY})`}>
                    <polygon points="-24,-52 24,-52 17,0 -17,0" fill="#ea580c" stroke={inkStroke} strokeWidth={3.5} />
                    <ellipse cx={-12} cy={-78} rx={16} ry={28} transform="rotate(-24 -12 -78)" fill="#16a34a" />
                    <ellipse cx={12} cy={-76} rx={15} ry={26} transform="rotate(24 12 -76)" fill="#22c55e" />
                    <ellipse cx={0} cy={-90} rx={14} ry={30} fill="#4ade80" />
                  </g>

                  {/* Right-side Exit Doorway Frame & Door Leaf hinged on RIGHT jamb */}
                  <g>
                    <rect
                      x={doorLeft - 14}
                      y={floorY - doorH - 14}
                      width={doorW + 28}
                      height={doorH + 14}
                      rx={12}
                      fill="#78350f"
                      stroke={inkStroke}
                      strokeWidth={4.5 * swScale}
                    />
                    {/* Warm glowing interior portal to Kitchen */}
                    <rect
                      x={doorLeft}
                      y={floorY - doorH}
                      width={doorW}
                      height={doorH}
                      rx={4}
                      fill="#fef9c3"
                      opacity={0.22 + doorOpen * 0.78}
                    />
                    {doorOpen > 0.05 && (
                      <polygon
                        points={`${doorLeft},${floorY} ${doorRight},${floorY} ${doorRight + 30},${floorY + 55} ${doorLeft - 140},${floorY + 55}`}
                        fill="rgba(254, 240, 138, 0.24)"
                        opacity={doorOpen}
                      />
                    )}
                    {/* Door leaf hinged at doorRight swinging inward */}
                    <polygon
                      points={`${doorRight - leafWidth},${floorY - doorH + leafSkewY} ${doorRight},${floorY - doorH} ${doorRight},${floorY} ${doorRight - leafWidth},${floorY + leafSkewY * 0.2}`}
                      fill="#b45309"
                      stroke={inkStroke}
                      strokeWidth={4 * swScale}
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={doorRight - leafWidth + 16}
                      cy={floorY - doorH * 0.45 + leafSkewY * 0.45}
                      r={Math.max(4, 7 * Math.cos(doorOpen * 0.9))}
                      fill="#facc15"
                      stroke="#0f172a"
                      strokeWidth={2.5}
                    />
                  </g>
                </g>
              );
            })()}

            {type === "kitchen_entry" && (() => {
              const doorOpen =
                doorOpenAtSec === undefined
                  ? 1
                  : interpolate(sceneSec, [doorOpenAtSec, doorOpenAtSec + 0.30], [0.65, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: Easing.out(Easing.cubic),
                    });
              const doorW = isPortrait ? 172 : 148;
              const doorH = isPortrait ? 450 : 285;
              const doorX = width * 0.14;
              const doorLeft = doorX - doorW / 2;
              const leafWidth = Math.max(22, doorW * Math.cos(doorOpen * 1.18));
              const leafSkewY = doorOpen * 18;
              return (
                <g>
                  {/* Left-side Entry Doorway where Si Lidi emerges */}
                  <g>
                    <rect
                      x={doorLeft - 14}
                      y={floorY - doorH - 14}
                      width={doorW + 28}
                      height={doorH + 14}
                      rx={12}
                      fill="#78350f"
                      stroke={inkStroke}
                      strokeWidth={4.5 * swScale}
                    />
                    <rect
                      x={doorLeft}
                      y={floorY - doorH}
                      width={doorW}
                      height={doorH}
                      rx={4}
                      fill="#fef9c3"
                      opacity={0.92}
                    />
                    <polygon
                      points={`${doorLeft},${floorY} ${doorLeft + doorW},${floorY} ${doorLeft + doorW + 110},${floorY + 55} ${doorLeft - 30},${floorY + 55}`}
                      fill="rgba(254, 240, 138, 0.20)"
                    />
                    <polygon
                      points={`${doorLeft},${floorY - doorH} ${doorLeft + leafWidth},${floorY - doorH + leafSkewY} ${doorLeft + leafWidth},${floorY + leafSkewY * 0.2} ${doorLeft},${floorY}`}
                      fill="#b45309"
                      stroke={inkStroke}
                      strokeWidth={4 * swScale}
                      strokeLinejoin="round"
                    />
                  </g>

                  {/* Full Spacious Kitchen Counter, Sink, Stove, Kettle, Mug, Fridge */}
                  <g
                    transform={
                      isPortrait
                        ? `translate(${width * 0.68}, ${floorY}) scale(1.22) translate(${-width * 0.68}, ${-floorY})`
                        : undefined
                    }
                  >
                    <rect x={width * 0.34} y={floorY - 124} width={width * 0.48} height={124} rx={6} fill="#334155" stroke={inkStroke} strokeWidth={4 * swScale} />
                    <line x1={width * 0.49} y1={floorY - 124} x2={width * 0.49} y2={floorY} stroke={inkStroke} strokeWidth={3} />
                    <line x1={width * 0.65} y1={floorY - 124} x2={width * 0.65} y2={floorY} stroke={inkStroke} strokeWidth={3} />
                    <rect x={width * 0.33} y={floorY - 136} width={width * 0.50} height={16} rx={5} fill="#e2e8f0" stroke={inkStroke} strokeWidth={3.5 * swScale} />

                    {/* Sink & Faucet */}
                    <rect x={width * 0.37} y={floorY - 136} width={width * 0.10} height={8} rx={3} fill="#64748b" />
                    <path
                      d={`M ${width * 0.42} ${floorY - 136} L ${width * 0.42} ${floorY - 170} Q ${width * 0.42} ${floorY - 184} ${width * 0.395} ${floorY - 172}`}
                      fill="none"
                      stroke="#cbd5e1"
                      strokeWidth={6}
                      strokeLinecap="round"
                    />

                    {/* Stove + Steaming Kettle */}
                    <rect x={width * 0.57} y={floorY - 142} width={width * 0.14} height={8} rx={3} fill="#0f172a" />
                    <path
                      d={`M ${width * 0.59} ${floorY - 142} L ${width * 0.69} ${floorY - 142} L ${width * 0.68} ${floorY - 172} L ${width * 0.60} ${floorY - 172} Z`}
                      fill="#f59e0b"
                      stroke={inkStroke}
                      strokeWidth={3.5}
                      strokeLinejoin="round"
                    />
                    <rect x={width * 0.615} y={floorY - 180} width={34} height={8} rx={4} fill="#78350f" />
                    <path
                      d={`M ${width * 0.635} ${floorY - 188 - ((frame * 0.7) % 14)} Q ${width * 0.646} ${floorY - 198 - ((frame * 0.7) % 14)} ${width * 0.634} ${floorY - 208 - ((frame * 0.7) % 14)}`}
                      stroke="#fef08a"
                      strokeWidth={3.5}
                      strokeLinecap="round"
                      fill="none"
                      opacity={0.85}
                    />

                    {/* Red Mug */}
                    <rect x={width * 0.74} y={floorY - 166} width={28} height={30} rx={5} fill="#f43f5e" stroke={inkStroke} strokeWidth={3} />
                    <path d={`M ${width * 0.74 + 28} ${floorY - 160} Q ${width * 0.74 + 38} ${floorY - 151} ${width * 0.74 + 28} ${floorY - 142}`} fill="none" stroke={inkStroke} strokeWidth={3} />

                    {/* Two-door Refrigerator */}
                    <rect x={width * 0.83} y={floorY - 270} width={width * 0.13} height={270} rx={10} fill="#f1f5f9" stroke={inkStroke} strokeWidth={4.5 * swScale} />
                    <line x1={width * 0.83} y1={floorY - 180} x2={width * 0.96} y2={floorY - 180} stroke={inkStroke} strokeWidth={3.5} />
                    <rect x={width * 0.848} y={floorY - 222} width={6} height={28} rx={3} fill="#64748b" />
                    <rect x={width * 0.848} y={floorY - 154} width={6} height={40} rx={3} fill="#64748b" />
                  </g>
                </g>
              );
            })()}

            {type === "bedroom_3am" && (() => {
              const isPhoneGlare = moodStage === "phone_glare";
              const isWarmReading = moodStage === "warm_reading";
              const clockText = isPhoneGlare ? "03:04" : "03:00";
              return (
                <g>
                  {/* Side-view Bed aligned cleanly on floorY (x: 0.10..0.535, mattress top floorY - 102, pillow cx 0.185) */}
                  <rect x={width * 0.10} y={floorY - 196} width={22} height={196} rx={7} fill="#78350f" stroke={inkStroke} strokeWidth={4 * swScale} />
                  <rect x={width * 0.52} y={floorY - 118} width={16} height={118} rx={5} fill="#78350f" stroke={inkStroke} strokeWidth={3.5 * swScale} />
                  {/* Mattress & pillow */}
                  <rect x={width * 0.115} y={floorY - 102} width={width * 0.415} height={64} rx={12} fill="#f8fafc" stroke={inkStroke} strokeWidth={4 * swScale} />
                  <ellipse cx={width * 0.185} cy={floorY - 106} rx={42} ry={16} fill="#e2e8f0" stroke={inkStroke} strokeWidth={3} />
                  {/* Blanket folded cleanly along right half of bed */}
                  <rect x={width * 0.255} y={floorY - 98} width={width * 0.275} height={62} rx={12} fill={isPhoneGlare ? "#0ea5e9" : "#4338ca"} stroke={inkStroke} strokeWidth={4 * swScale} />
                  <rect x={width * 0.255} y={floorY - 98} width={width * 0.275} height={16} rx={8} fill={isPhoneGlare ? "#bae6fd" : "#a5b4fc"} />
                  {/* Wooden bed frame base */}
                  <rect x={width * 0.11} y={floorY - 40} width={width * 0.425} height={16} rx={4} fill="#92400e" stroke={inkStroke} strokeWidth={3.5} />
                  <rect x={width * 0.13} y={floorY - 24} width={14} height={24} fill="#78350f" />
                  <rect x={width * 0.49} y={floorY - 24} width={14} height={24} fill="#78350f" />

                  {/* Nightstand + Glowing Digital 03:00 Clock + Lamp (x: 0.57..0.68) */}
                  <rect x={width * 0.57} y={floorY - 96} width={width * 0.12} height={96} rx={6} fill="#92400e" stroke={inkStroke} strokeWidth={3.8 * swScale} />
                  <line x1={width * 0.585} y1={floorY - 50} x2={width * 0.675} y2={floorY - 50} stroke={inkStroke} strokeWidth={2.5} />
                  {/* Digital alarm clock on nightstand */}
                  <rect x={width * 0.58} y={floorY - 122} width={58} height={26} rx={5} fill="#090d16" stroke={inkStroke} strokeWidth={2.8} />
                    <text
                      x={width * 0.58 + 29}
                      y={floorY - 104}
                      textAnchor="middle"
                      fontSize={14}
                      fontWeight={900}
                      fontFamily="monospace"
                      fill="#ef4444"
                      opacity={0.75 + 0.25 * Math.sin(frame * 0.28)}
                    >
                      {clockText}
                    </text>

                  {/* Reading Lamp / Cozy Armchair on right (x: 0.72..0.92) */}
                  {isWarmReading && (
                    <polygon
                      points={`${width * 0.77},${floorY - 210} ${width * 0.60},${floorY + 10} ${width * 0.94},${floorY + 10}`}
                      fill={`url(#lamp-${uid})`}
                    />
                  )}
                  <rect x={width * 0.764} y={floorY - 196} width={12} height={196} fill="#94a3b8" stroke={inkStroke} strokeWidth={3} />
                  <rect x={width * 0.74} y={floorY - 10} width={60} height={10} rx={5} fill="#475569" stroke={inkStroke} strokeWidth={2.5} />
                  <polygon
                    points={`${width * 0.735},${floorY - 228} ${width * 0.805},${floorY - 228} ${width * 0.825},${floorY - 188} ${width * 0.715},${floorY - 188}`}
                    fill={isWarmReading ? "#fde047" : "#fbbf24"}
                    stroke={inkStroke}
                    strokeWidth={3.5}
                    opacity={isWarmReading ? 1 : 0.55}
                  />
                </g>
              );
            })()}

            {type === "sleep_control_room" && (
              <g>
                {/* Noir Lab Control Console on Right */}
                <rect x={width * 0.56} y={floorY - 108} width={width * 0.36} height={108} rx={8} fill="#1e293b" stroke={inkStroke} strokeWidth={4 * swScale} />
                <rect x={width * 0.54} y={floorY - 122} width={width * 0.40} height={18} rx={6} fill="#334155" stroke={inkStroke} strokeWidth={3.5 * swScale} />
                {/* Glowing Breaker Switch Box */}
                <rect x={width * 0.68} y={floorY - 182} width={64} height={60} rx={8} fill="#0f172a" stroke="#facc15" strokeWidth={3.5} />
                <circle cx={width * 0.71 + 10} cy={floorY - 152} r={10} fill={moodStage === "hormone_awake" ? "#ef4444" : "#334155"} />
                <text x={width * 0.68 + 32} y={floorY - 130} textAnchor="middle" fontSize={10} fontWeight={900} fontFamily="monospace" fill="#facc15">
                  {moodStage === "hormone_awake" ? "ON!" : "STANDBY"}
                </text>
              </g>
            )}

            {type === "mind_shadow" && (
              <g>
                {/* Subtle floor reflection bars in thought void */}
                <rect x={width * 0.14} y={floorY - 8} width={width * 0.72} height={8} rx={4} fill="rgba(250, 204, 21, 0.20)" />
              </g>
            )}

            {type === "server_room" && (
              <g opacity={0.82}>
                {[0.08, 0.80].map((rx, ri) => (
                  <g key={`rack-${ri}`}>
                    <rect
                      x={width * rx}
                      y={floorY - (isPortrait ? 360 : 280)}
                      width={width * 0.12}
                      height={isPortrait ? 360 : 280}
                      rx={8}
                      fill="#0f172a"
                      stroke={inkStroke}
                      strokeWidth={3.5 * swScale}
                    />
                    {[0, 1, 2, 3, 4].map((slot) => {
                      const sy = floorY - (isPortrait ? 330 : 254) + slot * (isPortrait ? 64 : 48);
                      const blink = Math.sin(frame * 0.22 + ri * 2 + slot) > 0;
                      return (
                        <g key={`slot-${slot}`}>
                          <rect x={width * rx + 10} y={sy} width={width * 0.12 - 20} height={24} rx={4} fill="#1e293b" />
                          <circle cx={width * rx + 22} cy={sy + 12} r={4} fill={blink ? "#22c55e" : "#38bdf8"} />
                          <circle cx={width * rx + 36} cy={sy + 12} r={4} fill="#facc15" opacity={blink ? 0.9 : 0.3} />
                        </g>
                      );
                    })}
                  </g>
                ))}
              </g>
            )}

            {type === "terminal_noir" && (
              <g opacity={0.86}>
                <rect
                  x={width * 0.60}
                  y={floorY - 96}
                  width={width * 0.30}
                  height={96}
                  rx={6}
                  fill="#1e293b"
                  stroke={inkStroke}
                  strokeWidth={3.5 * swScale}
                />
                <rect
                  x={width * 0.58}
                  y={floorY - 110}
                  width={width * 0.34}
                  height={16}
                  rx={5}
                  fill="#334155"
                  stroke={inkStroke}
                  strokeWidth={3 * swScale}
                />
                {/* Dual glowing noir code monitors */}
                <rect x={width * 0.63} y={floorY - 190} width={86} height={64} rx={6} fill="#020617" stroke="#38bdf8" strokeWidth={3} />
                <line x1={width * 0.63 + 12} y1={floorY - 170} x2={width * 0.63 + 68} y2={floorY - 170} stroke="#22c55e" strokeWidth={3} />
                <line x1={width * 0.63 + 12} y1={floorY - 154} x2={width * 0.63 + 52} y2={floorY - 154} stroke="#facc15" strokeWidth={3} />
                <rect x={width * 0.63 + 40} y={floorY - 126} width={8} height={16} fill="#475569" />
              </g>
            )}

            {/* Overscanned Ground / Floor Surface */}
            <rect x={ox} y={floorY} width={ow} height={height * 1.8} fill={`url(#floor-${uid})`} />
            {type === "kitchen_entry" && (
              <g opacity={0.18}>
                {[0.08, 0.22, 0.36, 0.50, 0.64, 0.78, 0.92].map((tx, ti) => (
                  <rect
                    key={`kentry-tile-${ti}`}
                    x={width * tx}
                    y={floorY + 12}
                    width={width * 0.10}
                    height={38}
                    rx={5}
                    fill="#ffffff"
                  />
                ))}
              </g>
            )}
            {spotlight?.enabled && (
              <ellipse
                cx={width * 0.44}
                cy={floorY + 34}
                rx={width * 0.36}
                ry={44}
                fill={`url(#spot-pool-${uid})`}
              />
            )}
            <line x1={ox} y1={floorY} x2={width * 1.75} y2={floorY} stroke={pal.floorLine} strokeWidth={6 * swScale} />
            <line x1={ox} y1={floorY + 56} x2={width * 1.75} y2={floorY + 56} stroke="rgba(255,255,255,0.14)" strokeWidth={3} />
            <line x1={ox} y1={floorY + 130} x2={width * 1.75} y2={floorY + 130} stroke="rgba(0,0,0,0.08)" strokeWidth={3} />
          </g>
        )}

        {/* ==================== LAYER 4: FOREGROUND (1.35x Parallax) ==================== */}
        {showFg && (
          <g opacity={0.85}>
            {type === "outdoor_field" && (
              <g>
                <circle cx={width * 0.10} cy={height * 0.34} r={10} fill="rgba(254, 240, 138, 0.25)" />
                <circle cx={width * 0.90} cy={height * 0.42} r={14} fill="rgba(255, 255, 255, 0.2)" />
              </g>
            )}
            {(type === "office" || type === "bedroom_night") && (
              <g>
                <circle cx={width * 0.06} cy={height * 0.56} r={14} fill="rgba(254, 240, 138, 0.16)" />
                <circle cx={width * 0.94} cy={height * 0.64} r={18} fill="rgba(165, 180, 252, 0.14)" />
              </g>
            )}
            {(type === "lab" || type === "stage") && (
              <g>
                <circle cx={width * 0.07} cy={height * 0.62} r={16} fill="rgba(56, 189, 248, 0.16)" />
                <circle cx={width * 0.93} cy={height * 0.54} r={20} fill="rgba(232, 121, 249, 0.14)" />
              </g>
            )}
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
