import React, { useId } from "react";
import { Star } from "@remotion/shapes";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { getSkinConfig } from "../skins";
import type { SkinId, VfxEvent } from "../types/scene";

interface VfxLayerProps {
  events: VfxEvent[];
  sceneDurationInFrames: number;
  width: number;
  height: number;
  isPortrait: boolean;
  layerFilter?: "all" | "ambient" | "overlay";
  skin?: SkinId;
}

const AMBIENT_VFX = new Set(["light_rays", "bokeh_particles", "energy_sparks"]);

function resolveVfxTiming(
  ev: VfxEvent,
  sceneDur: number,
  fps: number,
): { startFrame: number; durFrames: number } {
  const startFrame =
    ev.startAtSec !== undefined
      ? Math.min(sceneDur - 2, Math.max(0, Math.round(ev.startAtSec * fps)))
      : ev.startAt > 1.0
        ? Math.min(sceneDur - 2, Math.max(0, Math.round(ev.startAt * fps)))
        : Math.min(sceneDur - 2, Math.max(0, Math.round(ev.startAt * sceneDur)));
  const durFrames =
    ev.durationSec !== undefined
      ? Math.max(4, Math.round(ev.durationSec * fps))
      : ev.duration > 1.0
        ? Math.max(4, Math.round(ev.duration * fps))
        : Math.max(4, Math.round(ev.duration * sceneDur));
  return { startFrame, durFrames };
}

const SpeedLinesVfx: React.FC<{
  localFrame: number;
  durFrames: number;
  width: number;
  height: number;
  color: string;
  intensity: number;
}> = ({ localFrame, durFrames, width, height, color, intensity }) => {
  const progress = Math.min(1, localFrame / Math.max(1, durFrames));
  const fade =
    Math.min(1, localFrame / 4) *
    interpolate(progress, [0.7, 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cx = width * 0.5;
  const cy = height * 0.45;
  const maxR = Math.hypot(width, height) * 0.65;
  const innerBase = Math.min(width, height) * 0.42;

  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <g opacity={Math.min(0.85, 0.52 * intensity * fade)}>
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = (i / 24) * Math.PI * 2 + (localFrame * 0.015);
          const jitter = Math.sin(localFrame * 0.55 + i * 2.1) * (width * 0.04);
          const r1 = innerBase + jitter;
          const r2 = maxR;
          return (
            <line
              key={i}
              x1={cx + Math.cos(angle) * r1}
              y1={cy + Math.sin(angle) * r1}
              x2={cx + Math.cos(angle) * r2}
              y2={cy + Math.sin(angle) * r2}
              stroke={color}
              strokeWidth={i % 2 === 0 ? 4.5 : 2.5}
              strokeLinecap="round"
            />
          );
        })}
      </g>
    </svg>
  );
};

const ImpactBurstVfx: React.FC<{
  localFrame: number;
  durFrames: number;
  fps: number;
  cx: number;
  cy: number;
  width: number;
  height: number;
  color: string;
  intensity: number;
}> = ({ localFrame, durFrames, fps, cx, cy, width, height, color, intensity }) => {
  const p = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 200, mass: 0.6 },
    durationInFrames: durFrames,
  });
  const fade = interpolate(localFrame, [0, durFrames * 0.4, durFrames], [0.95, 0.7, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const baseR = Math.min(width, height) * 0.24;

  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <g opacity={Math.min(1, fade * intensity)}>
        <circle
          cx={cx}
          cy={cy}
          r={Math.max(4, baseR * (0.25 + p * 1.15))}
          fill="none"
          stroke={color}
          strokeWidth={Math.max(1.5, 8 * (1 - p * 0.75))}
        />
        {Array.from({ length: 10 }).map((_, i) => {
          const ang = (i / 10) * Math.PI * 2 + 0.18;
          const rStart = baseR * (0.35 + p * 0.85);
          const rEnd = baseR * (0.55 + p * 1.25);
          return (
            <line
              key={i}
              x1={cx + Math.cos(ang) * rStart}
              y1={cy + Math.sin(ang) * rStart}
              x2={cx + Math.cos(ang) * rEnd}
              y2={cy + Math.sin(ang) * rEnd}
              stroke={color}
              strokeWidth={4.5}
              strokeLinecap="round"
            />
          );
        })}
      </g>
    </svg>
  );
};

const LightRaysVfx: React.FC<{
  localFrame: number;
  durFrames: number;
  width: number;
  height: number;
  color: string;
  intensity: number;
}> = ({ localFrame, durFrames, width, height, color, intensity }) => {
  const uid = useId().replace(/:/g, "");
  const fade =
    Math.min(1, localFrame / 10) *
    interpolate(localFrame, [durFrames - 10, durFrames], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const sway = Math.sin(localFrame * 0.04) * width * 0.03;

  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <linearGradient id={`ray-${uid}`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.28 * intensity} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <g opacity={fade}>
        <polygon
          points={`${width * 0.12},0 ${width * 0.34},0 ${width * 0.66 + sway},${height * 0.78} ${width * 0.28 + sway},${height * 0.78}`}
          fill={`url(#ray-${uid})`}
        />
        <polygon
          points={`${width * 0.56},0 ${width * 0.76},0 ${width * 0.96 - sway},${height * 0.76} ${width * 0.62 - sway},${height * 0.76}`}
          fill={`url(#ray-${uid})`}
        />
      </g>
    </svg>
  );
};

const BokehParticlesVfx: React.FC<{
  localFrame: number;
  durFrames: number;
  width: number;
  height: number;
  color: string;
  intensity: number;
  isPortrait: boolean;
}> = ({ localFrame, durFrames, width, height, color, intensity, isPortrait }) => {
  const fade =
    Math.min(1, localFrame / 8) *
    interpolate(localFrame, [durFrames - 8, durFrames], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const maxY = isPortrait ? height * 0.76 : height * 0.82;

  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <g opacity={fade}>
        {Array.from({ length: 14 }).map((_, i) => {
          const seedX = ((i * 73 + 19) % 88) / 100 + 0.06;
          const seedY = ((i * 41 + 11) % 70) / 100 + 0.05;
          const speed = 0.65 + (i % 4) * 0.25;
          const r = 7 + (i % 5) * 4.5;
          const yPos = ((seedY * maxY - localFrame * speed) % maxY + maxY) % maxY;
          const xPos = width * seedX + Math.sin(localFrame * 0.05 + i) * 14;
          const pulseOp = (0.18 + 0.24 * Math.abs(Math.sin(localFrame * 0.07 + i))) * intensity;
          return (
            <circle
              key={i}
              cx={xPos}
              cy={yPos}
              r={r}
              fill={color}
              opacity={Math.min(0.65, pulseOp)}
            />
          );
        })}
      </g>
    </svg>
  );
};

const ConfettiBurstVfx: React.FC<{
  localFrame: number;
  durFrames: number;
  fps: number;
  cx: number;
  cy: number;
  width: number;
  height: number;
  intensity: number;
  palette: string[];
}> = ({ localFrame, durFrames, fps, cx, cy, width, height, intensity, palette }) => {
  const t = localFrame / Math.max(1, fps);
  const fade = interpolate(localFrame, [0, durFrames * 0.7, durFrames], [1, 0.9, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const gravity = 460;

  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <g opacity={Math.min(1, fade * intensity)}>
        {Array.from({ length: 26 }).map((_, i) => {
          const angle = -Math.PI + ((i + 0.5) / 26) * Math.PI * 2;
          const speed = 190 + (i % 5) * 65;
          const vx = Math.cos(angle) * speed;
          const vy = Math.sin(angle) * speed - 170;
          const px = cx + vx * t;
          const py = cy + vy * t + 0.5 * gravity * t * t;
          if (py > height * 0.78) return null;
          const rot = (i * 47 + localFrame * (i % 2 === 0 ? 12 : -10)) % 360;
          const col = palette[i % palette.length];
          return (
            <rect
              key={i}
              x={px - 7}
              y={py - 4}
              width={14}
              height={8}
              rx={2}
              fill={col}
              transform={`rotate(${rot} ${px} ${py})`}
            />
          );
        })}
      </g>
    </svg>
  );
};

const EnergySparksVfx: React.FC<{
  localFrame: number;
  durFrames: number;
  width: number;
  height: number;
  color: string;
  intensity: number;
}> = ({ localFrame, durFrames, width, height, color, intensity }) => {
  const fade =
    Math.min(1, localFrame / 6) *
    interpolate(localFrame, [durFrames - 8, durFrames], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <g opacity={Math.min(1, fade * intensity)}>
        {Array.from({ length: 12 }).map((_, i) => {
          const xNorm = 0.14 + ((i * 19) % 72) / 100;
          const ySpan = height * 0.55;
          const yRaw = ((height * 0.72 - (localFrame * (2.4 + (i % 3) * 0.8) + i * 52)) % ySpan + ySpan) % ySpan;
          const py = height * 0.16 + yRaw;
          const px = width * xNorm + Math.sin(localFrame * 0.18 + i) * 10;
          const s = 0.75 + 0.35 * Math.sin(localFrame * 0.3 + i);
          return (
            <g key={i} transform={`translate(${px}, ${py}) scale(${s})`}>
              <polygon
                points="2,-14 -7,2 0,2 -3,14 8,-2 1,-2"
                fill={i % 2 === 0 ? color : "#facc15"}
                opacity={0.82}
              />
            </g>
          );
        })}
      </g>
    </svg>
  );
};

const FilmGrainVignetteVfx: React.FC<{
  frame: number;
  width: number;
  height: number;
  intensity: number;
}> = ({ frame, width, height, intensity }) => {
  const uid = useId().replace(/:/g, "");
  const shiftX = ((frame * 17) % 24) - 12;
  const shiftY = ((frame * 29) % 24) - 12;

  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <pattern id={`grain-${uid}`} width="32" height="32" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="7" r="1" fill="#ffffff" />
          <circle cx="19" cy="14" r="1" fill="#0f172a" />
          <circle cx="27" cy="25" r="1" fill="#ffffff" />
          <circle cx="11" cy="28" r="1" fill="#0f172a" />
        </pattern>
      </defs>
      <rect
        x={0}
        y={0}
        width={width}
        height={height * 0.8}
        fill={`url(#grain-${uid})`}
        opacity={Math.min(0.08, 0.04 * intensity)}
        transform={`translate(${shiftX}, ${shiftY})`}
      />
    </svg>
  );
};

const ShockwaveRingVfx: React.FC<{
  localFrame: number;
  durFrames: number;
  fps: number;
  cx: number;
  cy: number;
  width: number;
  height: number;
  color: string;
  intensity: number;
}> = ({ localFrame, durFrames, fps, cx, cy, width, height, color, intensity }) => {
  const p = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.65 },
    durationInFrames: durFrames,
  });
  const fade = interpolate(localFrame, [0, durFrames * 0.25, durFrames], [0.95, 0.72, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const maxR = Math.min(width, height) * 0.42;

  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <g opacity={Math.min(1, fade * intensity)}>
        <circle
          cx={cx}
          cy={cy}
          r={Math.max(8, maxR * (0.15 + p * 0.95))}
          fill="none"
          stroke={color}
          strokeWidth={Math.max(2, 10 * (1 - p * 0.75))}
        />
        <circle
          cx={cx}
          cy={cy}
          r={Math.max(4, maxR * (0.08 + p * 0.65))}
          fill="none"
          stroke="#ffffff"
          strokeWidth={Math.max(1.5, 5 * (1 - p * 0.8))}
          opacity={0.7}
        />
        <g transform={`translate(${cx}, ${cy}) scale(${0.4 + p * 0.8})`} opacity={Math.max(0, 1 - p)}>
          <Star points={6} innerRadius={12} outerRadius={32} fill={color} />
        </g>
      </g>
    </svg>
  );
};

const GlitchFlashVfx: React.FC<{
  localFrame: number;
  durFrames: number;
  width: number;
  height: number;
  color: string;
  intensity: number;
}> = ({ localFrame, durFrames, width, height, color, intensity }) => {
  const progress = localFrame / Math.max(1, durFrames);
  const pulseOn = localFrame % 4 < 3 ? 1 : 0.35;
  const fade = Math.max(0, 1 - progress) * pulseOn * intensity;
  const bars = [0.18, 0.27, 0.41, 0.56, 0.68];

  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <g opacity={Math.min(0.85, 0.55 * fade)}>
        <rect x={0} y={0} width={width} height={height * 0.78} fill={color} opacity={0.14} />
        {bars.map((by, idx) => {
          const shift = Math.sin(localFrame * 3.1 + idx * 2.4) * 44;
          return (
            <g key={idx}>
              <rect x={shift} y={height * by} width={width} height={6 + (idx % 3) * 4} fill="#ef4444" opacity={0.48} />
              <rect x={-shift * 0.8} y={height * by + 5} width={width} height={4} fill="#22d3ee" opacity={0.42} />
            </g>
          );
        })}
      </g>
    </svg>
  );
};

const LaserSweepVfx: React.FC<{
  localFrame: number;
  durFrames: number;
  width: number;
  height: number;
  cy: number;
  color: string;
  intensity: number;
}> = ({ localFrame, durFrames, width, height, cy, color, intensity }) => {
  const progress = Math.min(1, localFrame / Math.max(1, durFrames));
  const xPos = interpolate(progress, [0, 1], [width * 0.08, width * 0.92]);
  const fade =
    Math.min(1, localFrame / 3) *
    interpolate(progress, [0.8, 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const spanH = Math.min(height * 0.48, 520);
  const topY = Math.max(40, cy - spanH * 0.5);

  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <g opacity={Math.min(1, fade * intensity)}>
        <line x1={xPos} y1={topY} x2={xPos} y2={topY + spanH} stroke={color} strokeWidth={14} opacity={0.28} strokeLinecap="round" />
        <line x1={xPos} y1={topY} x2={xPos} y2={topY + spanH} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
        <circle cx={xPos} cy={cy} r={14} fill={color} opacity={0.75} />
      </g>
    </svg>
  );
};

const SpotlightFocusVfx: React.FC<{
  localFrame: number;
  durFrames: number;
  cx: number;
  cy: number;
  width: number;
  height: number;
  color: string;
  intensity: number;
}> = ({ localFrame, durFrames, cx, cy, width, height, color, intensity }) => {
  const uid = useId().replace(/:/g, "");
  const fade =
    Math.min(1, localFrame / 6) *
    interpolate(localFrame, [durFrames - 6, durFrames], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const r = Math.min(width, height) * 0.28;

  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <radialGradient id={`spotvfx-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity={0.38 * intensity} />
          <stop offset="65%" stopColor={color} stopOpacity={0.14 * intensity} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <g opacity={fade}>
        <circle cx={cx} cy={cy} r={r} fill={`url(#spotvfx-${uid})`} />
        <circle cx={cx} cy={cy} r={r * 0.72} fill="none" stroke={color} strokeWidth={3} strokeDasharray="10 8" opacity={0.75} />
      </g>
    </svg>
  );
};

export const VfxLayer: React.FC<VfxLayerProps> = ({
  events,
  sceneDurationInFrames,
  width,
  height,
  isPortrait,
  layerFilter = "all",
  skin = "lidi",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const skinCfg = getSkinConfig(skin);
  const vfxSkin = skinCfg.vfx;
  const showAmbientSpotlight =
    Boolean(vfxSkin.ambientSpotlightBeam) && (layerFilter === "ambient" || layerFilter === "all");

  if ((!events || events.length === 0) && !showAmbientSpotlight) {
    return null;
  }

  // Harmonize mood colors on non-default skins when event omits color or uses generic white
  const pickColor = (evColor: string | undefined, fallback: string) => {
    if (!evColor) return fallback;
    if (skinCfg.id === "detektif" && (evColor === "#ffffff" || evColor === "#a5b4fc" || evColor === "#bae6fd")) {
      return fallback;
    }
    if (skinCfg.id === "glass" && (evColor === "#fef08a" || evColor === "#ffffff")) {
      return fallback;
    }
    if (skinCfg.id === "brutal" && evColor === "#ffffff") {
      return fallback;
    }
    return evColor;
  };

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "visible" }}>
      {showAmbientSpotlight && (
        <LightRaysVfx
          localFrame={frame}
          durFrames={sceneDurationInFrames}
          width={width}
          height={height}
          color={vfxSkin.lightRaysColor}
          intensity={0.75}
        />
      )}
      {(events ?? []).map((ev, idx) => {
        const isAmbient = AMBIENT_VFX.has(ev.type);
        if (layerFilter === "ambient" && !isAmbient) return null;
        if (layerFilter === "overlay" && isAmbient) return null;
        const { startFrame, durFrames } = resolveVfxTiming(ev, sceneDurationInFrames, fps);
        const localFrame = frame - startFrame;
        if (localFrame < 0 || localFrame > durFrames) {
          return null;
        }
        const cx = (ev.x ?? 0.5) * width;
        const cy = (ev.y ?? 0.48) * height;
        const intensity = ev.intensity ?? 1.0;

        switch (ev.type) {
          case "speed_lines":
            return (
              <SpeedLinesVfx
                key={`vfx-${idx}`}
                localFrame={localFrame}
                durFrames={durFrames}
                width={width}
                height={height}
                color={pickColor(ev.color, vfxSkin.speedLinesColor)}
                intensity={intensity}
              />
            );
          case "impact_burst":
            return (
              <ImpactBurstVfx
                key={`vfx-${idx}`}
                localFrame={localFrame}
                durFrames={durFrames}
                fps={fps}
                cx={cx}
                cy={cy}
                width={width}
                height={height}
                color={pickColor(ev.color, vfxSkin.impactBurstColor)}
                intensity={intensity}
              />
            );
          case "light_rays":
            return (
              <LightRaysVfx
                key={`vfx-${idx}`}
                localFrame={localFrame}
                durFrames={durFrames}
                width={width}
                height={height}
                color={pickColor(ev.color, vfxSkin.lightRaysColor)}
                intensity={intensity}
              />
            );
          case "bokeh_particles":
            return (
              <BokehParticlesVfx
                key={`vfx-${idx}`}
                localFrame={localFrame}
                durFrames={durFrames}
                width={width}
                height={height}
                color={pickColor(ev.color, vfxSkin.bokehColor)}
                intensity={intensity}
                isPortrait={isPortrait}
              />
            );
          case "confetti_burst":
            return (
              <ConfettiBurstVfx
                key={`vfx-${idx}`}
                localFrame={localFrame}
                durFrames={durFrames}
                fps={fps}
                cx={cx}
                cy={cy}
                width={width}
                height={height}
                intensity={intensity}
                palette={vfxSkin.confettiPalette}
              />
            );
          case "energy_sparks":
            return (
              <EnergySparksVfx
                key={`vfx-${idx}`}
                localFrame={localFrame}
                durFrames={durFrames}
                width={width}
                height={height}
                color={pickColor(ev.color, vfxSkin.energySparksColor)}
                intensity={intensity}
              />
            );
          case "film_grain_vignette":
            if (vfxSkin.grainOpacityMultiplier <= 0) return null;
            return (
              <FilmGrainVignetteVfx
                key={`vfx-${idx}`}
                frame={frame}
                width={width}
                height={height}
                intensity={intensity * vfxSkin.grainOpacityMultiplier}
              />
            );
          case "shockwave_ring":
            return (
              <ShockwaveRingVfx
                key={`vfx-${idx}`}
                localFrame={localFrame}
                durFrames={durFrames}
                fps={fps}
                cx={cx}
                cy={cy}
                width={width}
                height={height}
                color={pickColor(ev.color, vfxSkin.impactBurstColor)}
                intensity={intensity}
              />
            );
          case "glitch_flash":
            return (
              <GlitchFlashVfx
                key={`vfx-${idx}`}
                localFrame={localFrame}
                durFrames={durFrames}
                width={width}
                height={height}
                color={ev.color ?? "#ef4444"}
                intensity={intensity}
              />
            );
          case "laser_sweep":
            return (
              <LaserSweepVfx
                key={`vfx-${idx}`}
                localFrame={localFrame}
                durFrames={durFrames}
                width={width}
                height={height}
                cy={cy}
                color={pickColor(ev.color, "#22d3ee")}
                intensity={intensity}
              />
            );
          case "spotlight_focus":
            return (
              <SpotlightFocusVfx
                key={`vfx-${idx}`}
                localFrame={localFrame}
                durFrames={durFrames}
                cx={cx}
                cy={cy}
                width={width}
                height={height}
                color={pickColor(ev.color, vfxSkin.lightRaysColor)}
                intensity={intensity}
              />
            );
          default:
            return null;
        }
      })}
    </div>
  );
};
