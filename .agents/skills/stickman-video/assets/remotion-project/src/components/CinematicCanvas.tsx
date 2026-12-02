import React from "react";
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { BuiltVisualCue } from "../types/scene";
import { AiSeriesCanvas } from "./AiSeriesCanvas";
import { Case04Canvas } from "./Case04Canvas";

interface Case03MediaFrame {
  src: string;
  startSec: number;
  badge: string;
  title: string;
  subtitle: string;
  accent: string;
  mode?: "photo" | "portrait";
  spotlight?: boolean;
}

const Case03MediaDock: React.FC<{
  frames: Case03MediaFrame[];
  sceneSec: number;
  fps: number;
  left: number;
  top: number;
  width: number;
  height: number;
  spotlightActive: boolean;
}> = ({ frames, sceneSec, fps, left, top, width, height, spotlightActive }) => {
  const frame = useCurrentFrame();
  let activeIdx = 0;
  for (let i = 0; i < frames.length; i++) {
    if (sceneSec >= frames[i].startSec) activeIdx = i;
  }
  const active = frames[activeIdx] ?? frames[0];
  if (!active) return null;

  const entrySpring = spring({
    frame: Math.max(0, Math.round((sceneSec - active.startSec) * fps)),
    fps,
    config: { damping: 14, stiffness: 210, mass: 0.65 },
  });
  const ageSec = Math.max(0, sceneSec - active.startSec);
  const scaleKb = interpolate(ageSec, [0, 7], [1.02, 1.11], { extrapolateRight: "clamp" });
  const isPortraitMode = active.mode === "portrait";
  const spotScale = spotlightActive ? 1.03 : 0.97;
  const spotOpacity = spotlightActive ? 1.0 : 0.68;

  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width,
        height,
        borderRadius: 18,
        overflow: "hidden",
        border: `${spotlightActive ? 4 : 2.5}px solid ${active.accent}`,
        backgroundColor: "#060b19",
        opacity: spotOpacity,
        boxShadow: spotlightActive
          ? `0 0 38px ${active.accent}66, 0 18px 42px rgba(2,6,23,0.85)`
          : "0 12px 26px rgba(2,6,23,0.65)",
        transform: `scale(${((0.95 + 0.05 * entrySpring) * spotScale).toFixed(4)})`,
        pointerEvents: "none",
      }}
    >
      {isPortraitMode ? (
        <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", padding: "14px 18px", gap: 18 }}>
          <div
            style={{
              width: height - 32,
              height: height - 32,
              borderRadius: 16,
              overflow: "hidden",
              border: `3px solid ${active.accent}`,
              flexShrink: 0,
              boxShadow: `0 0 22px ${active.accent}55`,
            }}
          >
            <Img
              src={staticFile(active.src)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center 18%",
                transform: `scale(${scaleKb.toFixed(4)})`,
              }}
            />
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 6 }}>
            <div
              style={{
                display: "inline-block",
                alignSelf: "flex-start",
                padding: "4px 10px",
                borderRadius: 999,
                backgroundColor: `${active.accent}22`,
                border: `1.5px solid ${active.accent}`,
                color: active.accent,
                fontFamily: "ui-monospace, Menlo, monospace",
                fontSize: 12,
                fontWeight: 900,
                letterSpacing: "1px",
              }}
            >
              {active.badge}
            </div>
            <div style={{ color: "#ffffff", fontSize: 25, fontWeight: 900, fontFamily: "system-ui, sans-serif", lineHeight: 1.15 }}>
              {active.title}
            </div>
            <div style={{ color: "#cbd5e1", fontSize: 15, fontWeight: 700, fontFamily: "system-ui, sans-serif", lineHeight: 1.3 }}>
              {active.subtitle}
            </div>
          </div>
        </div>
      ) : (
        <>
          <Img
            src={staticFile(active.src)}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "brightness(0.84) contrast(1.12)",
              transform: `scale(${scaleKb.toFixed(4)}) translateX(${(Math.sin(frame * 0.03) * 4).toFixed(1)}px)`,
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(180deg, rgba(2,6,23,0.18) 0%, rgba(2,6,23,0.12) 40%, rgba(2,6,23,0.90) 100%)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 10,
              left: 12,
              padding: "4px 10px",
              borderRadius: 999,
              backgroundColor: "rgba(6, 11, 25, 0.86)",
              border: `1.5px solid ${active.accent}`,
              color: active.accent,
              fontFamily: "ui-monospace, Menlo, monospace",
              fontSize: 12,
              fontWeight: 900,
              letterSpacing: "1px",
            }}
          >
            {active.badge}
          </div>
          <div
            style={{
              position: "absolute",
              bottom: 10,
              left: 14,
              right: 14,
              color: "#f8fafc",
              fontFamily: "ui-monospace, Menlo, monospace",
              fontSize: 16,
              fontWeight: 800,
              textShadow: "0 2px 8px rgba(0,0,0,0.95)",
            }}
          >
            {active.title} · <span style={{ color: "#cbd5e1", fontWeight: 600 }}>{active.subtitle}</span>
          </div>
        </>
      )}
    </div>
  );
};

interface CinematicCanvasProps {
  sceneKey: string;
  width: number;
  height: number;
  sceneSec: number;
  moodStage?: string;
  visualCues?: BuiltVisualCue[];
}

/**
 * Full-canvas bespoke SVG scene layers synced tightly to every spoken phrase
 * in the narration (zero dead-air, zero repetitive box templates).
 */
export const CinematicCanvas: React.FC<CinematicCanvasProps> = ({
  sceneKey,
  width,
  height,
  sceneSec,
  moodStage,
  visualCues,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const floorY = height > width ? Math.round(height * 0.72) : Math.round(height * 0.76);
  const pulse = 0.94 + 0.06 * Math.sin(frame * 0.18);

  if (sceneKey.startsWith("ai_")) {
    return (
      <AiSeriesCanvas
        sceneKey={sceneKey}
        width={width}
        height={height}
        sceneSec={sceneSec}
        moodStage={moodStage}
        visualCues={visualCues}
      />
    );
  }

  if (sceneKey.startsWith("case004_") || sceneKey.startsWith("case04_")) {
    return (
      <Case04Canvas
        sceneKey={sceneKey}
        width={width}
        height={height}
        sceneSec={sceneSec}
        moodStage={moodStage}
        visualCues={visualCues}
      />
    );
  }

  if (sceneKey === "case002_01_wake") {
    const isEyeOpenBeat = sceneSec >= 0.89 && sceneSec < 2.50;
    const isQuietBeat = sceneSec >= 2.50 && sceneSec < 2.98;
    const isChillBeat = sceneSec >= 2.98 && sceneSec < 3.60;
    const isMythStage = sceneSec >= 3.60 && sceneSec < 5.75;
    const isBrainStage = sceneSec >= 5.75;
    const clockFlicker = 0.8 + 0.2 * Math.sin(frame * 0.22);

    const eyePop = spring({
      frame: Math.max(0, frame - Math.round(0.89 * fps)),
      fps,
      config: { damping: 11, stiffness: 260, mass: 0.55 },
    });
    const beamProgress = interpolate(sceneSec, [3.60, 4.05], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
    const slashProg = interpolate(sceneSec, [4.35, 4.65], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const brainPop = spring({
      frame: Math.max(0, frame - Math.round(5.75 * fps)),
      fps,
      config: { damping: 12, stiffness: 210, mass: 0.65 },
    });

    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <defs>
          <radialGradient id="redGlow01" cx="50%" cy="22%" r="48%">
            <stop offset="0%" stopColor="rgba(239, 68, 68, 0.28)" />
            <stop offset="100%" stopColor="rgba(239, 68, 68, 0)" />
          </radialGradient>
          <linearGradient id="torchBeam01" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(253, 224, 71, 0.50)" />
            <stop offset="100%" stopColor="rgba(253, 224, 71, 0.06)" />
          </linearGradient>
        </defs>

        {/* Ambient red glow radiating from oversized 03:00 wall clock */}
        <rect x={0} y={0} width={width} height={height} fill="url(#redGlow01)" />

        {/* Chill purple vignette during "Merinding." */}
        {isChillBeat && (
          <rect x={0} y={0} width={width} height={height} fill="rgba(124, 58, 237, 0.16)" />
        )}

        {/* Minimal noir stencil kicker */}
        <g transform="translate(64, 96)">
          <rect x={0} y={0} width={274} height={42} rx={8} fill="rgba(15, 23, 42, 0.85)" stroke="#facc15" strokeWidth={2.5} />
          <text x={137} y={28} textAnchor="middle" fontSize={20} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#facc15" letterSpacing="2">
            ARSIP KASUS #002
          </text>
        </g>

        {/* Giant 03:00 Digital Display embedded directly on dark wall */}
        <g transform={`translate(${width * 0.5}, ${height * 0.215})`} opacity={isBrainStage ? 0.32 : 1}>
          <rect x={-290} y={-105} width={580} height={210} rx={26} fill="rgba(2, 6, 23, 0.78)" stroke="rgba(239, 68, 68, 0.65)" strokeWidth={5} />
          <text
            x={0}
            y={46}
            textAnchor="middle"
            fontSize={148}
            fontWeight={900}
            fontFamily="ui-monospace, Menlo, monospace"
            fill="#ef4444"
            opacity={clockFlicker}
            letterSpacing="8"
          >
            03:00
          </text>
        </g>

        {/* Beat 2 (0.89s-2.50s): "matamu tiba-tiba terbuka" — Wide-Awake Macro Eye Callout */}
        {isEyeOpenBeat && (
          <g transform={`translate(${width * 0.40}, ${height * 0.365}) scale(${0.65 + 0.35 * eyePop})`}>
            <ellipse cx={0} cy={0} rx={110} ry={58 * Math.min(1, eyePop)} fill="#ffffff" stroke="#ef4444" strokeWidth={7} />
            <circle cx={0} cy={0} r={32} fill="#0f172a" />
            <circle cx={10} cy={-10} r={10} fill="#ffffff" />
            <text x={0} y={96} textAnchor="middle" fontSize={26} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#fef08a">
              MELEK SEKETIKA!
            </text>
          </g>
        )}

        {/* Beat 3a (2.50s-2.98s): "Hening." — Muted Silence Flatline Waveform */}
        {isQuietBeat && (
          <g transform={`translate(${width * 0.56}, ${height * 0.345})`}>
            <line x1={-220} y1={0} x2={220} y2={0} stroke="rgba(148, 163, 184, 0.7)" strokeWidth={5} strokeDasharray="10 10" />
            <circle cx={0} cy={0} r={18 * pulse} fill="#0f172a" stroke="#94a3b8" strokeWidth={4} />
            <text x={0} y={54} textAnchor="middle" fontSize={32} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#cbd5e1" letterSpacing="6">
              ...HENING...
            </text>
          </g>
        )}

        {/* Beat 3b (2.98s-3.60s): "Merinding." — Chilling Shiver Waves */}
        {isChillBeat && (
          <g transform={`translate(${width * 0.56}, ${height * 0.355})`}>
            {[-1, 1].map((dir) => (
              <path
                key={dir}
                d={`M ${dir * 130} -36 Q ${dir * 165} -18 ${dir * 135} 0 Q ${dir * 165} 18 ${dir * 135} 36`}
                fill="none"
                stroke="#c084fc"
                strokeWidth={7}
                strokeLinecap="round"
                opacity={0.85}
              />
            ))}
            <text x={0} y={10} textAnchor="middle" fontSize={36} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#e9d5ff" letterSpacing="4">
              MERINDING...
            </text>
          </g>
        )}

        {/* Beat 4 (3.60s-5.75s): Detective Flashlight Sweep + Crossed Ghost Myth */}
        {isMythStage && (
          <g opacity={beamProgress}>
            <polygon
              points={`${width * 0.36},${floorY - 210} ${width * 0.88},${height * 0.36} ${width * 0.96},${height * 0.63}`}
              fill="url(#torchBeam01)"
            />
            <g transform={`translate(${width * 0.72}, ${height * 0.46})`}>
              <path
                d="M -68 78 L -68 -18 C -68 -74 68 -74 68 -18 L 68 78 L 42 54 L 16 78 L -14 54 L -40 78 Z"
                fill="rgba(226, 232, 240, 0.22)"
                stroke="#94a3b8"
                strokeWidth={5}
                strokeLinejoin="round"
              />
              <circle cx={-22} cy={-16} r={9} fill="#e2e8f0" />
              <circle cx={22} cy={-16} r={9} fill="#e2e8f0" />
              <circle cx={0} cy={4} r={92} fill="none" stroke="#ef4444" strokeWidth={13} strokeDasharray={580} strokeDashoffset={580 * (1 - slashProg)} />
              <line x1={-66} y1={70} x2={-66 + 132 * slashProg} y2={70 - 132 * slashProg} stroke="#ef4444" strokeWidth={14} strokeLinecap="round" />
              <rect x={-96} y={102} width={192} height={44} rx={10} fill="#dc2626" opacity={slashProg} />
              <text x={0} y={132} textAnchor="middle" fontSize={26} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#ffffff" opacity={slashProg}>
                MITOS MISTIS
              </text>
            </g>
          </g>
        )}

        {/* Beat 5 (5.75s+): Flashlight reveals Luminous Culprit Brain */}
        {isBrainStage && (
          <g transform={`translate(${width * 0.64}, ${height * 0.38}) scale(${0.6 + 0.4 * brainPop})`}>
            <polygon
              points={`${-width * 0.22},${floorY - height * 0.38 - 180} -150,-80 180,95`}
              fill="url(#torchBeam01)"
            />
            <circle cx={0} cy={0} r={145 * pulse} fill="rgba(250, 204, 21, 0.22)" />
            <path d="M -12 -90 C -92 -104 -144 -48 -134 10 C -144 58 -102 96 -42 90 C -18 100 -6 92 -6 70 L -6 -86 Z" fill="#f472b6" stroke="#facc15" strokeWidth={7} />
            <path d="M 12 -90 C 92 -104 144 -48 134 10 C 144 58 102 96 42 90 C 18 100 6 92 6 70 L 6 -86 Z" fill="#e879f9" stroke="#facc15" strokeWidth={7} />
            <rect x={-130} y={114} width={260} height={52} rx={12} fill="#0f172a" stroke="#facc15" strokeWidth={4} />
            <text x={0} y={149} textAnchor="middle" fontSize={28} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#facc15">
              ULAH OTAKMU!
            </text>
          </g>
        )}
      </svg>
    );
  }

  if (sceneKey === "case002_02_wave") {
    const isCycleLoop = sceneSec >= 2.15 && sceneSec < 3.95;
    const deepLit = sceneSec >= 3.95;
    const lightLit = sceneSec >= 6.40;
    const drawProg = interpolate(sceneSec, [0.2, 7.2], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const loopRot = (frame * 4) % 360;

    const pts = `M 90,${height * 0.56} C 220,${height * 0.56} 290,${height * 0.76} ${width * 0.44},${height * 0.76} C ${width * 0.62},${height * 0.76} ${width * 0.66},${height * 0.52} ${width * 0.88},${height * 0.52}`;

    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <defs>
          <linearGradient id="deepAbyss02" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(30, 58, 138, 0.15)" />
            <stop offset="100%" stopColor="rgba(15, 23, 42, 0.72)" />
          </linearGradient>
        </defs>

        {/* Full-width Sleep Architecture Waterline Layers */}
        <rect x={0} y={height * 0.62} width={width} height={height * 0.38} fill="url(#deepAbyss02)" />
        <line x1={50} y1={height * 0.53} x2={width - 50} y2={height * 0.53} stroke="rgba(250, 204, 21, 0.45)" strokeWidth={3} strokeDasharray="12 10" />
        <line x1={50} y1={height * 0.76} x2={width - 50} y2={height * 0.76} stroke="rgba(56, 189, 248, 0.35)" strokeWidth={3} strokeDasharray="12 10" />

        {/* Clean Top Typographic Banner */}
        <text x={width * 0.5} y={146} textAnchor="middle" fontSize={30} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#38bdf8" letterSpacing="4">
          ARSITEKTUR TIDUR · SIKLUS 90 MENIT
        </text>
        <text x={width * 0.5} y={208} textAnchor="middle" fontSize={54} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#ffffff">
          {lightLit ? "Masuk Zona Tidur Ringan" : deepLit ? "Fase Tidur Dalam (Lelap)" : "Gelombang Tidur Manusia"}
        </text>

        {/* Time Milestones Across Upper Canvas */}
        {[
          { x: 0.16, t: "23:00", sub: "Mulai Tidur" },
          { x: 0.44, t: "01:00", sub: "Deep Sleep" },
          { x: 0.78, t: "03:00", sub: "Tidur Ringan" },
        ].map((m, idx) => {
          const active = (idx === 0) || (idx === 1 && deepLit) || (idx === 2 && lightLit);
          return (
            <g key={m.t} transform={`translate(${width * m.x}, 310)`} opacity={active ? 1 : 0.35}>
              <circle cx={0} cy={0} r={42} fill={idx === 2 && lightLit ? "#dc2626" : "#0f172a"} stroke={idx === 2 ? "#facc15" : "#38bdf8"} strokeWidth={4} />
              <text x={0} y={8} textAnchor="middle" fontSize={23} fontWeight={900} fontFamily="monospace" fill="#ffffff">{m.t}</text>
              <text x={0} y={76} textAnchor="middle" fontSize={24} fontWeight={800} fontFamily="system-ui, sans-serif" fill={idx === 2 ? "#fde047" : "#bae6fd"}>{m.sub}</text>
            </g>
          );
        })}

        {/* Beat 2 (2.15s-3.95s): "siklus sembilan puluh menit." — Rotating 90m Stopwatch Loop */}
        {isCycleLoop && (
          <g transform={`translate(${width * 0.74}, ${height * 0.37})`}>
            <circle cx={0} cy={0} r={66} fill="rgba(15, 23, 42, 0.85)" stroke="#38bdf8" strokeWidth={5} strokeDasharray="16 10" transform={`rotate(${loopRot})`} />
            <text x={0} y={6} textAnchor="middle" fontSize={36} fontWeight={900} fontFamily="monospace" fill="#facc15">90m</text>
            <text x={0} y={96} textAnchor="middle" fontSize={22} fontWeight={800} fill="#bae6fd">1 SIKLUS ULANG</text>
          </g>
        )}

        {/* Beat 3 (3.95s-6.40s): "Awal malam tidur sangat lelap" — Deep Sleep Restorative Badge */}
        {deepLit && !lightLit && (
          <g transform={`translate(${width * 0.56}, ${height * 0.795})`}>
            <rect x={-180} y={-24} width={360} height={46} rx={12} fill="rgba(30, 64, 175, 0.88)" stroke="#60a5fa" strokeWidth={3} />
            <text x={0} y={6} textAnchor="middle" fontSize={23} fontWeight={900} fill="#ffffff">
              TIDUR LELAP · SULIT BANGUN
            </text>
          </g>
        )}

        {/* Giant Glowing Hypnogram Wave Path */}
        <path d={pts} fill="none" stroke="rgba(56, 189, 248, 0.25)" strokeWidth={24} strokeLinecap="round" />
        <path d={pts} fill="none" stroke="#38bdf8" strokeWidth={12} strokeLinecap="round" strokeDasharray={1400} strokeDashoffset={1400 * (1 - drawProg)} />

        {/* Surface vs Deep Zone Badges */}
        <text x={width - 52} y={height * 0.515} textAnchor="end" fontSize={21} fontWeight={900} fontFamily="monospace" fill="#facc15">
          ▲ AMBANG SADAR (MUDAH TERBANGUN)
        </text>
        <text x={width * 0.44} y={height * 0.742} textAnchor="middle" fontSize={23} fontWeight={900} fontFamily="monospace" fill="#60a5fa">
          ▼ PALUNG DEEP SLEEP
        </text>
      </svg>
    );
  }

  if (sceneKey === "case002_03_hormone") {
    const isDriveBeat = sceneSec < 2.38;
    const isHormones = sceneSec >= 2.38;
    const isMorningEnergyBeat = sceneSec >= 5.20 && sceneSec < 7.50;
    const isSoundTrigger = sceneSec >= 7.50 && sceneSec < 8.85;
    const isStressTrigger = sceneSec >= 8.15 && sceneSec < 8.85;
    const isAwake = moodStage === "hormone_awake" || sceneSec >= 8.85;

    const drivePct = interpolate(sceneSec, [0.2, 2.2], [0.72, 0.14], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const melPct = interpolate(sceneSec, [2.38, 7.6], [0.78, 0.22], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const kortPct = interpolate(sceneSec, [4.2, 8.85], [0.20, 0.88], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const leverAngle = isAwake ? -38 : 38;

    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {isAwake && <rect x={0} y={0} width={width} height={height} fill="rgba(250, 204, 21, 0.16)" />}

        <text x={width * 0.5} y={118} textAnchor="middle" fontSize={30} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#facc15" letterSpacing="3">
          {isAwake ? "⚡ SAKLAR OTAK MENYALA!" : isDriveBeat ? "DORONGAN KANTUK MENIPIS" : "PANEL KIMIA JAM 03:00"}
        </text>

        {/* Left Giant Glass Tube: MELATONIN */}
        <g transform="translate(88, 220)" opacity={isHormones ? 1 : 0.40}>
          <rect x={0} y={0} width={170} height={470} rx={28} fill="rgba(15, 23, 42, 0.85)" stroke="#6366f1" strokeWidth={6} />
          <rect x={16} y={454 - 420 * melPct} width={138} height={420 * melPct} rx={16} fill="#6366f1" />
          <text x={85} y={518} textAnchor="middle" fontSize={26} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#a5b4fc">MELATONIN ↓</text>
        </g>

        {/* Right Giant Glass Tube: KORTISOL */}
        <g transform={`translate(${width - 258}, 220)`} opacity={isHormones ? 1 : 0.40}>
          <rect x={0} y={0} width={170} height={470} rx={28} fill="rgba(15, 23, 42, 0.85)" stroke="#f59e0b" strokeWidth={6} />
          <rect x={16} y={454 - 420 * kortPct} width={138} height={420 * kortPct} rx={16} fill={isAwake ? "#ef4444" : "#f59e0b"} />
          <text x={85} y={518} textAnchor="middle" fontSize={26} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#fde047">KORTISOL ↑</text>
        </g>

        {/* Beat 1 (0.0s-2.38s): Depleting Sleep Drive Battery over center-top */}
        {isDriveBeat && (
          <g transform={`translate(${width * 0.5}, 196)`}>
            <rect x={-110} y={-32} width={210} height={64} rx={14} fill="#0f172a" stroke="#f59e0b" strokeWidth={4} />
            <rect x={100} y={-14} width={12} height={28} rx={4} fill="#f59e0b" />
            <rect x={-98} y={-20} width={186 * drivePct} height={40} rx={8} fill={drivePct < 0.3 ? "#ef4444" : "#f59e0b"} />
            <text x={-5} y={8} textAnchor="middle" fontSize={22} fontWeight={900} fill="#ffffff">
              KANTUK: {Math.round(drivePct * 100)}%
            </text>
          </g>
        )}

        {/* Beat 3 (5.20s-7.50s): Morning Energy Icon beside Kortisol */}
        {isMorningEnergyBeat && (
          <g transform={`translate(${width - 173}, 182)`}>
            <circle cx={0} cy={0} r={30 * pulse} fill="#fde047" stroke="#f97316" strokeWidth={4} />
            <text x={0} y={-40} textAnchor="middle" fontSize={20} fontWeight={900} fill="#fef08a">ENERGI PAGI</text>
          </g>
        )}

        {/* Beat 4 (7.50s-8.85s): Sound Waves & Stress Lightning hitting Breaker */}
        {isSoundTrigger && (
          <g transform="translate(336, 540)">
            <path d="M -20 -26 Q 8 0 -20 26" fill="none" stroke="#38bdf8" strokeWidth={6} strokeLinecap="round" />
            <path d="M 4 -38 Q 38 0 4 38" fill="none" stroke="#7dd3fc" strokeWidth={6} strokeLinecap="round" />
            <text x={0} y={66} textAnchor="middle" fontSize={23} fontWeight={900} fill="#7dd3fc">🔊 SUARA</text>
          </g>
        )}
        {isStressTrigger && (
          <g transform="translate(744, 540)">
            <polygon points="10,-34 -14,4 4,4 -10,38 20,-4 0,-4" fill="#ef4444" stroke="#facc15" strokeWidth={3} />
            <text x={0} y={66} textAnchor="middle" fontSize={23} fontWeight={900} fill="#fca5a5">⚡ STRES</text>
          </g>
        )}

        {/* Conduit Wires */}
        <path d={`M 258 420 L ${width * 0.5 - 120} 420`} stroke="#6366f1" strokeWidth={8} strokeDasharray="12 10" />
        <path d={`M ${width - 258} 420 L ${width * 0.5 + 120} 420`} stroke={isAwake ? "#ef4444" : "#facc15"} strokeWidth={8} />

        {/* Giant Central Mechanical Breaker Lever */}
        <g transform={`translate(${width * 0.5}, 420)`}>
          <rect x={-125} y={-155} width={250} height={310} rx={26} fill="#0f172a" stroke={isAwake ? "#ef4444" : "#facc15"} strokeWidth={8} />
          <rect x={-95} y={-120} width={190} height={68} rx={12} fill={isAwake ? "#dc2626" : "#1e293b"} />
          <text x={0} y={-76} textAnchor="middle" fontSize={36} fontWeight={900} fontFamily="monospace" fill="#ffffff">
            {isAwake ? "AWAKE ON" : "STANDBY"}
          </text>
          <circle cx={0} cy={46} r={22} fill="#94a3b8" stroke="#0f172a" strokeWidth={5} />
          <g transform={`translate(0, 46) rotate(${leverAngle})`}>
            <rect x={-14} y={-110} width={28} height={110} rx={10} fill="#eab308" stroke="#0f172a" strokeWidth={5} />
            <rect x={-44} y={-128} width={88} height={34} rx={12} fill="#ef4444" stroke="#0f172a" strokeWidth={5} />
          </g>
        </g>
      </svg>
    );
  }

  if (sceneKey === "case002_04_shadow") {
    const isSmallBeat = sceneSec < 1.50;
    const isRisetBeat = sceneSec >= 3.40;
    const isPadam = sceneSec >= 8.38;
    const flickerOpacity = isPadam ? 0.34 : sceneSec > 7.50 ? (Math.sin(frame * 1.6) > 0 ? 0.85 : 0.28) : 0.95;
    const shadowGrow = interpolate(sceneSec, [1.20, 3.20], [0.35, 1.05], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });

    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {/* Giant Looming Shadow Monster Expanding Across Right Wall */}
        <g transform={`translate(${width * 0.72}, ${floorY}) scale(${shadowGrow})`}>
          <path
            d="M -290 0 C -310 -320 -240 -620 -95 -760 C -45 -860 35 -900 115 -840 C 210 -910 275 -820 265 -690 C 340 -520 330 -240 280 0 Z"
            fill="rgba(2, 6, 23, 0.88)"
            stroke="rgba(124, 58, 237, 0.45)"
            strokeWidth={6}
          />
          <ellipse cx={-10} cy={-640} rx={26} ry={14} transform="rotate(14 -10 -640)" fill="#ef4444" opacity={pulse} />
          <ellipse cx={115} cy={-640} rx={26} ry={14} transform="rotate(-14 115 -640)" fill="#ef4444" opacity={pulse} />
          <text x={45} y={-500} textAnchor="middle" fontSize={40} fontWeight={900} fontFamily="system-ui, sans-serif" fill="rgba(248, 113, 113, 0.78)">
            BENCANA?!
          </text>
        </g>

        {/* Beat 1 (0.0s-1.5s): Spotlight ring highlighting "Masalah Kecil" */}
        {isSmallBeat && (
          <circle cx={width * 0.72} cy={floorY - 36} r={120 * pulse} fill="none" stroke="#facc15" strokeWidth={5} strokeDasharray="10 8" />
        )}

        {/* Tiny Innocent Note on Floor Casting the Giant Shadow */}
        <g transform={`translate(${width * 0.72}, ${floorY - 36})`}>
          <rect x={-96} y={-28} width={192} height={56} rx={10} fill="#fef08a" stroke="#0f172a" strokeWidth={4} />
          <text x={0} y={8} textAnchor="middle" fontSize={24} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#0f172a">
            Masalah Kecil
          </text>
        </g>

        {/* Beat 4: Overhead Neon Sign + Brain Front-Lobe Dimming Diagram */}
        <g transform={`translate(${width * 0.32}, 250)`} opacity={flickerOpacity}>
          <rect x={-190} y={-56} width={380} height={112} rx={18} fill="#090d16" stroke={isPadam ? "#475569" : "#38bdf8"} strokeWidth={6} />
          <text x={0} y={-4} textAnchor="middle" fontSize={36} fontWeight={900} fontFamily="monospace" fill={isPadam ? "#64748b" : "#7dd3fc"}>
            OTAK LOGIS
          </text>
          <text x={0} y={36} textAnchor="middle" fontSize={24} fontWeight={900} fontFamily="monospace" fill={isPadam ? "#ef4444" : "#38bdf8"}>
            {isPadam ? "SETENGAH PADAM" : "AKTIF"}
          </text>
        </g>

        {/* Beat 3 (3.40s+): Researcher Dossier Tag (Prof. Greg Murray) + Split Brain State */}
        <g transform={`translate(${width * 0.5}, 115)`} opacity={isRisetBeat ? 1 : 0.45}>
          <text x={0} y={0} textAnchor="middle" fontSize={26} fontWeight={800} fontFamily="ui-monospace, monospace" fill="#facc15" letterSpacing="2">
            RISET TIDUR · PROF. GREG MURRAY
          </text>
        </g>
        {isRisetBeat && (
          <g transform={`translate(${width * 0.32}, 410)`}>
            <path d="M -6 -44 C -46 -50 -70 -20 -66 8 C -70 30 -50 48 -20 44 C -8 50 -2 46 -2 34 L -2 -42 Z" fill={isPadam ? "#1e293b" : "#0284c7"} stroke="#64748b" strokeWidth={4} />
            <path d="M 6 -44 C 46 -50 70 -20 66 8 C 70 30 50 48 20 44 C 8 50 2 46 2 34 L 2 -42 Z" fill="#f43f5e" stroke="#9f1239" strokeWidth={4} />
            <text x={-35} y={10} textAnchor="middle" fontSize={14} fontWeight={900} fill={isPadam ? "#64748b" : "#ffffff"}>LOGIKA</text>
            <text x={35} y={10} textAnchor="middle" fontSize={14} fontWeight={900} fill="#fef08a">EMOSI</text>
          </g>
        )}
      </svg>
    );
  }

  if (sceneKey === "case002_05_phone") {
    const isWarningBeat = sceneSec < 2.15;
    const isGlare = moodStage === "phone_glare" || sceneSec >= 2.95;
    const isSignalBeat = sceneSec >= 3.65 && sceneSec < 5.88;
    const isSunAlert = sceneSec >= 5.88;
    const phoneOp = interpolate(sceneSec, [2.15, 2.85], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const glareOp = interpolate(sceneSec, [2.95, 3.35], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <defs>
          <linearGradient id="cyanBeam05" x1="1" y1="0.2" x2="0" y2="0.8">
            <stop offset="0%" stopColor="rgba(125, 211, 252, 0.72)" />
            <stop offset="100%" stopColor="rgba(56, 189, 248, 0.08)" />
          </linearGradient>
        </defs>

        {/* Beat 1 (0.0s-2.15s): "Kesalahan fatalnya?" — Flashing Fatal Warning Stencil */}
        {isWarningBeat && (
          <g transform={`translate(${width * 0.40}, ${height * 0.42}) scale(${pulse})`}>
            <rect x={-195} y={-36} width={390} height={72} rx={14} fill="rgba(220, 38, 38, 0.90)" stroke="#facc15" strokeWidth={4} />
            <text x={0} y={10} textAnchor="middle" fontSize={30} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#ffffff" letterSpacing="2">
              ⚠ KESALAHAN FATAL!
            </text>
          </g>
        )}

        {/* Blinding Blue Light Cone Sweeping from Phone onto Si Lidi */}
        {isGlare && (
          <polygon
            points={`${width * 0.62},270 ${width * 0.62},740 ${width * 0.14},${floorY} ${width * 0.14},420`}
            fill="url(#cyanBeam05)"
            opacity={glareOp}
          />
        )}

        {/* Beat 4 (3.65s-5.88s): "Cahaya terang itu langsung memerintahkan" — Signal Rays Phone -> Eye -> Brain */}
        {isSignalBeat && (
          <g transform={`translate(${width * 0.34}, 420)`}>
            <line x1={180} y1={-40} x2={40} y2={20} stroke="#38bdf8" strokeWidth={8} strokeDasharray="14 10" />
            <polygon points="44,8 22,28 52,32" fill="#facc15" />
            <text x={60} y={-54} textAnchor="middle" fontSize={26} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#7dd3fc">
              SINYAL KE RETINA → OTAK!
            </text>
          </g>
        )}

        {/* Beat 5 (5.88s+): False Circadian Sunrise — "otak untuk bangun total!" */}
        {isSunAlert && (
          <g transform={`translate(${width * 0.30}, 390)`} opacity={pulse}>
            <circle cx={0} cy={0} r={140} fill="rgba(250, 204, 21, 0.25)" />
            <circle cx={0} cy={0} r={88} fill="#fde047" stroke="#f97316" strokeWidth={6} />
            <text x={0} y={134} textAnchor="middle" fontSize={30} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#fef08a">
              SINYAL BANGUN TOTAL!
            </text>
          </g>
        )}

        {/* Giant Oversized Lockscreen Smartphone on Upper Right (slides/fades in as character reaches for phone) */}
        {sceneSec >= 2.15 && (
          <g transform={`translate(${width * 0.75}, 480) rotate(-6)`} opacity={phoneOp}>
            <rect x={-165} y={-285} width={330} height={570} rx={42} fill="#0f172a" stroke="#38bdf8" strokeWidth={10} />
            <rect x={-142} y={-252} width={284} height={504} rx={26} fill={isGlare ? "#e0f2fe" : "#1e293b"} />
            <text x={0} y={-110} textAnchor="middle" fontSize={82} fontWeight={900} fontFamily="ui-monospace, monospace" fill={isGlare ? "#0369a1" : "#94a3b8"}>
              03:04
            </text>
            {isGlare && (
              <g>
                <rect x={-116} y={-36} width={232} height={74} rx={14} fill="#0284c7" />
                <text x={0} y={-2} textAnchor="middle" fontSize={21} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#ffffff">⚠ CAHAYA BIRU</text>
                <text x={0} y={24} textAnchor="middle" fontSize={18} fontWeight={700} fontFamily="system-ui, sans-serif" fill="#bae6fd">Melatonin terhenti!</text>
              </g>
            )}
          </g>
        )}
      </svg>
    );
  }

  if (sceneKey === "case002_06_nook") {
    const isCalmShield = sceneSec < 1.15;
    const isEyesClosed = sceneSec >= 1.15 && sceneSec < 2.95;
    const isTwentyMin = sceneSec >= 2.95 && sceneSec < 5.05;
    const isBookRead = sceneSec >= 5.05 && sceneSec < 7.20;
    const isClosed = sceneSec >= 7.20;
    const timerSweep = interpolate(sceneSec, [2.95, 5.00], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const stampPop = spring({
      frame: Math.max(0, frame - Math.round(7.20 * fps)),
      fps,
      config: { damping: 10, stiffness: 250, mass: 0.6 },
    });

    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {!isClosed && (
          <g transform={`translate(${width * 0.5}, 250)`}>
            {/* Beat 1 (0-1.15s): "Jadi jangan panik." */}
            {isCalmShield && (
              <g>
                <circle cx={0} cy={0} r={104 * pulse} fill="rgba(22, 163, 74, 0.25)" stroke="#4ade80" strokeWidth={6} />
                <polyline points="-34,4 -8,28 40,-26" fill="none" stroke="#ffffff" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
                <text x={0} y={162} textAnchor="middle" fontSize={40} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#dcfce7">
                  TENANG · JANGAN PANIK
                </text>
              </g>
            )}

            {/* Beat 2 (1.15s-2.95s): "Tetap pejamkan mata," */}
            {isEyesClosed && (
              <g>
                <circle cx={0} cy={0} r={100} fill="rgba(22, 163, 74, 0.22)" stroke="#4ade80" strokeWidth={5} />
                <path d="M -52 -6 Q -30 18 -8 -6" stroke="#ffffff" strokeWidth={8} strokeLinecap="round" fill="none" />
                <path d="M 8 -6 Q 30 18 52 -6" stroke="#ffffff" strokeWidth={8} strokeLinecap="round" fill="none" />
                <text x={0} y={162} textAnchor="middle" fontSize={38} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#dcfce7">
                  Tetap Pejamkan Mata
                </text>
              </g>
            )}

            {/* Beat 3 (2.95s-5.05s): "atau kalau lewat dua puluh menit belum tidur," */}
            {isTwentyMin && (
              <g>
                <circle cx={0} cy={0} r={116} fill="rgba(15, 23, 42, 0.65)" stroke="rgba(250, 204, 21, 0.28)" strokeWidth={10} />
                <circle cx={0} cy={0} r={116} fill="none" stroke="#facc15" strokeWidth={10} strokeDasharray={729} strokeDashoffset={729 * (1 - timerSweep)} strokeLinecap="round" transform="rotate(-90)" />
                <text x={0} y={16} textAnchor="middle" fontSize={64} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#fef08a">
                  20m
                </text>
                <text x={0} y={172} textAnchor="middle" fontSize={36} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#ffffff">
                  Lewat 20 Menit? Bangun Pelan
                </text>
              </g>
            )}

            {/* Beat 4 (5.05s-7.20s): "pindah sebentar dan baca buku redup." */}
            {isBookRead && (
              <g>
                <circle cx={0} cy={-26} r={130 * pulse} fill="rgba(253, 224, 71, 0.22)" />
                <polygon points="-104,-20 0,6 0,94 -104,68" fill="#fef3c7" stroke="#d97706" strokeWidth={6} strokeLinejoin="round" />
                <polygon points="0,6 104,-20 104,68 0,94" fill="#fffbeb" stroke="#d97706" strokeWidth={6} strokeLinejoin="round" />
                <line x1={-76} y1={14} x2={-22} y2={28} stroke="#b45309" strokeWidth={5} strokeLinecap="round" />
                <line x1={22} y1={28} x2={76} y2={14} stroke="#b45309" strokeWidth={5} strokeLinecap="round" />
                <text x={0} y={166} textAnchor="middle" fontSize={36} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#fef08a">
                  Baca Buku Lampu Redup
                </text>
              </g>
            )}
          </g>
        )}

        {/* Beat 5 (7.20s+): "Kasus ditutup!" */}
        {isClosed && (
          <g transform={`translate(${width * 0.5}, 340) rotate(-7) scale(${0.65 + 0.35 * stampPop})`}>
            <rect x={-380} y={-110} width={760} height={220} rx={24} fill="rgba(15, 23, 42, 0.88)" stroke="#ef4444" strokeWidth={14} />
            <text x={0} y={-8} textAnchor="middle" fontSize={68} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#ef4444" letterSpacing="4">
              KASUS DITUTUP!
            </text>
            <text x={0} y={56} textAnchor="middle" fontSize={28} fontWeight={800} fontFamily="ui-monospace, monospace" fill="#facc15" letterSpacing="3">
              ARSIP KASUS #002 · @SILIDITAHU
            </text>
          </g>
        )}
      </svg>
    );
  }

  // ===================== ARSIP KASUS #003: EARWORM =====================
  const getCueStart = (visualName: string, fallbackSec: number): number => {
    const found = (visualCues ?? []).find((c) => c.visual === visualName);
    return found ? found.startSec : fallbackSec;
  };
  const isPortrait = height > width;
  const c3DockX = isPortrait ? width * 0.5 - 335 : width * 0.62 - 300;
  const c3DockY = isPortrait ? 148 : 88;
  const c3DockW = isPortrait ? 670 : 600;
  const c3DockH = isPortrait ? 204 : 176;
  const c3VecCx = isPortrait ? width * 0.5 : width * 0.62;
  const c3VecCy = isPortrait ? height * 0.292 : height * 0.445;

  if (sceneKey === "case003_01_stuck") {
    const stuckAt = getCueStart("vinyl_stuck", 2.6);
    const popAt = getCueStart("population_survey", 5.4);
    const isClipBeat = sceneSec < stuckAt;
    const isVinylLoopBeat = sceneSec >= stuckAt && sceneSec < popAt;
    const isPopulationBeat = sceneSec >= popAt;
    const spotlightOnMedia = sceneSec >= stuckAt && sceneSec < stuckAt + 1.8;
    const vinylSpin = (frame * 7) % 360;
    const clipSecStr = sceneSec < 0.85 ? "00:01" : sceneSec < 1.65 ? "00:02" : "00:03";
    const popPop = spring({
      frame: Math.max(0, Math.round((sceneSec - popAt) * fps)),
      fps,
      config: { damping: 12, stiffness: 220, mass: 0.6 },
    });
    const mediaFrames: Case03MediaFrame[] = [
      {
        src: "images/case03/vinyl_turntable.jpg",
        startSec: 0,
        badge: isVinylLoopBeat ? "SPOTLIGHT · PIRINGAN HITAM LOOP" : "ARSIP AUDIO · KLIP LAGU 3 DETIK",
        title: isPopulationBeat ? ">90% POPULASI PERNAH MENGALAMI" : isVinylLoopBeat ? "NADA MENEMPEL SEHARIAN!" : "CUMA DENGAR TIGA DETIK...",
        subtitle: "Fenomena Earworm dalam psikologi musik",
        accent: isVinylLoopBeat ? "#ef4444" : "#facc15",
      },
    ];

    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Case03MediaDock
          frames={mediaFrames}
          sceneSec={sceneSec}
          fps={fps}
          left={c3DockX}
          top={c3DockY}
          width={c3DockW}
          height={c3DockH}
          spotlightActive={spotlightOnMedia}
        />
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <g transform={`translate(${width * 0.5 - 155}, 92)`}>
            <rect x={0} y={0} width={310} height={40} rx={10} fill="rgba(6, 11, 25, 0.90)" stroke="#facc15" strokeWidth={2.5} />
            <text x={155} y={26} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#facc15" letterSpacing="1.8">
              ARSIP KASUS #003 · EARWORM
            </text>
          </g>

          {/* Radial Spotlight Cone highlighting the active explanation zone */}
          <polygon
            points={`${width * 0.5},0 ${c3VecCx - 350},${spotlightOnMedia ? 360 : 695} ${c3VecCx + 350},${spotlightOnMedia ? 360 : 695}`}
            fill="rgba(250, 204, 21, 0.08)"
          />

          {/* Beat 1: Retro Walkman Player */}
          {isClipBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(0.95)`}>
              <rect x={-210} y={-92} width={420} height={184} rx={24} fill="#1e293b" stroke="#38bdf8" strokeWidth={5} />
              <rect x={-188} y={-74} width={376} height={46} rx={10} fill="#020617" />
              <circle cx={-158} cy={-51} r={8} fill="#ef4444" opacity={pulse} />
              <text x={-136} y={-43} fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#7dd3fc">
                PLAY · KLIP
              </text>
              <text x={165} y={-41} textAnchor="end" fontSize={28} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#facc15">
                {clipSecStr}
              </text>
              {[-130, 130].map((rx, ri) => (
                <g key={`wr-${ri}`} transform={`translate(${rx}, 34) rotate(${vinylSpin})`}>
                  <circle cx={0} cy={0} r={25} fill="#0f172a" stroke="#94a3b8" strokeWidth={3} />
                  <line x1={-16} y1={0} x2={16} y2={0} stroke="#facc15" strokeWidth={3} />
                  <line x1={0} y1={-16} x2={0} y2={16} stroke="#facc15" strokeWidth={3} />
                </g>
              ))}
              {[-64, -32, 0, 32, 64].map((bx, bi) => {
                const barH = 16 + 38 * Math.abs(Math.sin(frame * 0.44 + bi * 0.85));
                return (
                  <rect key={`eq-${bi}`} x={bx - 10} y={62 - barH} width={20} height={barH} rx={5} fill={bi % 2 === 0 ? "#facc15" : "#38bdf8"} />
                );
              })}
            </g>
          )}

          {/* Beat 2: Glossy Vinyl Spinning Loop */}
          {isVinylLoopBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(0.92)`}>
              <circle cx={0} cy={-16} r={155 * pulse} fill="rgba(239, 68, 68, 0.18)" />
              <g transform={`translate(0, -16) rotate(${vinylSpin})`}>
                <circle cx={0} cy={0} r={116} fill="#090d16" stroke="#facc15" strokeWidth={6} />
                <circle cx={0} cy={0} r={88} fill="none" stroke="rgba(226, 232, 240, 0.25)" strokeWidth={3} strokeDasharray="45 95" />
                <circle cx={0} cy={0} r={62} fill="none" stroke="rgba(148, 163, 184, 0.30)" strokeWidth={3} />
                <circle cx={0} cy={0} r={36} fill="#dc2626" stroke="#fef08a" strokeWidth={4} />
                <text x={0} y={14} textAnchor="middle" fontSize={13} fontWeight={900} fontFamily="monospace" fill="#fef08a">#003</text>
                <circle cx={0} cy={0} r={8} fill="#090d16" />
              </g>
              {[0, 1, 2, 3].map((ni) => {
                const ang = frame * 0.1 + (ni * Math.PI) / 2;
                const nx = Math.cos(ang) * 162;
                const ny = -16 + Math.sin(ang) * 78;
                return (
                  <text key={`n-${ni}`} x={nx} y={ny} textAnchor="middle" fontSize={44} fontWeight={900} fill={ni % 2 === 0 ? "#facc15" : "#38bdf8"}>
                    {ni % 2 === 0 ? "♫" : "♪"}
                  </text>
                );
              })}
              <g transform="translate(0, 134)">
                <rect x={-195} y={-24} width={390} height={48} rx={24} fill="#dc2626" stroke="#facc15" strokeWidth={4} />
                <text x={0} y={8} textAnchor="middle" fontSize={24} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#ffffff">
                  ↻ NYANGKUT SEHARIAN!
                </text>
              </g>
            </g>
          )}

          {/* Beat 3: Population Survey */}
          {isPopulationBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(${0.76 + 0.24 * popPop})`}>
              <rect x={-320} y={-136} width={640} height={280} rx={22} fill="rgba(15, 23, 42, 0.92)" stroke="#facc15" strokeWidth={4.5} />
              <text x={0} y={-90} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#bae6fd" letterSpacing="2">
                SURVEI POPULASI GLOBAL
              </text>
              {Array.from({ length: 10 }, (_, idx) => {
                const col = idx % 5;
                const row = Math.floor(idx / 5);
                const px = -200 + col * 100;
                const py = -26 + row * 70;
                const lit = idx < 9;
                return (
                  <g key={`p-${idx}`} transform={`translate(${px}, ${py})`}>
                    <circle cx={0} cy={-14} r={13} fill={lit ? "#facc15" : "#475569"} stroke="#090d16" strokeWidth={3} />
                    <path d="M -20 18 C -20 2 20 2 20 18 Z" fill={lit ? "#eab308" : "#334155"} stroke="#090d16" strokeWidth={3} strokeLinejoin="round" />
                  </g>
                );
              })}
              <g transform="translate(0, 108)">
                <rect x={-215} y={-24} width={430} height={48} rx={12} fill="#eab308" stroke="#090d16" strokeWidth={4} />
                <text x={0} y={8} textAnchor="middle" fontSize={24} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#090d16">
                  &gt;90% ORANG PERNAH ALAMI!
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>
    );
  }

  if (sceneKey === "case003_02_melody") {
    const kellyAt = getCueStart("kelly_portrait", 2.9);
    const tempoAt = getCueStart("tempo_fast", 5.2);
    const leapAt = getCueStart("melody_leap", 7.6);
    const isTermBeat = sceneSec < kellyAt + 0.9;
    const isTempoBeat = sceneSec >= kellyAt + 0.9 && sceneSec < leapAt;
    const isFastTempo = sceneSec >= tempoAt;
    const isLeapBeat = sceneSec >= leapAt;
    const spotlightOnMedia = sceneSec >= kellyAt && sceneSec < tempoAt;
    const swing = Math.sin(frame * (isFastTempo ? 0.56 : 0.25)) * 36;
    const apexFlash = Math.abs(swing) > 29 && isFastTempo;
    const notes = [
      { label: "DO", barH: 48, noteY: -8, color: "#38bdf8" },
      { label: "RE", barH: 70, noteY: -24, color: "#38bdf8" },
      { label: "MI", barH: 92, noteY: -40, color: "#38bdf8" },
      { label: "FA", barH: 114, noteY: -56, color: "#38bdf8" },
      { label: "SOL!!", barH: 204, noteY: -144, color: "#ef4444" },
    ];
    const mediaFrames: Case03MediaFrame[] = [
      {
        src: "images/case03/vinyl_turntable.jpg",
        startSec: 0,
        badge: "ISTILAH PSIKOLOGI · EARWORM",
        title: "INVOLUNTARY MUSICAL IMAGERY (INMI)",
        subtitle: "Melodi berulang otomatis di memori pendengaran",
        accent: "#38bdf8",
      },
      {
        src: "images/case03/kelly_jakubowski.jpg",
        startSec: kellyAt,
        badge: "TOKOH PENELITI · PSIKOLOGI MUSIK",
        title: "Dr. Kelly Jakubowski",
        subtitle: "Durham University · Menemukan pola tempo cepat & lompatan nada unik pada earworm",
        accent: "#facc15",
        mode: "portrait",
      },
    ];

    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Case03MediaDock
          frames={mediaFrames}
          sceneSec={sceneSec}
          fps={fps}
          left={c3DockX}
          top={c3DockY}
          width={c3DockW}
          height={c3DockH}
          spotlightActive={spotlightOnMedia}
        />
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <g transform={`translate(${width * 0.5 - 190}, 92)`}>
            <rect x={0} y={0} width={380} height={40} rx={10} fill="rgba(6, 11, 25, 0.90)" stroke="#38bdf8" strokeWidth={2.5} />
            <text x={190} y={26} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#facc15" letterSpacing="1.6">
              {sceneSec >= kellyAt ? "RISET · DR. KELLY JAKUBOWSKI" : "BERKAS PSIKOLOGI · EARWORM"}
            </text>
          </g>

          <polygon
            points={`${width * 0.5},0 ${c3VecCx - 350},${spotlightOnMedia ? 355 : 700} ${c3VecCx + 350},${spotlightOnMedia ? 355 : 700}`}
            fill="rgba(56, 189, 248, 0.08)"
          />

          {/* Beat 1: Noir Evidence Dossier Folder */}
          {isTermBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(0.95) rotate(-1.5)`} opacity={spotlightOnMedia ? 0.8 : 1}>
              <path d="M -290 -105 L -100 -105 L -70 -75 L 290 -75 L 290 100 L -290 100 Z" fill="#b45309" stroke="#090d16" strokeWidth={5} strokeLinejoin="round" />
              <rect x={-268} y={-55} width={536} height={140} rx={12} fill="#fefce8" stroke="#090d16" strokeWidth={4} />
              <text x={-236} y={-78} fontSize={20} fontWeight={900} fontFamily="monospace" fill="#fef08a">KASUS #003</text>
              <text x={0} y={14} textAnchor="middle" fontSize={56} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#dc2626" letterSpacing="3">
                EARWORM
              </text>
              <text x={0} y={56} textAnchor="middle" fontSize={22} fontWeight={800} fontFamily="system-ui, sans-serif" fill="#334155">
                Involuntary Musical Imagery (INMI)
              </text>
            </g>
          )}

          {/* Beat 2: Metronome */}
          {isTempoBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(0.92)`}>
              <rect x={-270} y={-142} width={540} height={295} rx={22} fill="rgba(15, 23, 42, 0.90)" stroke={isFastTempo ? "#ef4444" : "#38bdf8"} strokeWidth={4} />
              <polygon points="-88,92 88,92 40,-110 -40,-110" fill="#78350f" stroke="#facc15" strokeWidth={4.5} strokeLinejoin="round" />
              <polygon points="-60,76 60,76 26,-92 -26,-92" fill="#0f172a" />
              <line x1={0} y1={68} x2={0} y2={-78} stroke="#334155" strokeWidth={3} />
              <g transform={`translate(0, 68) rotate(${swing})`}>
                <line x1={0} y1={0} x2={0} y2={-162} stroke="#38bdf8" strokeWidth={7} strokeLinecap="round" />
                <polygon points="-13,-114 13,-114 9,-138 -9,-138" fill="#facc15" stroke="#090d16" strokeWidth={2} />
                <circle cx={0} cy={-162} r={9} fill="#ef4444" stroke="#ffffff" strokeWidth={2} />
              </g>
              {apexFlash && (
                <g stroke="#fde047" strokeWidth={4} strokeLinecap="round">
                  <line x1={-110} y1={-50} x2={-134} y2={-65} />
                  <line x1={110} y1={-50} x2={134} y2={-65} />
                </g>
              )}
              <g transform="translate(0, 122)">
                <rect x={-180} y={-22} width={360} height={44} rx={22} fill={isFastTempo ? "#dc2626" : "#0284c7"} stroke="#facc15" strokeWidth={3.5} />
                <text x={0} y={8} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#ffffff">
                  {isFastTempo ? "TEMPO CEPAT ⚡" : "KONTUR MUDAH DIINGAT"}
                </text>
              </g>
            </g>
          )}

          {/* Beat 3: Musical Staff + Unique Leap */}
          {isLeapBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy + 20}) scale(0.90)`}>
              <rect x={-325} y={-170} width={650} height={295} rx={22} fill="rgba(15, 23, 42, 0.94)" stroke="#facc15" strokeWidth={4.5} />
              {[-66, -48, -30, -12, 6].map((sy, si) => (
                <line key={`st-${si}`} x1={-280} y1={sy} x2={275} y2={sy} stroke="rgba(226, 232, 240, 0.34)" strokeWidth={2.5} />
              ))}
              <text x={-258} y={2} fontSize={72} fontWeight={900} fill="#facc15" opacity={0.9}>𝄞</text>
              {notes.map((n, bi) => {
                const nx = -150 + bi * 84;
                const isJump = bi === 4;
                return (
                  <g key={n.label}>
                    <rect x={nx - 15} y={40 - n.barH} width={30} height={n.barH} rx={8} fill={n.color} opacity={isJump ? 0.92 : 0.44} stroke={isJump ? "#facc15" : "none"} strokeWidth={3} />
                    <line x1={nx + 13} y1={n.noteY} x2={nx + 13} y2={n.noteY - 40} stroke={isJump ? "#facc15" : "#bae6fd"} strokeWidth={4} strokeLinecap="round" />
                    <ellipse cx={nx} cy={n.noteY} rx={14} ry={10} transform={`rotate(-18 ${nx} ${n.noteY})`} fill={isJump ? "#facc15" : "#ffffff"} stroke="#090d16" strokeWidth={2.5} />
                    <text x={nx} y={70} textAnchor="middle" fontSize={19} fontWeight={900} fontFamily="monospace" fill={isJump ? "#facc15" : "#bae6fd"}>
                      {n.label}
                    </text>
                  </g>
                );
              })}
              <path d="M 105 -74 Q 140 -150 182 -152" fill="none" stroke="#facc15" strokeWidth={5} strokeDasharray="8 6" />
              <g transform="translate(88, -135)">
                <rect x={-125} y={-20} width={250} height={40} rx={12} fill="#eab308" stroke="#090d16" strokeWidth={3.5} />
                <text x={0} y={7} textAnchor="middle" fontSize={20} fontWeight={900} fill="#090d16">
                  LOMPATAN NADA UNIK!
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>
    );
  }

  if (sceneKey === "case003_03_loop") {
    const zeigarnikAt = getCueStart("zeigarnik_portrait", 2.4);
    const loopAt = getCueStart("loop_spin", 6.1);
    const isSnippetBeat = sceneSec < zeigarnikAt;
    const isZeigarnikBeat = sceneSec >= zeigarnikAt && sceneSec < loopAt;
    const isLoopSpinBeat = sceneSec >= loopAt;
    const spotlightOnMedia = sceneSec >= zeigarnikAt && sceneSec < zeigarnikAt + 2.2;
    const spin = (frame * 13) % 360;
    const mediaFrames: Case03MediaFrame[] = [
      {
        src: "images/case03/cassette_tape.jpg",
        startSec: 0,
        badge: "REFF TERPOTONG · PITA KASET KUSUT",
        title: "SEPOTONG LIRIK YANG MENGGANTUNG",
        subtitle: "Pita memori berhenti di tengah kalimat lagu",
        accent: "#facc15",
      },
      {
        src: "images/case03/bluma_zeigarnik.jpg",
        startSec: zeigarnikAt,
        badge: "TOKOH PSIKOLOGI · ARSIP 1927",
        title: "Bluma Zeigarnik",
        subtitle: "Efek Zeigarnik: Otak terus menagih tugas yang belum selesai",
        accent: "#ef4444",
        mode: "portrait",
      },
      {
        src: "images/case03/cassette_tape.jpg",
        startSec: loopAt,
        badge: "REPLAY OTOMATIS · TANPA HENTI!",
        title: "OTAK MEMUTAR ULANG TERUS",
        subtitle: "Loop kognitif mencari akhir lagu yang hilang",
        accent: "#ef4444",
      },
    ];

    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Case03MediaDock
          frames={mediaFrames}
          sceneSec={sceneSec}
          fps={fps}
          left={c3DockX}
          top={c3DockY}
          width={c3DockW}
          height={c3DockH}
          spotlightActive={spotlightOnMedia}
        />
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <g transform={`translate(${width * 0.5 - 175}, 92)`}>
            <rect x={0} y={0} width={350} height={40} rx={10} fill="rgba(6, 11, 25, 0.90)" stroke="#ef4444" strokeWidth={2.5} />
            <text x={175} y={26} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#fca5a5" letterSpacing="1.6">
              {isSnippetBeat ? "MEMORI TERPUTUS" : "EFEK BLUMA ZEIGARNIK"}
            </text>
          </g>
          {isLoopSpinBeat && <rect x={0} y={0} width={width} height={height} fill="rgba(220, 38, 38, 0.14)" />}

          {/* Beat 1: Cassette Tape Spilling */}
          {isSnippetBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(0.94)`}>
              <rect x={-190} y={-105} width={380} height={205} rx={18} fill="#1e293b" stroke="#facc15" strokeWidth={5} />
              <rect x={-162} y={-78} width={324} height={68} rx={10} fill="#fef3c7" stroke="#090d16" strokeWidth={3} />
              <text x={0} y={-40} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="monospace" fill="#b45309">
                REFF TRACK #003 · TERPUTUS!
              </text>
              <rect x={-110} y={-10} width={220} height={46} rx={8} fill="#0f172a" stroke="#64748b" strokeWidth={3} />
              {[-60, 60].map((sx, si) => (
                <circle key={`sp-${si}`} cx={sx} cy={13} r={16} fill="#334155" stroke="#f8fafc" strokeWidth={3} strokeDasharray="6 4" />
              ))}
              <path d="M 55 96 C 125 134 220 98 265 128" fill="none" stroke="#a16207" strokeWidth={7} strokeLinecap="round" />
              <polygon points="260,116 282,128 262,140" fill="#ef4444" />
              <text x={0} y={136} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#fca5a5">
                ...POTONGAN LIRIK TERPUTUS?!
              </text>
            </g>
          )}

          {/* Beat 2: Zeigarnik Evidence Card */}
          {isZeigarnikBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(0.95) rotate(-1.5)`} opacity={spotlightOnMedia ? 0.85 : 1}>
              <rect x={-315} y={-100} width={630} height={198} rx={16} fill="#181b2e" stroke="#ef4444" strokeWidth={5} />
              <circle cx={0} cy={-100} r={18} fill="#dc2626" stroke="#ffffff" strokeWidth={3.5} />
              <text x={0} y={-44} textAnchor="middle" fontSize={30} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#facc15" letterSpacing="2">
                EFEK ZEIGARNIK
              </text>
              <rect x={-236} y={-14} width={44} height={44} rx={8} fill="none" stroke="#ef4444" strokeWidth={5} opacity={pulse} />
              <text x={14} y={18} textAnchor="middle" fontSize={28} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#ffffff">
                TUGAS BELUM SELESAI
              </text>
              <text x={0} y={70} textAnchor="middle" fontSize={21} fontWeight={900} fontFamily="monospace" fill="#fca5a5" opacity={pulse}>
                ⚠ GATAL KOGNITIF · OTAK CARI PENUTUP
              </text>
            </g>
          )}

          {/* Beat 3: Hypnotic Spinning Loop */}
          {isLoopSpinBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(0.95)`}>
              <g transform={`translate(0, -14) rotate(${spin})`}>
                <circle cx={0} cy={0} r={112} fill="none" stroke="#ef4444" strokeWidth={13} strokeDasharray="124 52" strokeLinecap="round" />
                <circle cx={0} cy={0} r={80} fill="none" stroke="#facc15" strokeWidth={8} strokeDasharray="86 48" strokeLinecap="round" />
              </g>
              <text x={0} y={-2} textAnchor="middle" fontSize={36} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#ffffff">
                ↺ LOOP
              </text>
              <g transform="translate(0, 128)">
                <rect x={-225} y={-24} width={450} height={48} rx={24} fill="#dc2626" stroke="#facc15" strokeWidth={4} />
                <text x={0} y={8} textAnchor="middle" fontSize={24} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#ffffff">
                  DIPUTAR ULANG TANPA HENTI!
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>
    );
  }

  if (sceneKey === "case003_04_idle") {
    const showerAt = getCueStart("idle_shower", 0.5);
    const capacityAt = getCueStart("idle_capacity", 4.3);
    const concertAt = getCueStart("concert_free", 6.2);
    const isShowerBeat = sceneSec < capacityAt;
    const isConcertBeat = sceneSec >= concertAt;
    const spotlightOnMedia = sceneSec >= showerAt && sceneSec < capacityAt;
    const mediaFrames: Case03MediaFrame[] = [
      {
        src: "images/case03/shower_droplets.jpg",
        startSec: 0,
        badge: "SAAT MANDI ATAU BENGONG",
        title: "AKTIVITAS RINGAN = OTAK PUNYA SISA TENAGA",
        subtitle: "Pemicu klasik munculnya konser earworm di kepala",
        accent: "#38bdf8",
      },
      {
        src: "images/case03/vinyl_turntable.jpg",
        startSec: concertAt,
        badge: "SPOTLIGHT · KONSER GRATIS DI OTAK",
        title: "OTAK MEMUTAR LAGU GRATIS!",
        subtitle: "80% ruang kognitif kosong diisi replay musik otomatis",
        accent: "#facc15",
      },
    ];

    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Case03MediaDock
          frames={mediaFrames}
          sceneSec={sceneSec}
          fps={fps}
          left={c3DockX}
          top={c3DockY}
          width={c3DockW}
          height={c3DockH}
          spotlightActive={spotlightOnMedia}
        />
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <g transform={`translate(${width * 0.5 - 165}, 92)`}>
            <rect x={0} y={0} width={330} height={40} rx={10} fill="rgba(6, 11, 25, 0.90)" stroke="#38bdf8" strokeWidth={2.5} />
            <text x={165} y={26} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#7dd3fc" letterSpacing="1.8">
              SAAT MANDI ATAU BENGONG
            </text>
          </g>

          {isShowerBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(0.95)`}>
              {[
                { x: -130, y: 12, r: 52, note: "♪" },
                { x: 16, y: -36, r: 66, note: "♫" },
                { x: 150, y: 18, r: 48, note: "♪" },
              ].map((b, bi) => {
                const floatY = Math.sin(frame * 0.14 + bi * 1.4) * 14;
                return (
                  <g key={`bub-${bi}`} transform={`translate(${b.x}, ${b.y + floatY})`}>
                    <circle cx={0} cy={0} r={b.r} fill="rgba(56, 189, 248, 0.22)" stroke="#7dd3fc" strokeWidth={4} />
                    <path d={`M ${-b.r * 0.58} ${-b.r * 0.35} A ${b.r * 0.7} ${b.r * 0.7} 0 0 1 ${b.r * 0.15} ${-b.r * 0.70}`} fill="none" stroke="rgba(255,255,255,0.72)" strokeWidth={5} strokeLinecap="round" />
                    <text x={0} y={14} textAnchor="middle" fontSize={42} fontWeight={900} fill="#facc15">{b.note}</text>
                  </g>
                );
              })}
              <g transform="translate(0, 122)">
                <rect x={-180} y={-24} width={360} height={48} rx={24} fill="rgba(15, 23, 42, 0.92)" stroke="#38bdf8" strokeWidth={3.5} />
                <text x={0} y={8} textAnchor="middle" fontSize={23} fontWeight={900} fill="#ffffff">
                  KONSER KAMAR MANDI ♪
                </text>
              </g>
            </g>
          )}

          {!isShowerBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(0.94)`}>
              <rect x={-340} y={-122} width={680} height={240} rx={24} fill="rgba(15, 23, 42, 0.94)" stroke={isConcertBeat ? "#facc15" : "#38bdf8"} strokeWidth={4.5} />
              <text x={0} y={-74} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#bae6fd" letterSpacing="1.6">
                KAPASITAS FOKUS OTAK SAAT KERJAAN RINGAN
              </text>
              <rect x={-310} y={-40} width={132} height={74} rx={14} fill="#334155" stroke="#94a3b8" strokeWidth={3} />
              <text x={-244} y={4} textAnchor="middle" fontSize={19} fontWeight={900} fill="#cbd5e1">20% MANDI</text>
              <rect
                x={-162}
                y={-40}
                width={472}
                height={74}
                rx={14}
                fill={isConcertBeat ? "rgba(250, 204, 21, 0.22)" : "rgba(56, 189, 248, 0.14)"}
                stroke="#facc15"
                strokeWidth={3.5}
              />
              {isConcertBeat &&
                [-120, -60, 0, 60, 120, 180, 240, 275].map((ox, oi) => {
                  const bh = 18 + 38 * Math.abs(Math.sin(frame * 0.44 + oi * 0.75));
                  return <rect key={`cb-${oi}`} x={ox} y={28 - bh} width={16} height={bh} rx={4} fill="rgba(250, 204, 21, 0.42)" />;
                })}
              <text x={74} y={6} textAnchor="middle" fontSize={25} fontWeight={900} fill={isConcertBeat ? "#facc15" : "#fde047"}>
                {isConcertBeat ? "♫ 80% KONSER GRATIS! ♪" : "80% SISA TENAGA KOSONG!"}
              </text>
              <text x={0} y={84} textAnchor="middle" fontSize={18} fontWeight={800} fill="#94a3b8">
                {isConcertBeat ? "OTAK OTOMATIS MENGISI KEKOSONGAN DENGAN LAGU" : "BEBAN KOGNITIF RENDAH → MEMICU REPLAY"}
              </text>
            </g>
          )}
        </svg>
      </div>
    );
  }

  if (sceneKey === "case003_05_cure") {
    const finishAt = getCueStart("cure_finish", 2.2);
    const philipAt = getCueStart("philip_portrait", 5.6);
    const chewAt = getCueStart("chew_shield", 7.6);
    const isFinishBeat = sceneSec < philipAt;
    const isPhilipTag = sceneSec >= philipAt;
    const isChewShield = sceneSec >= chewAt;
    const spotlightOnMedia = sceneSec >= philipAt && sceneSec < chewAt + 0.5;
    const fillProg = interpolate(sceneSec, [finishAt, finishAt + 2.4], [0.45, 1.0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
    const mediaFrames: Case03MediaFrame[] = [
      {
        src: "images/case03/vinyl_turntable.jpg",
        startSec: 0,
        badge: "SOLUSI #1 · TUTUP EFEK ZEIGARNIK",
        title: "DENGARKAN LAGUNYA SAMPAI TUNTAS!",
        subtitle: "Memberi otak penutupan akhir yang utuh",
        accent: "#4ade80",
      },
      {
        src: "images/case03/philip_beaman.jpg",
        startSec: philipAt,
        badge: "TOKOH PENELITI · PSIKOLOGI KOGNITIF",
        title: "Prof. Philip Beaman",
        subtitle: "University of Reading (2015) · Mengunyah permen karet mengacaukan memori suara batin",
        accent: "#f472b6",
        mode: "portrait",
      },
      {
        src: "images/case03/chewing_gum.jpg",
        startSec: chewAt,
        badge: "SOLUSI #2 · PERMEN KARET",
        title: "MENGACAUKAN SUARA BATIN DI KEPALA!",
        subtitle: "Gerakan rahang mengganggu jalur artikulasi sub-vokal",
        accent: "#4ade80",
      },
    ];

    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Case03MediaDock
          frames={mediaFrames}
          sceneSec={sceneSec}
          fps={fps}
          left={c3DockX}
          top={c3DockY}
          width={c3DockW}
          height={c3DockH}
          spotlightActive={spotlightOnMedia}
        />
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <g transform={`translate(${width * 0.5 - 190}, 92)`}>
            <rect x={0} y={0} width={380} height={40} rx={10} fill="rgba(6, 11, 25, 0.90)" stroke="#4ade80" strokeWidth={2.5} />
            <text x={190} y={26} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#facc15" letterSpacing="1.6">
              {isPhilipTag ? "RISET · PROF. PHILIP BEAMAN" : "CARA MEMATIKAN EARWORM"}
            </text>
          </g>
          {isChewShield && <rect x={0} y={0} width={width} height={height} fill="rgba(74, 222, 128, 0.10)" />}

          {/* Beat 1: Scrubber 100% Tuntas */}
          {isFinishBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(0.95)`}>
              <rect x={-325} y={-110} width={650} height={220} rx={22} fill="rgba(15, 23, 42, 0.94)" stroke="#4ade80" strokeWidth={4.5} />
              <text x={0} y={-54} textAnchor="middle" fontSize={26} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#dcfce7">
                1. DENGARKAN SAMPAI TUNTAS!
              </text>
              <rect x={-290} y={-20} width={580} height={46} rx={23} fill="#020617" stroke="#4ade80" strokeWidth={3.5} />
              <rect x={-282} y={-12} width={564 * fillProg} height={30} rx={15} fill={fillProg >= 0.98 ? "#22c55e" : "#38bdf8"} />
              <text x={0} y={66} textAnchor="middle" fontSize={23} fontWeight={900} fontFamily="ui-monospace, monospace" fill={fillProg >= 0.98 ? "#4ade80" : "#facc15"}>
                {fillProg >= 0.98 ? "100% TUNTAS ✓ ZEIGARNIK TERTUTUP!" : `${Math.round(fillProg * 100)}% MENUJU AKHIR LAGU...`}
              </text>
            </g>
          )}

          {/* Beat 2 & 3: Gum Sonic Shield Shattering Vinyl Note */}
          {isPhilipTag && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(0.94)`} opacity={spotlightOnMedia ? 0.85 : 1}>
              <rect x={-325} y={-128} width={650} height={264} rx={22} fill="rgba(15, 23, 42, 0.94)" stroke={isChewShield ? "#4ade80" : "#f472b6"} strokeWidth={4.5} />
              <text x={0} y={-80} textAnchor="middle" fontSize={26} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#f9a8d4">
                2. KUNYAH PERMEN KARET!
              </text>
              <g transform="translate(-170, 0) rotate(-6)">
                <rect x={-90} y={-44} width={180} height={88} rx={14} fill="#db2777" stroke="#ffffff" strokeWidth={4.5} />
                <rect x={-66} y={-44} width={38} height={88} fill="#fdf2f8" />
                <text x={24} y={9} textAnchor="middle" fontSize={25} fontWeight={900} fill="#ffffff">GUM</text>
              </g>
              <g transform="translate(0, 0)">
                {[0, 1, 2].map((ri) => (
                  <path key={`sr-${ri}`} d={`M ${-20 + ri * 24} -32 Q ${-2 + ri * 24} 0 ${-20 + ri * 24} 32`} fill="none" stroke={isChewShield ? "#4ade80" : "#facc15"} strokeWidth={6} strokeLinecap="round" opacity={0.9 - ri * 0.2} />
                ))}
              </g>
              <g transform="translate(170, 0)">
                <circle cx={0} cy={0} r={54} fill="#090d16" stroke={isChewShield ? "#ef4444" : "#94a3b8"} strokeWidth={4} opacity={isChewShield ? 0.55 : 0.9} />
                <text x={0} y={14} textAnchor="middle" fontSize={44} fontWeight={900} fill="#94a3b8">♫</text>
                {isChewShield && (
                  <g stroke="#ef4444" strokeWidth={9} strokeLinecap="round">
                    <line x1={-36} y1={-32} x2={36} y2={32} />
                    <line x1={36} y1={-32} x2={-36} y2={32} />
                  </g>
                )}
              </g>
              <g transform="translate(0, 96)">
                <rect x={-225} y={-22} width={450} height={44} rx={22} fill={isChewShield ? "#16a34a" : "#1e293b"} stroke={isChewShield ? "#86efac" : "#facc15"} strokeWidth={3} />
                <text x={0} y={8} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#ffffff">
                  {isChewShield ? "SUARA BATIN TERBLOKIR ✓" : "GANGGU JALUR BICARA BATIN"}
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>
    );
  }

  if (sceneKey === "case003_06_close") {
    const switchAt = getCueStart("focus_switch", 3.3);
    const closedAt = getCueStart("case_closed", 5.6);
    const isPuzzleBeat = sceneSec < switchAt;
    const isFocusSwitchBeat = sceneSec >= switchAt && sceneSec < closedAt;
    const isClosed = sceneSec >= closedAt;
    const spotlightOnMedia = isPuzzleBeat;
    const stampPop = spring({
      frame: Math.max(0, Math.round((sceneSec - closedAt) * fps)),
      fps,
      config: { damping: 10, stiffness: 250, mass: 0.6 },
    });
    const tiles = [
      { ch: "K", pts: 5, tilt: -4 },
      { ch: "A", pts: 1, tilt: 2 },
      { ch: "S", pts: 1, tilt: -3 },
      { ch: "U", pts: 2, tilt: 3 },
      { ch: "S", pts: 1, tilt: -2 },
    ];
    const mediaFrames: Case03MediaFrame[] = [
      {
        src: "images/case03/crossword_puzzle.jpg",
        startSec: 0,
        badge: "SOLUSI #3 · MEMBACA & TEKA-TEKI KATA",
        title: isClosed ? "KASUS #003 RESMI DITUTUP!" : "ALIHKAN FOKUS OTAK KE HAL BARU",
        subtitle: "Membaca atau TTS langsung memutus putaran earworm",
        accent: isClosed ? "#ef4444" : "#4ade80",
      },
    ];

    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Case03MediaDock
          frames={mediaFrames}
          sceneSec={sceneSec}
          fps={fps}
          left={c3DockX}
          top={c3DockY}
          width={c3DockW}
          height={c3DockH}
          spotlightActive={spotlightOnMedia}
        />
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <g transform={`translate(${width * 0.5 - 165}, 92)`}>
            <rect x={0} y={0} width={330} height={40} rx={10} fill="rgba(6, 11, 25, 0.90)" stroke={isClosed ? "#ef4444" : "#facc15"} strokeWidth={2.5} />
            <text x={165} y={26} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="ui-monospace, monospace" fill={isClosed ? "#fca5a5" : "#fef08a"} letterSpacing="1.8">
              {isClosed ? "PENYELESAIAN KASUS #003" : "ALIHKAN FOKUS OTAK"}
            </text>
          </g>

          {/* Beat 1: Wooden Word Tiles */}
          {isPuzzleBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(0.95)`}>
              <rect x={-325} y={-110} width={650} height={210} rx={22} fill="rgba(15, 23, 42, 0.94)" stroke="#facc15" strokeWidth={4.5} />
              <text x={0} y={-62} textAnchor="middle" fontSize={23} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#fef08a">
                ALIHKAN DENGAN BACA &amp; TEKA-TEKI KATA
              </text>
              {tiles.map((t, li) => (
                <g key={`tile-${li}`} transform={`translate(${-196 + li * 98}, 22) rotate(${t.tilt})`}>
                  <rect x={-36} y={-30} width={76} height={76} rx={12} fill="#78350f" />
                  <rect x={-38} y={-38} width={76} height={76} rx={12} fill="#fde047" stroke="#0f172a" strokeWidth={4} />
                  <text x={-3} y={14} textAnchor="middle" fontSize={38} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#0f172a">
                    {t.ch}
                  </text>
                  <text x={24} y={28} textAnchor="middle" fontSize={14} fontWeight={900} fontFamily="monospace" fill="#78350f">
                    {t.pts}
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* Beat 2: Emerald Focus Shift Ribbon */}
          {isFocusSwitchBeat && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) scale(0.95)`}>
              <circle cx={0} cy={0} r={145 * pulse} fill="rgba(22, 163, 74, 0.22)" />
              <rect x={-305} y={-70} width={610} height={140} rx={24} fill="rgba(15, 23, 42, 0.94)" stroke="#4ade80" strokeWidth={5} />
              <text x={0} y={-10} textAnchor="middle" fontSize={32} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#dcfce7">
                PIKIRAN TERISI HAL BARU ✓
              </text>
              <text x={0} y={36} textAnchor="middle" fontSize={22} fontWeight={800} fontFamily="ui-monospace, monospace" fill="#86efac">
                LINGKARAN EARWORM BERHENTI!
              </text>
            </g>
          )}

          {/* Beat 3: Double-Border Noir Stamp KASUS DITUTUP! */}
          {isClosed && (
            <g transform={`translate(${c3VecCx}, ${c3VecCy}) rotate(-6) scale(${(0.65 + 0.35 * stampPop) * 0.88})`}>
              <rect x={-365} y={-105} width={730} height={210} rx={24} fill="rgba(15, 23, 42, 0.94)" stroke="#ef4444" strokeWidth={13} />
              <rect x={-346} y={-88} width={692} height={176} rx={16} fill="none" stroke="rgba(239, 68, 68, 0.48)" strokeWidth={4} strokeDasharray="14 8" />
              <text x={0} y={-4} textAnchor="middle" fontSize={64} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#ef4444" letterSpacing="4">
                KASUS DITUTUP!
              </text>
              <text x={0} y={56} textAnchor="middle" fontSize={26} fontWeight={800} fontFamily="ui-monospace, monospace" fill="#facc15" letterSpacing="3">
                ARSIP KASUS #003 · @SILIDITAHU
              </text>
            </g>
          )}
        </svg>
      </div>
    );
  }

  return null;
};
