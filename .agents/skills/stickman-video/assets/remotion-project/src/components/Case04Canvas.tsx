import React from "react";
import { noise2D } from "@remotion/noise";
import { evolvePath } from "@remotion/paths";
import { Star } from "@remotion/shapes";
import {
  Brain,
  Eye,
  Flame,
  Heart,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Thermometer,
  Users,
  Volume2,
  Wind,
} from "lucide-react";
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { BuiltVisualCue } from "../types/scene";

interface Case04MediaFrame {
  src: string;
  startSec: number;
  badge: string;
  title: string;
  subtitle: string;
  accent: string;
  mode?: "photo" | "portrait";
}

const Case04MediaDock: React.FC<{
  frames: Case04MediaFrame[];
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
  const spotOpacity = spotlightActive ? 1.0 : 0.72;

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
              filter: "brightness(0.86) contrast(1.10)",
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

interface Case04CanvasProps {
  sceneKey: string;
  width: number;
  height: number;
  sceneSec: number;
  moodStage?: string;
  visualCues?: BuiltVisualCue[];
}

export const Case04Canvas: React.FC<Case04CanvasProps> = ({
  sceneKey,
  width,
  height,
  sceneSec,
  visualCues,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pulse = 0.94 + 0.06 * Math.sin(frame * 0.18);
  const isPortrait = height > width;

  const getCueStart = (visualName: string, fallbackSec: number): number => {
    const found = (visualCues ?? []).find((c) => c.visual === visualName);
    return found ? found.startSec : fallbackSec;
  };

  const dockX = isPortrait ? width * 0.5 - 335 : width * 0.62 - 300;
  const dockY = isPortrait ? 148 : 88;
  const dockW = isPortrait ? 670 : 600;
  const dockH = isPortrait ? 204 : 176;
  const vecCx = isPortrait ? width * 0.5 : width * 0.62;
  const vecCy = isPortrait ? height * 0.292 : height * 0.445;

  // ===================== SCENE 01: TRIGGER & CONTAGION =====================
  if (sceneKey === "case04_01_trigger") {
    const triggerAt = getCueStart("yawn_trigger", 1.3);
    const waveAt = getCueStart("contagion_wave", 3.9);
    const popAt = getCueStart("population_yawn", 5.9);
    const wordAt = getCueStart("hear_word_trigger", 9.1);

    const isChallengeBeat = sceneSec < waveAt;
    const isWaveBeat = sceneSec >= waveAt && sceneSec < popAt;
    const isPopBeat = sceneSec >= popAt;
    const isHearWordBeat = sceneSec >= wordAt;
    const spotlightOnMedia = sceneSec >= triggerAt && sceneSec < waveAt;

    const waveProg = interpolate(sceneSec, [waveAt, waveAt + 1.3], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
    const wavePathD = "M 180 0 C 90 -65 -90 65 -180 0";
    const evolvedWave = evolvePath(waveProg, wavePathD);
    const popSpring = spring({
      frame: Math.max(0, Math.round((sceneSec - popAt) * fps)),
      fps,
      config: { damping: 12, stiffness: 220, mass: 0.6 },
    });

    const mediaFrames: Case04MediaFrame[] = [
      {
        src: "images/case04/person_yawning.jpg",
        startSec: 0,
        badge: isPopBeat ? "SURVEI ROBERT PROVINE · 45–60%" : isWaveBeat ? "REFLEKS MENULAR AKTIF!" : "EKSPERIMEN TAHAN MENGUAP",
        title: isHearWordBeat ? "DENGAR KATA 'MENGUAP' SAJA SUDAH MEMICU!" : isWaveBeat ? "MULUT IKUT KEBUKA OTOMATIS!" : "LIHAT ORANG MENGUAP LEBAR...",
        subtitle: "Pemicu visual & auditori langsung menular ke otak",
        accent: isWaveBeat ? "#ef4444" : "#facc15",
      },
    ];

    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Case04MediaDock
          frames={mediaFrames}
          sceneSec={sceneSec}
          fps={fps}
          left={dockX}
          top={dockY}
          width={dockW}
          height={dockH}
          spotlightActive={spotlightOnMedia}
        />
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <g transform={`translate(${width * 0.5 - 170}, 92)`}>
            <rect x={0} y={0} width={340} height={40} rx={10} fill="rgba(6, 11, 25, 0.90)" stroke="#facc15" strokeWidth={2.5} />
            <text x={170} y={26} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#facc15" letterSpacing="1.8">
              ARSIP KASUS #004 · MENGUAP
            </text>
          </g>

          <polygon
            points={`${width * 0.5},0 ${vecCx - 350},${spotlightOnMedia ? 360 : 695} ${vecCx + 350},${spotlightOnMedia ? 360 : 695}`}
            fill="rgba(250, 204, 21, 0.08)"
          />

          {/* Beat 1: Challenge Timer Badge */}
          {isChallengeBeat && (
            <g transform={`translate(${vecCx}, ${vecCy}) scale(0.95)`}>
              <rect x={-295} y={-95} width={590} height={190} rx={22} fill="rgba(15, 23, 42, 0.92)" stroke="#facc15" strokeWidth={4.5} />
              <text x={0} y={-36} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#bae6fd" letterSpacing="2">
                UJI REFLEKS PENONTON
              </text>
              <text x={0} y={14} textAnchor="middle" fontSize={40} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#ffffff">
                TAHAN... JANGAN NGUAP!
              </text>
              <g transform="translate(0, 58)">
                <rect x={-165} y={-18} width={330} height={36} rx={18} fill={sceneSec >= triggerAt ? "#dc2626" : "#0284c7"} />
                <text x={0} y={6} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#ffffff">
                  {sceneSec >= triggerAt ? "⚠ PEMICU VISUAL AKTIF!" : "SIAP? FOKUS KE LAYAR..."}
                </text>
              </g>
            </g>
          )}

          {/* Beat 2: Contagion Signal Wave between 2 minds */}
          {isWaveBeat && (
            <g transform={`translate(${vecCx}, ${vecCy}) scale(0.95)`}>
              <rect x={-320} y={-110} width={640} height={220} rx={22} fill="rgba(15, 23, 42, 0.94)" stroke="#ef4444" strokeWidth={4.5} />
              <g transform="translate(185, 0)">
                <circle cx={0} cy={0} r={44} fill="#0284c7" stroke="#facc15" strokeWidth={4} />
                <text x={0} y={8} textAnchor="middle" fontSize={20} fontWeight={900} fill="#ffffff">PEMICU</text>
              </g>
              <g transform="translate(-185, 0)">
                <circle cx={0} cy={0} r={44 * pulse} fill="#dc2626" stroke="#ffffff" strokeWidth={4} />
                <text x={0} y={8} textAnchor="middle" fontSize={20} fontWeight={900} fill="#ffffff">KAMU</text>
              </g>
              <path
                d={wavePathD}
                fill="none"
                stroke="#facc15"
                strokeWidth={8}
                strokeLinecap="round"
                strokeDasharray={evolvedWave.strokeDasharray}
                strokeDashoffset={evolvedWave.strokeDashoffset}
              />
              <text x={0} y={84} textAnchor="middle" fontSize={23} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#fca5a5">
                ⚡ SINYAL PENULARAN MELOMPAT!
              </text>
            </g>
          )}

          {/* Beat 3: ~50% Population Contagion + Hear Word */}
          {isPopBeat && (
            <g transform={`translate(${vecCx}, ${vecCy}) scale(${0.78 + 0.22 * popSpring})`}>
              <rect x={-325} y={-132} width={650} height={272} rx={22} fill="rgba(15, 23, 42, 0.94)" stroke={isHearWordBeat ? "#38bdf8" : "#facc15"} strokeWidth={4.5} />
              <text x={0} y={-88} textAnchor="middle" fontSize={21} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#bae6fd" letterSpacing="1.6">
                {isHearWordBeat ? "BAHKAN DARI KATA 'MENGUAP'!" : "HAMPIR SEPARUH POPULASI TERTULAR"}
              </text>
              {Array.from({ length: 10 }, (_, idx) => {
                const col = idx % 5;
                const row = Math.floor(idx / 5);
                const px = -200 + col * 100;
                const py = -28 + row * 68;
                const lit = idx < 5;
                return (
                  <g key={`yp-${idx}`} transform={`translate(${px}, ${py})`}>
                    <circle cx={0} cy={-12} r={14} fill={lit ? "#facc15" : "#475569"} stroke="#090d16" strokeWidth={3} />
                    <ellipse cx={2} cy={-8} rx={4} ry={lit ? 5 : 1.5} fill="#090d16" />
                    <path d="M -20 20 C -20 4 20 4 20 20 Z" fill={lit ? "#eab308" : "#334155"} stroke="#090d16" strokeWidth={3} />
                  </g>
                );
              })}
              <g transform="translate(0, 102)">
                <rect x={-235} y={-24} width={470} height={48} rx={14} fill={isHearWordBeat ? "#0284c7" : "#eab308"} stroke="#090d16" strokeWidth={4} />
                <text x={0} y={8} textAnchor="middle" fontSize={23} fontWeight={900} fontFamily="system-ui, sans-serif" fill={isHearWordBeat ? "#ffffff" : "#090d16"}>
                  {isHearWordBeat ? "🔊 AUDIO & TEKS JUGA MENULAR!" : "45–60% ORANG MUDAH TERTULAR"}
                </text>
              </g>
              {isHearWordBeat && (
                <g transform="translate(-285, -108)">
                  <Volume2 size={36} color="#38bdf8" strokeWidth={2.8} />
                </g>
              )}
            </g>
          )}
        </svg>
      </div>
    );
  }

  // ===================== SCENE 02: MYTH BUSTING & BRAIN COOLING =====================
  if (sceneKey === "case04_02_cooling") {
    const mythAt = getCueStart("myth_oxygen", 0.9);
    const gallupAt = getCueStart("gallup_portrait", 2.9);
    const coolAt = getCueStart("brain_cooling", 5.4);

    const isMythBeat = sceneSec < gallupAt + 0.8;
    const isCoolingBeat = sceneSec >= gallupAt + 0.8;
    const isChilled = sceneSec >= coolAt;
    const spotlightOnMedia = sceneSec >= gallupAt && sceneSec < coolAt;

    const coolProg = interpolate(sceneSec, [coolAt, coolAt + 2.2], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
    const tempLevel = interpolate(coolProg, [0, 1], [1.0, 0.28]);
    const slashProg = interpolate(sceneSec, [mythAt + 0.4, mythAt + 1.0], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    const mediaFrames: Case04MediaFrame[] = [
      {
        src: "images/case04/brain_cooling.jpg",
        startSec: 0,
        badge: "MITOS vs FAKTA NEUROSAINS",
        title: "BUKAN KARENA KURANG OKSIGEN!",
        subtitle: "Uji medis membuktikan kadar O₂ tidak memicu menguap",
        accent: "#ef4444",
      },
      {
        src: "images/case04/andrew_gallup_badge.jpg",
        startSec: gallupAt,
        badge: "TOKOH PENELITI · PSIKOLOGI EVOLUSI",
        title: "Dr. Andrew Gallup",
        subtitle: "Menguap = Radiator alami untuk mendinginkan suhu otak",
        accent: "#38bdf8",
        mode: "portrait",
      },
      {
        src: "images/case04/brain_cooling.jpg",
        startSec: coolAt,
        badge: "TERMOREGULASI OTAK · BRAIN COOLING",
        title: "MENDINGINKAN SUHU OTAK YANG PANAS!",
        subtitle: "Udara sejuk + aliran darah menstabilkan fokus",
        accent: "#38bdf8",
      },
    ];

    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Case04MediaDock
          frames={mediaFrames}
          sceneSec={sceneSec}
          fps={fps}
          left={dockX}
          top={dockY}
          width={dockW}
          height={dockH}
          spotlightActive={spotlightOnMedia}
        />
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <g transform={`translate(${width * 0.5 - 175}, 92)`}>
            <rect x={0} y={0} width={350} height={40} rx={10} fill="rgba(6, 11, 25, 0.90)" stroke={isChilled ? "#38bdf8" : "#ef4444"} strokeWidth={2.5} />
            <text x={175} y={26} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="ui-monospace, monospace" fill={isChilled ? "#7dd3fc" : "#fca5a5"} letterSpacing="1.6">
              {isCoolingBeat ? "RISET · DR. ANDREW GALLUP" : "BANTAH MITOS · OKSIGEN"}
            </text>
          </g>

          {/* Beat 1: Myth Crossed Out */}
          {isMythBeat && (
            <g transform={`translate(${vecCx}, ${vecCy}) scale(0.95)`}>
              <rect x={-300} y={-105} width={600} height={210} rx={22} fill="rgba(15, 23, 42, 0.94)" stroke="#ef4444" strokeWidth={4.5} />
              <text x={0} y={-48} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#fca5a5" letterSpacing="2">
                ANGGAPAN LAMA YANG KELIRU
              </text>
              <text x={0} y={14} textAnchor="middle" fontSize={44} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#e2e8f0">
                "KURANG OKSIGEN?"
              </text>
              {slashProg > 0.05 && (
                <g stroke="#ef4444" strokeWidth={12} strokeLinecap="round">
                  <line x1={-220} y1={-15} x2={-220 + 440 * slashProg} y2={25} />
                  <line x1={220} y1={-15} x2={220 - 440 * slashProg} y2={25} />
                </g>
              )}
              <text x={0} y={76} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#facc15">
                ✗ BUKAN PENYEBAB UTAMANYA!
              </text>
            </g>
          )}

          {/* Beat 2 & 3: Brain Cooling Thermometer */}
          {isCoolingBeat && (
            <g transform={`translate(${vecCx}, ${vecCy}) scale(0.95)`}>
              <rect x={-325} y={-124} width={650} height={252} rx={22} fill="rgba(15, 23, 42, 0.94)" stroke={isChilled ? "#38bdf8" : "#facc15"} strokeWidth={4.5} />
              <text x={0} y={-78} textAnchor="middle" fontSize={23} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#bae6fd" letterSpacing="1.6">
                MEKANISME PENDINGIN OTAK
              </text>
              <g transform="translate(-170, 2)">
                <circle cx={0} cy={0} r={60} fill={isChilled ? "rgba(56, 189, 248, 0.22)" : "rgba(239, 68, 68, 0.25)"} stroke={isChilled ? "#38bdf8" : "#ef4444"} strokeWidth={4} />
                <g transform="translate(-28, -28)">
                  <Brain size={56} color={isChilled ? "#7dd3fc" : "#f87171"} strokeWidth={2.2} />
                </g>
                <g transform="translate(26, -42)">
                  {isChilled ? <Snowflake size={30} color="#38bdf8" /> : <Flame size={30} color="#ef4444" />}
                </g>
              </g>
              {/* Thermometer bar */}
              <g transform="translate(80, 6)">
                <rect x={-165} y={-24} width={330} height={36} rx={18} fill="#020617" stroke="#64748b" strokeWidth={3} />
                <rect
                  x={-158}
                  y={-17}
                  width={Math.max(46, 316 * tempLevel)}
                  height={22}
                  rx={11}
                  fill={isChilled ? "#38bdf8" : "#ef4444"}
                />
                <g transform="translate(-205, -24)">
                  <Thermometer size={36} color={isChilled ? "#38bdf8" : "#ef4444"} />
                </g>
                <text x={0} y={48} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill={isChilled ? "#38bdf8" : "#fca5a5"}>
                  {isChilled ? "SUHU OTAK DINGIN ✓" : "OTAK KEPANASAN ⚠"}
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>
    );
  }

  // ===================== SCENE 03: MIRROR NEURONS =====================
  if (sceneKey === "case04_03_mirror") {
    const scanAt = getCueStart("eye_scan", 1.9);
    const mirrorAt = getCueStart("mirror_neurons", 3.6);
    const mimicAt = getCueStart("auto_mimic", 5.2);

    const isMirrorBeat = sceneSec >= mirrorAt;
    const isMimicBeat = sceneSec >= mimicAt;
    const spotlightOnMedia = sceneSec >= mirrorAt && sceneSec < mimicAt + 0.6;

    const linkProg = interpolate(sceneSec, [mirrorAt, mirrorAt + 1.4], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
    const linkD = "M -135 0 Q 0 -64 135 0";
    const evolvedLink = evolvePath(linkProg, linkD);

    const mediaFrames: Case04MediaFrame[] = [
      {
        src: "images/case04/person_yawning.jpg",
        startSec: 0,
        badge: "TAHAP 1 · OBSERVASI VISUAL",
        title: "MATA MENANGKAP GERAKAN MENGUAP",
        subtitle: "Sinyal visual masuk ke korteks otak",
        accent: "#38bdf8",
      },
      {
        src: "images/case04/mirror_neurons.jpg",
        startSec: mirrorAt,
        badge: "TAHAP 2 · NEURON CERMIN AKTIF",
        title: "OTAK OTOMATIS MENIRU GERAKAN!",
        subtitle: "Mirror neurons menembakkan refleks motorik tanpa disadari",
        accent: "#facc15",
      },
    ];

    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Case04MediaDock
          frames={mediaFrames}
          sceneSec={sceneSec}
          fps={fps}
          left={dockX}
          top={dockY}
          width={dockW}
          height={dockH}
          spotlightActive={spotlightOnMedia}
        />
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <g transform={`translate(${width * 0.5 - 170}, 92)`}>
            <rect x={0} y={0} width={340} height={40} rx={10} fill="rgba(6, 11, 25, 0.90)" stroke="#facc15" strokeWidth={2.5} />
            <text x={170} y={26} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#fef08a" letterSpacing="1.8">
              {isMirrorBeat ? "SISTEM NEURON CERMIN" : "KENAPA BISA MENULAR?"}
            </text>
          </g>

          {!isMirrorBeat && (
            <g transform={`translate(${vecCx}, ${vecCy}) scale(0.95)`}>
              <rect x={-295} y={-95} width={590} height={190} rx={22} fill="rgba(15, 23, 42, 0.94)" stroke="#38bdf8" strokeWidth={4.5} />
              <g transform="translate(-145, -24)">
                <Eye size={52} color="#38bdf8" />
              </g>
              <text x={45} y={6} textAnchor="middle" fontSize={32} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#ffffff">
                {sceneSec >= scanAt ? "PINDAI VISUAL..." : "KENAPA BISA NULAR?"}
              </text>
              <text x={0} y={62} textAnchor="middle" fontSize={20} fontWeight={800} fontFamily="ui-monospace, monospace" fill="#7dd3fc">
                SINYAL MASUK KE JARINGAN SARAF OTAK
              </text>
            </g>
          )}

          {isMirrorBeat && (
            <g transform={`translate(${vecCx}, ${vecCy}) scale(0.95)`}>
              <rect x={-325} y={-122} width={650} height={248} rx={22} fill="rgba(15, 23, 42, 0.94)" stroke={isMimicBeat ? "#4ade80" : "#facc15"} strokeWidth={4.5} />
              <text x={0} y={-78} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#fef08a" letterSpacing="1.6">
                NEURON CERMIN (MIRROR NEURONS)
              </text>
              {/* Left Brain */}
              <g transform="translate(-165, 2)">
                <circle cx={0} cy={0} r={48} fill="rgba(56, 189, 248, 0.18)" stroke="#38bdf8" strokeWidth={4} />
                <g transform="translate(-22, -22)">
                  <Brain size={44} color="#38bdf8" />
                </g>
                <text x={0} y={68} textAnchor="middle" fontSize={16} fontWeight={900} fill="#bae6fd">LIHAT</text>
              </g>
              {/* Right Brain (Mirror) */}
              <g transform="translate(165, 2)">
                <circle cx={0} cy={0} r={48 * pulse} fill="rgba(250, 204, 21, 0.22)" stroke="#facc15" strokeWidth={4} />
                <g transform="translate(-22, -22)">
                  <Brain size={44} color="#facc15" />
                </g>
                <text x={0} y={68} textAnchor="middle" fontSize={16} fontWeight={900} fill="#fef08a">TIRU!</text>
              </g>
              {/* Mirror Divider & Signal Arc */}
              <line x1={0} y1={-45} x2={0} y2={54} stroke="rgba(255,255,255,0.28)" strokeWidth={3} strokeDasharray="6 6" />
              <path
                d={linkD}
                fill="none"
                stroke="#facc15"
                strokeWidth={7}
                strokeLinecap="round"
                strokeDasharray={evolvedLink.strokeDasharray}
                strokeDashoffset={evolvedLink.strokeDashoffset}
              />
              <g transform="translate(0, 96)">
                <rect x={-230} y={-20} width={460} height={40} rx={20} fill={isMimicBeat ? "#16a34a" : "#b45309"} stroke="#facc15" strokeWidth={3} />
                <text x={0} y={7} textAnchor="middle" fontSize={20} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#ffffff">
                  {isMimicBeat ? "AUTO-REFLEKS RAHANG AKTIF ✓" : "SINKRONISASI SARAF OTOMATIS"}
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>
    );
  }

  // ===================== SCENE 04: EMPATHY (FAMILY, TODDLERS, DOGS) =====================
  if (sceneKey === "case04_04_empathy") {
    const norsciaAt = getCueStart("norscia_portrait", 0.9);
    const ringsAt = getCueStart("empathy_rings", 3.5);
    const babyAt = getCueStart("toddler_compare", 7.9);
    const dogAt = getCueStart("dog_contagion", 9.4);

    const isRingsBeat = sceneSec >= ringsAt && sceneSec < babyAt;
    const isCompareBeat = sceneSec >= babyAt;
    const isDogLit = sceneSec >= dogAt;
    const spotlightOnMedia = (sceneSec >= norsciaAt && sceneSec < ringsAt) || isDogLit;

    const dogPop = spring({
      frame: Math.max(0, Math.round((sceneSec - dogAt) * fps)),
      fps,
      config: { damping: 10, stiffness: 260, mass: 0.55 },
    });

    const mediaFrames: Case04MediaFrame[] = [
      {
        src: "images/case04/ivan_norscia_badge.jpg",
        startSec: 0,
        badge: "TOKOH PENELITI · ETOLOGI (2011)",
        title: "Dr. Ivan Norscia",
        subtitle: "Penularan menguap mengikuti kedekatan emosi & empati sosial",
        accent: "#f472b6",
        mode: "portrait",
      },
      {
        src: "images/case04/dog_yawning.jpg",
        startSec: babyAt,
        badge: isDogLit ? "SPOTLIGHT · FAKTA LINTAS SPESIES!" : "UJI EMPATI · BALITA vs ANJING",
        title: isDogLit ? "ANJING BISA TERTULAR MENGUAP (50–72%)!" : "BALITA < 4 THN BELUM TERTULAR...",
        subtitle: "Ikatan sosial hewan peliharaan memicu respons empati serupa",
        accent: isDogLit ? "#4ade80" : "#facc15",
      },
    ];

    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Case04MediaDock
          frames={mediaFrames}
          sceneSec={sceneSec}
          fps={fps}
          left={dockX}
          top={dockY}
          width={dockW}
          height={dockH}
          spotlightActive={spotlightOnMedia}
        />
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <g transform={`translate(${width * 0.5 - 175}, 92)`}>
            <rect x={0} y={0} width={350} height={40} rx={10} fill="rgba(6, 11, 25, 0.90)" stroke="#f472b6" strokeWidth={2.5} />
            <text x={175} y={26} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#f9a8d4" letterSpacing="1.6">
              {isCompareBeat ? "FAKTA EMPATI & SPESIES" : "RISET · DR. IVAN NORSCIA"}
            </text>
          </g>

          {!isRingsBeat && !isCompareBeat && (
            <g transform={`translate(${vecCx}, ${vecCy}) scale(0.95)`}>
              <rect x={-305} y={-92} width={610} height={184} rx={22} fill="rgba(15, 23, 42, 0.92)" stroke="#f472b6" strokeWidth={4.5} />
              <g transform="translate(-24, -68)">
                <Heart size={44} color="#f472b6" fill="rgba(244, 114, 182, 0.35)" />
              </g>
              <text x={0} y={14} textAnchor="middle" fontSize={32} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#ffffff">
                DIPICU OLEH EMPATI!
              </text>
              <text x={0} y={58} textAnchor="middle" fontSize={20} fontWeight={800} fontFamily="ui-monospace, monospace" fill="#f9a8d4">
                SEMAKIN DEKAT HUBUNGAN → SEMAKIN CEPAT NULAR
              </text>
            </g>
          )}

          {isRingsBeat && (
            <g transform={`translate(${vecCx}, ${vecCy}) scale(0.94)`}>
              <rect x={-325} y={-124} width={650} height={252} rx={22} fill="rgba(15, 23, 42, 0.94)" stroke="#facc15" strokeWidth={4.5} />
              <text x={0} y={-80} textAnchor="middle" fontSize={21} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#bae6fd" letterSpacing="1.5">
                KECEPATAN PENULARAN BERDASAR KEDEKATAN
              </text>
              {[
                { label: "1. KELUARGA", w: 540, pct: "TERCEPAT ⚡", col: "#f472b6" },
                { label: "2. TEMAN DEKAT", w: 430, pct: "CEPAT", col: "#facc15" },
                { label: "3. ORANG ASING", w: 305, pct: "LAMBAT", col: "#64748b" },
              ].map((row, ri) => (
                <g key={row.label} transform={`translate(-270, ${-42 + ri * 54})`}>
                  <rect x={0} y={0} width={row.w} height={40} rx={12} fill={row.col} opacity={0.9} stroke="#090d16" strokeWidth={3} />
                  <text x={16} y={26} fontSize={19} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#090d16">
                    {row.label}
                  </text>
                  <text x={row.w - 14} y={25} textAnchor="end" fontSize={16} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#090d16">
                    {row.pct}
                  </text>
                </g>
              ))}
            </g>
          )}

          {isCompareBeat && (
            <g transform={`translate(${vecCx}, ${vecCy}) scale(0.95)`}>
              <rect x={-330} y={-114} width={310} height={228} rx={20} fill="rgba(15, 23, 42, 0.94)" stroke="#94a3b8" strokeWidth={4} />
              <text x={-175} y={-60} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#cbd5e1">BALITA (&lt;4 THN)</text>
              <text x={-175} y={14} textAnchor="middle" fontSize={60} fontWeight={900} fill="#ef4444">✗</text>
              <text x={-175} y={76} textAnchor="middle" fontSize={20} fontWeight={900} fill="#fca5a5">BELUM TERTULAR</text>

              <g transform={`translate(175, 0) scale(${isDogLit ? 0.84 + 0.16 * dogPop : 0.94})`}>
                <rect x={-155} y={-114} width={310} height={228} rx={20} fill="rgba(15, 23, 42, 0.96)" stroke={isDogLit ? "#4ade80" : "#475569"} strokeWidth={isDogLit ? 5.5 : 3.5} />
                <text x={0} y={-60} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#fef08a">ANJING</text>
                <text x={0} y={14} textAnchor="middle" fontSize={60} fontWeight={900} fill={isDogLit ? "#4ade80" : "#64748b"}>✓</text>
                <text x={0} y={76} textAnchor="middle" fontSize={20} fontWeight={900} fill={isDogLit ? "#86efac" : "#94a3b8"}>
                  BISA TERTULAR!
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>
    );
  }

  // ===================== SCENE 05: EVOLUTION & GROUP VIGILANCE =====================
  if (sceneKey === "case04_05_vigilance") {
    const syncAt = getCueStart("group_sync", 1.7);
    const alertAt = getCueStart("alert_sync", 6.2);

    const isSyncing = sceneSec >= syncAt;
    const isAllSynced = sceneSec >= alertAt;

    const ringRadius = interpolate(sceneSec, [syncAt, syncAt + 2.2], [20, 210], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
    const nodes = [
      { x: -195, y: -30, label: "#1" },
      { x: -65, y: 24, label: "#2" },
      { x: 65, y: -26, label: "#3" },
      { x: 195, y: 22, label: "#4" },
    ];

    const syncLineD = "M -195 -30 L -65 24 L 65 -26 L 195 22";
    const lineProg = interpolate(sceneSec, [syncAt, alertAt], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const evolvedSyncLine = evolvePath(lineProg, syncLineD);

    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <g transform={`translate(${width * 0.5 - 205}, 92)`}>
            <rect x={0} y={0} width={410} height={40} rx={10} fill="rgba(6, 11, 25, 0.90)" stroke="#facc15" strokeWidth={2.5} />
            <text x={205} y={26} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#fef08a" letterSpacing="1.6">
              ALASAN EVOLUSI · SINKRONISASI
            </text>
          </g>

          <g transform={`translate(${vecCx}, ${isPortrait ? height * 0.25 : height * 0.40}) scale(0.96)`}>
            <rect x={-330} y={-155} width={660} height={310} rx={24} fill="rgba(15, 23, 42, 0.92)" stroke={isAllSynced ? "#4ade80" : "#facc15"} strokeWidth={4.5} />
            <g transform="translate(-295, -135)">
              <Users size={34} color="#facc15" />
            </g>
            <text x={12} y={-110} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#bae6fd" letterSpacing="1.6">
              RADAR KEWASPADAAN KELOMPOK
            </text>

            {isSyncing && (
              <circle
                cx={-195}
                cy={-30}
                r={ringRadius}
                fill="none"
                stroke="rgba(250, 204, 21, 0.32)"
                strokeWidth={5}
                strokeDasharray="10 8"
              />
            )}

            <path
              d={syncLineD}
              fill="none"
              stroke={isAllSynced ? "#4ade80" : "#facc15"}
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray={evolvedSyncLine.strokeDasharray}
              strokeDashoffset={evolvedSyncLine.strokeDashoffset}
            />

            {nodes.map((nd, ni) => {
              const active = isAllSynced || sceneSec >= syncAt + ni * 0.85;
              return (
                <g key={nd.label} transform={`translate(${nd.x}, ${nd.y})`}>
                  <circle
                    cx={0}
                    cy={0}
                    r={34 * (active ? pulse : 1)}
                    fill={isAllSynced ? "#16a34a" : active ? "#eab308" : "#334155"}
                    stroke="#ffffff"
                    strokeWidth={4}
                  />
                  <text x={0} y={8} textAnchor="middle" fontSize={22} fontWeight={900} fill={active && !isAllSynced ? "#090d16" : "#ffffff"}>
                    {nd.label}
                  </text>
                </g>
              );
            })}

            <g transform="translate(0, 108)">
              <rect x={-255} y={-24} width={510} height={48} rx={24} fill={isAllSynced ? "#16a34a" : "#1e293b"} stroke={isAllSynced ? "#86efac" : "#facc15"} strokeWidth={3.5} />
              <text x={0} y={8} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#ffffff">
                {isAllSynced ? "✓ SATU KELOMPOK IKUT SINKRON!" : "MENYAMAKAN RITME & WASPADA OTAK"}
              </text>
            </g>
          </g>
        </svg>
      </div>
    );
  }

  // ===================== SCENE 06: NASAL BREATHING CURE & CASE CLOSED =====================
  if (sceneKey === "case04_06_close") {
    const nasalAt = getCueStart("nasal_shield", 4.0);
    const zeroAt = getCueStart("zero_percent", 6.1);
    const closedAt = getCueStart("case_closed", 7.8);

    const isNasalBeat = sceneSec >= nasalAt && sceneSec < closedAt;
    const isZero = sceneSec >= zeroAt && sceneSec < closedAt;
    const isClosed = sceneSec >= closedAt;
    const spotlightOnMedia = sceneSec >= nasalAt && sceneSec < closedAt;

    const dropPct = Math.round(
      interpolate(sceneSec, [nasalAt, zeroAt + 0.3], [48, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      }),
    );
    const stampPop = spring({
      frame: Math.max(0, Math.round((sceneSec - closedAt) * fps)),
      fps,
      config: { damping: 10, stiffness: 250, mass: 0.6 },
    });
    const stampJitterX = isClosed && sceneSec < closedAt + 0.35 ? noise2D("stamp04x", frame * 0.4, 0) * 6 : 0;
    const stampJitterY = isClosed && sceneSec < closedAt + 0.35 ? noise2D("stamp04y", 0, frame * 0.4) * 6 : 0;

    const mediaFrames: Case04MediaFrame[] = [
      {
        src: "images/case04/nasal_breathing.jpg",
        startSec: 0,
        badge: isClosed ? "ARSIP SELESAI · KASUS #004" : isZero ? "EKSPERIMEN GALLUP · 0% PENULARAN!" : "TRIK SAAT RAPAT · NAPAS HIDUNG",
        title: isClosed ? "KASUS #004 RESMI DITUTUP!" : "BERNAPAS LEWAT HIDUNG!",
        subtitle: "Mendinginkan aliran darah otak & memblokir refleks menguap",
        accent: isClosed ? "#ef4444" : "#4ade80",
      },
    ];

    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Case04MediaDock
          frames={mediaFrames}
          sceneSec={sceneSec}
          fps={fps}
          left={dockX}
          top={dockY}
          width={dockW}
          height={dockH}
          spotlightActive={spotlightOnMedia}
        />
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <g transform={`translate(${width * 0.5 - 170}, 92)`}>
            <rect x={0} y={0} width={340} height={40} rx={10} fill="rgba(6, 11, 25, 0.90)" stroke={isClosed ? "#ef4444" : "#4ade80"} strokeWidth={2.5} />
            <text x={170} y={26} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="ui-monospace, monospace" fill={isClosed ? "#fca5a5" : "#86efac"} letterSpacing="1.8">
              {isClosed ? "PENYELESAIAN KASUS #004" : "CARA MENAHAN KETULARAN"}
            </text>
          </g>

          {!isNasalBeat && !isClosed && (
            <g transform={`translate(${vecCx}, ${vecCy}) scale(0.95)`}>
              <rect x={-305} y={-95} width={610} height={190} rx={22} fill="rgba(15, 23, 42, 0.94)" stroke="#facc15" strokeWidth={4.5} />
              <text x={0} y={-28} textAnchor="middle" fontSize={22} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#fef08a" letterSpacing="1.6">
                SITUASI KRITIS · SAAT RAPAT!
              </text>
              <text x={0} y={28} textAnchor="middle" fontSize={36} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#ffffff">
                GIMANA CARA NAHANNYA?
              </text>
            </g>
          )}

          {isNasalBeat && (
            <g transform={`translate(${vecCx}, ${vecCy}) scale(0.95)`}>
              <rect x={-325} y={-124} width={650} height={248} rx={22} fill="rgba(15, 23, 42, 0.96)" stroke={isZero ? "#4ade80" : "#38bdf8"} strokeWidth={4.5} />
              <g transform="translate(-280, -96)">
                <Wind size={38} color="#38bdf8" />
              </g>
              <g transform="translate(242, -96)">
                <ShieldCheck size={38} color="#4ade80" />
              </g>
              <text x={0} y={-68} textAnchor="middle" fontSize={24} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#dcfce7">
                BERNAPAS LEWAT HIDUNG!
              </text>
              <text x={0} y={14} textAnchor="middle" fontSize={72} fontWeight={900} fontFamily="ui-monospace, monospace" fill={isZero ? "#4ade80" : "#facc15"}>
                48% → {dropPct}%
              </text>
              <g transform="translate(0, 78)">
                <rect x={-235} y={-22} width={470} height={44} rx={22} fill={isZero ? "#16a34a" : "#0284c7"} stroke="#86efac" strokeWidth={3} />
                <text x={0} y={7} textAnchor="middle" fontSize={20} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#ffffff">
                  {isZero ? "✓ PENULARAN TERBLOKIR HINGGA 0%!" : "UDARA SEJUK MENDINGINKAN OTAK..."}
                </text>
              </g>
            </g>
          )}

          {isClosed && (
            <g transform={`translate(${vecCx + stampJitterX}, ${vecCy + stampJitterY}) rotate(-6) scale(${(0.65 + 0.35 * stampPop) * 0.88})`}>
              <g transform="translate(-310, -82)" opacity={0.9}>
                <Star points={5} innerRadius={12} outerRadius={26} fill="#facc15" />
              </g>
              <g transform="translate(300, 74)" opacity={0.9}>
                <Sparkles size={34} color="#facc15" />
              </g>
              <rect x={-365} y={-105} width={730} height={210} rx={24} fill="rgba(15, 23, 42, 0.94)" stroke="#ef4444" strokeWidth={13} />
              <rect x={-346} y={-88} width={692} height={176} rx={16} fill="none" stroke="rgba(239, 68, 68, 0.48)" strokeWidth={4} strokeDasharray="14 8" />
              <text x={0} y={-4} textAnchor="middle" fontSize={64} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#ef4444" letterSpacing="4">
                KASUS DITUTUP!
              </text>
              <text x={0} y={56} textAnchor="middle" fontSize={26} fontWeight={800} fontFamily="ui-monospace, monospace" fill="#facc15" letterSpacing="3">
                ARSIP KASUS #004 · @SILIDITAHU
              </text>
            </g>
          )}
        </svg>
      </div>
    );
  }

  return null;
};
