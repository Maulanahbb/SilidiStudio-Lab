import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { getSkinConfig, type SkinConfig } from "../skins";
import type { PropType, SceneProp, SkinId } from "../types/scene";

interface PropsLayerProps {
  propsList: SceneProp[];
  width: number;
  height: number;
  cardOpacity?: number;
  stagePropOpacity?: number;
  skin?: SkinId;
  sceneSec?: number;
}

interface ThemeStyle {
  accent: string;
  bgTint: string;
  defaultBadge: string;
  defaultLabel: string;
}

const PROP_THEMES: Record<PropType, ThemeStyle> = {
  sleepy_badge: {
    accent: "#4f46e5",
    bgTint: "#eef2ff",
    defaultBadge: "POIN UTAMA",
    defaultLabel: "Kurang Tidur?",
  },
  question_mark: {
    accent: "#0284c7",
    bgTint: "#e0f2fe",
    defaultBadge: "PERTANYAAN",
    defaultLabel: "Kenapa Ya?",
  },
  brain_detox: {
    accent: "#7c3aed",
    bgTint: "#f5f3ff",
    defaultBadge: "FAKTA SAINS",
    defaultLabel: "Detoks Otak",
  },
  lightbulb: {
    accent: "#d97706",
    bgTint: "#fefce8",
    defaultBadge: "IDE KUNCI",
    defaultLabel: "Fakta Penting",
  },
  memory_board: {
    accent: "#0d9488",
    bgTint: "#f0fdfa",
    defaultBadge: "MEMORI",
    defaultLabel: "Simpan Memori",
  },
  board: {
    accent: "#2563eb",
    bgTint: "#eff6ff",
    defaultBadge: "CATATAN",
    defaultLabel: "Catatan",
  },
  arrow_right: {
    accent: "#0d9488",
    bgTint: "#ecfeff",
    defaultBadge: "PROSES",
    defaultLabel: "Proses Otak",
  },
  battery_charge: {
    accent: "#16a34a",
    bgTint: "#f0fdf4",
    defaultBadge: "ENERGI",
    defaultLabel: "Isi Ulang Energi",
  },
  sun: {
    accent: "#eab308",
    bgTint: "#fefce8",
    defaultBadge: "SEGAR",
    defaultLabel: "Energi Baru",
  },
  sparkle_burst: {
    accent: "#ea580c",
    bgTint: "#fff7ed",
    defaultBadge: "KESIMPULAN",
    defaultLabel: "Tidur Cukup!",
  },
  exclamation: {
    accent: "#dc2626",
    bgTint: "#fef2f2",
    defaultBadge: "PENTING",
    defaultLabel: "Penting!",
  },
  laptop: {
    accent: "#334155",
    bgTint: "#f1f5f9",
    defaultBadge: "AKTIVITAS",
    defaultLabel: "Begadang",
  },
  doorway_effect: {
    accent: "#b45309",
    bgTint: "#fef3c7",
    defaultBadge: "POIN #1 · DIAGNOSIS",
    defaultLabel: "Doorway Effect",
  },
  experiment_stats: {
    accent: "#dc2626",
    bgTint: "#fef2f2",
    defaultBadge: "POIN #3 · BUKTI",
    defaultLabel: "3x Lebih Sering Lupa",
  },
  doorway_mission: {
    accent: "#d97706",
    bgTint: "#fef3c7",
    defaultBadge: "MISI #001 · TUJUAN",
    defaultLabel: "Jalan ke Dapur",
  },
  brain_archive: {
    accent: "#0d9488",
    bgTint: "#f0fdfa",
    defaultBadge: "POIN #2 · PROSES",
    defaultLabel: "Otak Merapikan Arsip",
  },
  case_closed_tip: {
    accent: "#16a34a",
    bgTint: "#f0fdf4",
    defaultBadge: "KESIMPULAN",
    defaultLabel: "Kasus Ditutup!",
  },
  kitchen_mug: {
    accent: "#ea580c",
    bgTint: "#fff7ed",
    defaultBadge: "TUJUAN",
    defaultLabel: "Ke Dapur!",
  },
  door_threshold: {
    accent: "#b45309",
    bgTint: "#fef3c7",
    defaultBadge: "AMBANG",
    defaultLabel: "Batas Bab",
  },
  case_folder: {
    accent: "#ca8a04",
    bgTint: "#fefce8",
    defaultBadge: "ARSIP",
    defaultLabel: "Arsipkan!",
  },
  clipboard_lab: {
    accent: "#0284c7",
    bgTint: "#e0f2fe",
    defaultBadge: "RISET",
    defaultLabel: "Eksperimen",
  },
  megaphone_tip: {
    accent: "#2563eb",
    bgTint: "#eff6ff",
    defaultBadge: "TIPS",
    defaultLabel: "Ucapkan!",
  },
  closed_stamp: {
    accent: "#dc2626",
    bgTint: "#fef2f2",
    defaultBadge: "SELESAI",
    defaultLabel: "Kasus Ditutup",
  },
  clock_3am_case: {
    accent: "#dc2626",
    bgTint: "#fef2f2",
    defaultBadge: "KASUS #002 · 03:00",
    defaultLabel: "Terbangun Jam 3 Pagi",
  },
  sleep_cycle_wave: {
    accent: "#0284c7",
    bgTint: "#e0f2fe",
    defaultBadge: "POIN #1 · SIKLUS",
    defaultLabel: "Siklus Tidur 90 Menit",
  },
  hormone_seesaw: {
    accent: "#d97706",
    bgTint: "#fef3c7",
    defaultBadge: "POIN #2 · HORMON",
    defaultLabel: "Saklar Otak Menyala",
  },
  brain_bias_3am: {
    accent: "#7c3aed",
    bgTint: "#f5f3ff",
    defaultBadge: "RISET · GREG MURRAY",
    defaultLabel: "Otak Logis Setengah Padam",
  },
  phone_glare_trap: {
    accent: "#0284c7",
    bgTint: "#e0f2fe",
    defaultBadge: "PERINGATAN",
    defaultLabel: "Jebakan Jam & Ponsel",
  },
  case_002_closed: {
    accent: "#16a34a",
    bgTint: "#f0fdf4",
    defaultBadge: "SOLUSI · 20 MENIT",
    defaultLabel: "Kasus #002 Ditutup!",
  },
  digital_clock_3am: {
    accent: "#dc2626",
    bgTint: "#fef2f2",
    defaultBadge: "WAKTU",
    defaultLabel: "03:00",
  },
  wave_meter: {
    accent: "#0284c7",
    bgTint: "#e0f2fe",
    defaultBadge: "SIKLUS",
    defaultLabel: "90 Menit",
  },
  cortisol_switch: {
    accent: "#d97706",
    bgTint: "#fef3c7",
    defaultBadge: "HORMON",
    defaultLabel: "Saklar On",
  },
  overthink_cloud: {
    accent: "#7c3aed",
    bgTint: "#f5f3ff",
    defaultBadge: "BIOLOGIS",
    defaultLabel: "Bias Malam",
  },
  phone_glare: {
    accent: "#0ea5e9",
    bgTint: "#e0f2fe",
    defaultBadge: "HINDARI",
    defaultLabel: "Cahaya Biru",
  },
  reading_lamp: {
    accent: "#16a34a",
    bgTint: "#f0fdf4",
    defaultBadge: "TIPS",
    defaultLabel: "Lampu Redup",
  },
  earworm_vinyl_case: {
    accent: "#eab308",
    bgTint: "#fefce8",
    defaultBadge: "KASUS #003",
    defaultLabel: "Lagu Nyangkut!",
  },
  yawn_contagion_case: {
    accent: "#f59e0b",
    bgTint: "#fefce8",
    defaultBadge: "KASUS #004",
    defaultLabel: "Menguap Menular!",
  },
};

export const IllustratedSvg: React.FC<{
  type: PropType;
  frame: number;
  fps: number;
  compact?: boolean;
  cueStage?: string;
  cueElapsedFrames?: number;
}> = ({ type, frame, fps, compact = false, cueStage, cueElapsedFrames = frame }) => {
  const bob = Math.sin(frame * 0.14) * 5;
  const pulse = 0.94 + 0.08 * Math.sin(frame * 0.22);

  switch (type) {
    case "sleepy_badge": {
      const zCycle = (frame % 48) / 48;
      const focusPct = Math.round(interpolate(frame, [0, 35, 70], [65, 22, 18], { extrapolateRight: "clamp" }));
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={150} cy={96} r={74} fill="#c7d2fe" opacity={0.55} />
          <circle cx={140} cy={88 + bob * 0.6} r={54} fill="#4f46e5" />
          <circle cx={162} cy={76 + bob * 0.6} r={46} fill="#eef2ff" />
          <g transform={`translate(178, ${102 + bob})`}>
            <ellipse cx={0} cy={0} rx={58} ry={40} fill="#ffffff" stroke="#4f46e5" strokeWidth={5} />
            <path d="M -26 -6 Q -18 2 -10 -6" stroke="#312e81" strokeWidth={4.5} strokeLinecap="round" fill="none" />
            <path d="M 10 -6 Q 18 2 26 -6" stroke="#312e81" strokeWidth={4.5} strokeLinecap="round" fill="none" />
            <path d="M -12 16 Q 0 10 12 16" stroke="#6366f1" strokeWidth={4} strokeLinecap="round" fill="none" />
          </g>
          <g fontFamily="system-ui, sans-serif" fontWeight={900} fill="#4338ca">
            <text x={246} y={76 - zCycle * 26} fontSize={32} opacity={1 - zCycle * 0.6}>Z</text>
            <text x={274} y={54 - ((zCycle + 0.35) % 1) * 24} fontSize={24} opacity={0.9 - ((zCycle + 0.35) % 1) * 0.6}>z</text>
            <text x={294} y={36 - ((zCycle + 0.7) % 1) * 20} fontSize={18} opacity={0.85 - ((zCycle + 0.7) % 1) * 0.6}>z</text>
          </g>
          {!compact && (
            <g transform="translate(65, 162)">
              <rect x={0} y={0} width={230} height={28} rx={14} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={2.5} />
              <rect x={4} y={4} width={Math.max(24, (222 * focusPct) / 100)} height={20} rx={10} fill="#ef4444" />
              <text x={115} y={19} textAnchor="middle" fontSize={14} fontWeight={800} fontFamily="system-ui, sans-serif" fill="#1e293b">
                FOKUS: {focusPct}%
              </text>
            </g>
          )}
        </svg>
      );
    }

    case "question_mark": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={74 * pulse} fill="#bae6fd" opacity={0.6} />
          <circle cx={120} cy={100} r={58} fill="#0284c7" stroke="#0369a1" strokeWidth={6} />
          <text
            x={120}
            y={128 + bob * 0.4}
            textAnchor="middle"
            fontSize={92}
            fontWeight={900}
            fontFamily="system-ui, sans-serif"
            fill="#ffffff"
          >
            ?
          </text>
        </svg>
      );
    }

    case "brain_detox": {
      const sweep = (frame * 1.4) % 120;
      const toxinFade = Math.max(0.15, 1 - (frame % 75) / 75);
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={180} cy={104} r={82 * pulse} fill="#ddd6fe" opacity={0.55} />
          <circle cx={180} cy={104} r={64} fill="#bae6fd" opacity={0.45} />
          <g transform={`translate(180, ${108 + bob * 0.5})`}>
            <path
              d="M -6 -48 C -46 -56 -72 -26 -68 4 C -74 26 -54 50 -24 46 C -12 52 -4 48 -4 36 L -4 -46 Z"
              fill="#f472b6"
              stroke="#7c3aed"
              strokeWidth={5}
            />
            <path
              d="M 6 -48 C 46 -56 72 -26 68 4 C 74 26 54 50 24 46 C 12 52 4 48 4 36 L 4 -46 Z"
              fill="#e879f9"
              stroke="#7c3aed"
              strokeWidth={5}
            />
            <path d="M -44 -16 Q -28 -26 -18 -10" stroke="#fdf4ff" strokeWidth={4.5} strokeLinecap="round" fill="none" />
            <path d="M -46 14 Q -28 24 -16 12" stroke="#fdf4ff" strokeWidth={4.5} strokeLinecap="round" fill="none" />
            <path d="M 44 -16 Q 28 -26 18 -10" stroke="#fdf4ff" strokeWidth={4.5} strokeLinecap="round" fill="none" />
            <path d="M 46 14 Q 28 24 16 12" stroke="#fdf4ff" strokeWidth={4.5} strokeLinecap="round" fill="none" />
          </g>
          {[
            { cx: 110, base: 165, r: 13 },
            { cx: 155, base: 175, r: 10 },
            { cx: 215, base: 172, r: 14 },
            { cx: 256, base: 162, r: 11 },
          ].map((b, i) => (
            <g key={i}>
              <circle
                cx={b.cx + Math.sin(frame * 0.1 + i) * 6}
                cy={b.base - ((sweep + i * 28) % 130)}
                r={b.r}
                fill="#22d3ee"
                stroke="#0891b2"
                strokeWidth={3}
                opacity={0.85}
              />
              <circle
                cx={b.cx + Math.sin(frame * 0.1 + i) * 6 - 3}
                cy={b.base - ((sweep + i * 28) % 130) - 3}
                r={b.r * 0.3}
                fill="#ffffff"
              />
            </g>
          ))}
          <circle cx={90} cy={72} r={9 * toxinFade} fill="#64748b" opacity={toxinFade} />
          <circle cx={275} cy={130} r={8 * toxinFade} fill="#64748b" opacity={toxinFade} />
          <path d="M 88 38 L 93 50 L 105 55 L 93 60 L 88 72 L 83 60 L 71 55 L 83 50 Z" fill="#facc15" transform={`scale(${pulse})`} style={{ transformOrigin: "88px 55px" }} />
          <path d="M 272 44 L 276 54 L 286 58 L 276 62 L 272 72 L 268 62 L 258 58 L 268 54 Z" fill="#facc15" transform={`scale(${pulse})`} style={{ transformOrigin: "272px 58px" }} />
        </svg>
      );
    }

    case "lightbulb": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={90} r={72 * pulse} fill="#fef08a" opacity={0.75} />
          <g stroke="#b45309" strokeWidth={6} strokeLinecap="round" fill="none">
            <path
              d="M 120 34 C 84 34 66 60 66 88 C 66 110 80 124 90 138 L 150 138 C 160 124 174 110 174 88 C 174 60 156 34 120 34 Z"
              fill="#fde047"
            />
            <path d="M 102 92 Q 120 72 138 92" stroke="#d97706" strokeWidth={5} />
            <rect x={92} y={142} width={56} height={14} rx={6} fill="#cbd5e1" stroke="#475569" strokeWidth={4} />
            <rect x={98} y={160} width={44} height={12} rx={6} fill="#94a3b8" stroke="#475569" strokeWidth={4} />
            <line x1={120} y1={10} x2={120} y2={24} stroke="#f59e0b" />
            <line x1={48} y1={42} x2={60} y2={52} stroke="#f59e0b" />
            <line x1={192} y1={42} x2={180} y2={52} stroke="#f59e0b" />
            <line x1={34} y1={90} x2={50} y2={90} stroke="#f59e0b" />
            <line x1={206} y1={90} x2={190} y2={90} stroke="#f59e0b" />
          </g>
        </svg>
      );
    }

    case "memory_board": {
      const cardPop = (delay: number) =>
        spring({
          frame: Math.max(0, frame - delay),
          fps,
          config: { damping: 12, stiffness: 200, mass: 0.6 },
        });
      const notes = [
        { x: 46, y: 36, color: "#fef08a", border: "#eab308", delay: 0 },
        { x: 146, y: 28, color: "#bae6fd", border: "#0284c7", delay: 6 },
        { x: 46, y: 116, color: "#fbcfe8", border: "#ec4899", delay: 12 },
        { x: 146, y: 112, color: "#bbf7d0", border: "#16a34a", delay: 18 },
      ];
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <rect x={24} y={14} width={312} height={182} rx={22} fill="#ccfbf1" stroke="#0d9488" strokeWidth={6} />
          {notes.map((n, i) => {
            const s = cardPop(n.delay);
            return (
              <g
                key={i}
                transform={`translate(${n.x + 40}, ${n.y + 32}) scale(${s}) translate(${-(n.x + 40)}, ${-(n.y + 32)})`}
              >
                <rect x={n.x} y={n.y} width={82} height={62} rx={10} fill={n.color} stroke={n.border} strokeWidth={3.5} />
                <line x1={n.x + 12} y1={n.y + 22} x2={n.x + 68} y2={n.y + 22} stroke={n.border} strokeWidth={4} strokeLinecap="round" />
                <line x1={n.x + 12} y1={n.y + 36} x2={n.x + 54} y2={n.y + 36} stroke="#64748b" strokeWidth={4} strokeLinecap="round" />
                <circle cx={n.x + 68} cy={n.y + 46} r={9} fill="#10b981" />
                <polyline points={`${n.x + 63},${n.y + 46} ${n.x + 67},${n.y + 50} ${n.x + 73},${n.y + 42}`} fill="none" stroke="#ffffff" strokeWidth={2.5} strokeLinecap="round" />
              </g>
            );
          })}
          <g transform={`translate(244, ${82 + bob * 0.4})`}>
            <path d="M -8 24 L 16 24" stroke="#0f766e" strokeWidth={6} strokeLinecap="round" />
            <polyline points="8,14 20,24 8,34" fill="none" stroke="#0f766e" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            <rect x={24} y={-8} width={60} height={64} rx={14} fill="#0d9488" stroke="#115e59" strokeWidth={4} />
            <circle cx={54} cy={18} r={14} fill="#fef08a" />
            <rect x={36} y={38} width={36} height={8} rx={4} fill="#99f6e4" />
          </g>
        </svg>
      );
    }

    case "board": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <rect x={44} y={32} width={152} height={144} rx={18} fill="#eff6ff" stroke="#2563eb" strokeWidth={6} />
          <rect x={86} y={18} width={68} height={24} rx={8} fill="#1d4ed8" />
          <line x1={70} y1={74} x2={166} y2={74} stroke="#3b82f6" strokeWidth={8} strokeLinecap="round" />
          <line x1={70} y1={104} x2={150} y2={104} stroke="#60a5fa" strokeWidth={8} strokeLinecap="round" />
          <line x1={70} y1={134} x2={132} y2={134} stroke="#93c5fd" strokeWidth={8} strokeLinecap="round" />
          <circle cx={166} cy={136} r={18 * pulse} fill="#10b981" />
          <polyline points="157,136 164,143 176,129" fill="none" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }

    case "arrow_right": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={70} fill="#ccfbf1" />
          <path d={`M ${56 + bob * 0.5} 100 L ${166 + bob * 0.5} 100`} stroke="#0d9488" strokeWidth={16} strokeLinecap="round" />
          <polyline points={`${132 + bob * 0.5},64 ${174 + bob * 0.5},100 ${132 + bob * 0.5},136`} fill="none" stroke="#0d9488" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }

    case "battery_charge": {
      const chargeProgress = interpolate(frame, [0, 55], [0.22, 1.0], { extrapolateRight: "clamp" });
      const activeBars = Math.min(4, Math.max(1, Math.ceil(chargeProgress * 4)));
      const barColors = ["#ef4444", "#f59e0b", "#84cc16", "#22c55e"];
      const activeColor = barColors[activeBars - 1];
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={180} cy={105} r={84 * pulse} fill="#dcfce7" opacity={0.7} />
          <circle cx={180} cy={105} r={66} fill="#fef08a" opacity={0.45} />
          <rect x={76} y={56} width={194} height={98} rx={20} fill="#ffffff" stroke="#15803d" strokeWidth={7} />
          <rect x={270} y={84} width={18} height={42} rx={6} fill="#15803d" />
          {[0, 1, 2, 3].map((idx) => (
            <rect
              key={idx}
              x={92 + idx * 42}
              y={72}
              width={34}
              height={66}
              rx={8}
              fill={idx < activeBars ? activeColor : "#e2e8f0"}
            />
          ))}
          <polygon
            points="188,36 160,104 184,104 170,168 206,96 182,96"
            fill="#facc15"
            stroke="#ca8a04"
            strokeWidth={4}
            strokeLinejoin="round"
            transform={`scale(${pulse})`}
            style={{ transformOrigin: "182px 102px" }}
          />
          <g transform={`translate(48, ${54 + bob})`}>
            <circle cx={0} cy={0} r={16} fill="#f43f5e" />
            <line x1={-7} y1={0} x2={7} y2={0} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
            <line x1={0} y1={-7} x2={0} y2={7} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
          </g>
          <g transform={`translate(314, ${142 - bob})`}>
            <circle cx={0} cy={0} r={16} fill="#10b981" />
            <line x1={-7} y1={0} x2={7} y2={0} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
            <line x1={0} y1={-7} x2={0} y2={7} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
          </g>
        </svg>
      );
    }

    case "sun": {
      const spin = (frame * 1.2) % 360;
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={74 * pulse} fill="#fef08a" opacity={0.7} />
          <g transform={`translate(120, 100) rotate(${spin})`}>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((ang) => (
              <line
                key={ang}
                x1={0}
                y1={-52}
                x2={0}
                y2={-72}
                stroke="#f59e0b"
                strokeWidth={9}
                strokeLinecap="round"
                transform={`rotate(${ang})`}
              />
            ))}
          </g>
          <circle cx={120} cy={100} r={42} fill="#fde047" stroke="#eab308" strokeWidth={6} />
          <path d="M 105 94 Q 112 88 118 94" stroke="#92400e" strokeWidth={4} strokeLinecap="round" fill="none" />
          <path d="M 122 94 Q 128 88 135 94" stroke="#92400e" strokeWidth={4} strokeLinecap="round" fill="none" />
          <path d="M 108 108 Q 120 120 132 108" stroke="#92400e" strokeWidth={4.5} strokeLinecap="round" fill="none" />
        </svg>
      );
    }

    case "sparkle_burst": {
      const ringScale = 0.8 + ((frame % 36) / 36) * 0.45;
      const ringOp = 1 - (frame % 36) / 36;
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle
            cx={180}
            cy={105}
            r={72 * ringScale}
            fill="none"
            stroke="#fb923c"
            strokeWidth={5}
            opacity={ringOp * 0.65}
          />
          <circle cx={180} cy={105} r={66} fill="#fef3c7" stroke="#f59e0b" strokeWidth={5} />
          <polygon
            points="180,44 196,84 238,88 205,115 216,156 180,134 144,156 155,115 122,88 164,84"
            fill="#f97316"
            stroke="#c2410c"
            strokeWidth={5}
            strokeLinejoin="round"
            transform={`scale(${pulse})`}
            style={{ transformOrigin: "180px 105px" }}
          />
          <rect x={68} y={48 + bob} width={22} height={10} rx={5} fill="#ec4899" transform={`rotate(-25 79 ${53 + bob})`} />
          <rect x={270} y={56 - bob} width={22} height={10} rx={5} fill="#06b6d4" transform={`rotate(28 281 ${61 - bob})`} />
          <circle cx={86} cy={146 - bob} r={10} fill="#10b981" />
          <circle cx={278} cy={148 + bob} r={10} fill="#8b5cf6" />
          <path d="M 106 72 L 110 82 L 120 86 L 110 90 L 106 100 L 102 90 L 92 86 L 102 82 Z" fill="#eab308" />
          <path d="M 254 88 L 258 98 L 268 102 L 258 106 L 254 116 L 250 106 L 240 102 L 250 98 Z" fill="#ec4899" />
        </svg>
      );
    }

    case "exclamation": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={72 * pulse} fill="#fecaca" opacity={0.7} />
          <circle cx={120} cy={100} r={58} fill="#ef4444" stroke="#b91c1c" strokeWidth={6} />
          <rect x={111} y={58 + bob * 0.3} width={18} height={54} rx={9} fill="#ffffff" />
          <circle cx={120} cy={134 + bob * 0.3} r={11} fill="#ffffff" />
        </svg>
      );
    }

    case "doorway_effect": {
      if (cueStage === "healthy") {
        const shieldPop = spring({
          frame: cueElapsedFrames,
          fps,
          config: { damping: 12, stiffness: 210, mass: 0.65 },
        });
        return (
          <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
            <circle cx={180} cy={104} r={82 * pulse} fill="#bbf7d0" opacity={0.58} />
            <g transform={`translate(164, ${108 + bob * 0.4}) scale(${0.85 + shieldPop * 0.15})`}>
              <path
                d="M -6 -44 C -44 -52 -66 -24 -62 4 C -68 24 -50 46 -22 42 C -11 48 -4 44 -4 34 L -4 -42 Z"
                fill="#f472b6"
                stroke="#7c3aed"
                strokeWidth={5}
              />
              <path
                d="M 6 -44 C 44 -52 66 -24 62 4 C 68 24 50 46 22 42 C 11 48 4 44 4 34 L 4 -42 Z"
                fill="#e879f9"
                stroke="#7c3aed"
                strokeWidth={5}
              />
            </g>
            {/* Emerald Healthy Shield badge */}
            <g transform={`translate(242, ${108 + bob * 0.3}) scale(${shieldPop})`}>
              <path
                d="M 0 -46 L 38 -32 L 34 10 C 30 34 0 48 0 48 C 0 48 -30 34 -34 10 L -38 -32 Z"
                fill="#16a34a"
                stroke="#0f172a"
                strokeWidth={4.5}
                strokeLinejoin="round"
              />
              <polyline
                points="-14,2 -3,14 17,-10"
                fill="none"
                stroke="#ffffff"
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        );
      }

      const stepCycle = (frame % 64) / 64;
      const walkerX = interpolate(stepCycle, [0, 1], [108, 248]);
      const memOpacity = interpolate(stepCycle, [0, 0.45, 0.85, 1], [0.95, 0.9, 0.15, 0.1]);
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={180} cy={104} r={82 * pulse} fill="#fde68a" opacity={0.55} />
          <rect x={144} y={28} width={72} height={144} rx={8} fill="#fef9c3" stroke="#b45309" strokeWidth={5} />
          <polygon points="144,28 112,42 112,158 144,172" fill="#d97706" stroke="#78350f" strokeWidth={4} strokeLinejoin="round" />
          <circle cx={121} cy={102} r={4} fill="#fef08a" />
          <line x1={48} y1={172} x2={312} y2={172} stroke="#92400e" strokeWidth={5} strokeLinecap="round" />
          <g opacity={memOpacity} transform={`translate(76, ${64 + bob * 0.5})`}>
            <circle cx={0} cy={0} r={24} fill="#ffffff" stroke="#d97706" strokeWidth={3.5} />
            <text x={0} y={8} textAnchor="middle" fontSize={26} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#b45309">?</text>
          </g>
          <g transform={`translate(${walkerX}, 172)`}>
            <circle cx={0} cy={-74} r={12} fill="#0f172a" />
            <line x1={0} y1={-62} x2={0} y2={-28} stroke="#0f172a" strokeWidth={5} strokeLinecap="round" />
            <line x1={0} y1={-52} x2={14} y2={-36} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
            <line x1={0} y1={-52} x2={-12} y2={-38} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
            <line x1={0} y1={-28} x2={12} y2={0} stroke="#0f172a" strokeWidth={4.5} strokeLinecap="round" />
            <line x1={0} y1={-28} x2={-12} y2={0} stroke="#0f172a" strokeWidth={4.5} strokeLinecap="round" />
          </g>
          <g transform={`translate(282, ${68 - bob * 0.4})`}>
            <rect x={-22} y={-24} width={44} height={50} rx={8} fill="#ffffff" stroke="#0f172a" strokeWidth={3.5} />
            <line x1={-12} y1={-6} x2={12} y2={-6} stroke="#cbd5e1" strokeWidth={4} strokeLinecap="round" />
            <line x1={-12} y1={8} x2={8} y2={8} stroke="#cbd5e1" strokeWidth={4} strokeLinecap="round" />
          </g>
        </svg>
      );
    }

    case "experiment_stats": {
      if (cueStage === "research") {
        const popIn = spring({
          frame: cueElapsedFrames,
          fps,
          config: { damping: 14, stiffness: 180, mass: 0.7 },
        });
        return (
          <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
            <circle cx={180} cy={104} r={82 * pulse} fill="#e0f2fe" opacity={0.6} />
            {/* Left floor plan: Single room */}
            <g transform={`translate(96, 108) scale(${0.86 + popIn * 0.14})`}>
              <rect x={-54} y={-50} width={108} height={92} rx={12} fill="#ffffff" stroke="#0284c7" strokeWidth={4.5} />
              <line x1={-32} y1={0} x2={32} y2={0} stroke="#38bdf8" strokeWidth={5} strokeDasharray="7 5" strokeLinecap="round" />
              <circle cx={-34} cy={0} r={8} fill="#0284c7" />
              <circle cx={34} cy={0} r={8} fill="#10b981" />
              <text x={0} y={64} textAnchor="middle" fontSize={14} fontWeight={800} fontFamily="system-ui, sans-serif" fill="#0f172a">UJI A · 1 RUANG</text>
            </g>
            {/* Right floor plan: Through doorway */}
            <g transform={`translate(264, 108) scale(${0.86 + popIn * 0.14})`}>
              <rect x={-54} y={-50} width={50} height={92} rx={8} fill="#fffbeb" stroke="#d97706" strokeWidth={4.5} />
              <rect x={4} y={-50} width={50} height={92} rx={8} fill="#fef2f2" stroke="#dc2626" strokeWidth={4.5} />
              <rect x={-5} y={-20} width={10} height={40} rx={3} fill="#facc15" stroke="#0f172a" strokeWidth={2.5} />
              <line x1={-30} y1={0} x2={30} y2={0} stroke="#dc2626" strokeWidth={5} strokeLinecap="round" />
              <text x={0} y={64} textAnchor="middle" fontSize={14} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#991b1b">UJI B · PINTU</text>
            </g>
          </svg>
        );
      }

      const barGrowth =
        cueStage === "three_x"
          ? interpolate(cueElapsedFrames, [0, 18], [0.22, 1], { extrapolateRight: "clamp" })
          : cueStage === "compare"
            ? 1
            : interpolate(frame, [0, 34], [0.18, 1], { extrapolateRight: "clamp" });
      const h1 = Math.round(38 * Math.min(1, barGrowth * 1.4));
      const h3 = Math.round(114 * barGrowth);
      const isCompare = cueStage === "compare";
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle
            cx={isCompare ? 117 : 232}
            cy={isCompare ? 132 : 98}
            r={(isCompare ? 56 : 78) * pulse}
            fill={isCompare ? "#bae6fd" : "#fecaca"}
            opacity={0.6}
          />
          <line x1={54} y1={164} x2={306} y2={164} stroke="#334155" strokeWidth={5} strokeLinecap="round" />
          <rect
            x={88}
            y={164 - h1}
            width={58}
            height={h1}
            rx={8}
            fill={isCompare ? "#0284c7" : "#64748b"}
            stroke="#1e293b"
            strokeWidth={4}
          />
          <text x={117} y={154 - h1} textAnchor="middle" fontSize={20} fontWeight={900} fontFamily="system-ui, sans-serif" fill={isCompare ? "#0284c7" : "#475569"}>1×</text>
          <text x={117} y={188} textAnchor="middle" fontSize={14} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#0f172a">SAMA RUANG</text>
          <rect x={206} y={164 - h3} width={66} height={h3} rx={10} fill="#dc2626" stroke="#7f1d1d" strokeWidth={4.5} opacity={isCompare ? 0.85 : 1} />
          <g transform={`translate(239, ${142 - h3 + bob * 0.3})`}>
            <rect x={-26} y={-16} width={52} height={28} rx={10} fill="#facc15" stroke="#0f172a" strokeWidth={3} />
            <text x={0} y={5} textAnchor="middle" fontSize={20} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#0f172a">3×</text>
          </g>
          <text x={239} y={188} textAnchor="middle" fontSize={14} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#991b1b">LEWAT PINTU</text>
        </svg>
      );
    }

    case "doorway_mission": {
      const stage = cueStage ?? "mission";
      const isOpen = stage === "open_door" || stage === "blank";
      const isBlank = stage === "blank";
      const doorSwing =
        stage === "open_door"
          ? interpolate(cueElapsedFrames, [0, 12], [0.15, 1], { extrapolateRight: "clamp" })
          : isBlank
            ? 1
            : 0.05;
      const leafW = Math.max(12, 58 * Math.cos(doorSwing * 1.15));
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={180} cy={104} r={80 * pulse} fill={isBlank ? "#e2e8f0" : "#fde68a"} opacity={0.55} />
          <line x1={44} y1={174} x2={316} y2={174} stroke="#92400e" strokeWidth={5} strokeLinecap="round" />
          {/* Doorway frame */}
          <rect x={152} y={32} width={58} height={142} rx={6} fill={isOpen ? "#fef9c3" : "#cbd5e1"} stroke="#78350f" strokeWidth={5} />
          <polygon
            points={`152,32 ${152 + leafW},${32 + doorSwing * 10} ${152 + leafW},${174 + doorSwing * 2} 152,174`}
            fill="#d97706"
            stroke="#78350f"
            strokeWidth={4}
          />
          <circle cx={152 + leafW - 10} cy={104} r={4} fill="#facc15" />
          {/* Thought bubble: Mug mission -> ? blank */}
          <g transform={`translate(88, ${72 + bob * 0.4})`}>
            <circle
              cx={0}
              cy={0}
              r={34}
              fill="#ffffff"
              stroke={isBlank ? "#dc2626" : "#d97706"}
              strokeWidth={4}
              strokeDasharray={isBlank ? "7 5" : undefined}
            />
            {isBlank ? (
              <text x={0} y={13} textAnchor="middle" fontSize={40} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#dc2626">?</text>
            ) : (
              <g transform="translate(-12, -10)">
                <rect x={0} y={2} width={22} height={22} rx={4} fill="#f43f5e" stroke="#0f172a" strokeWidth={3} />
                <path d="M 22 6 Q 30 12 22 18" fill="none" stroke="#0f172a" strokeWidth={3} />
                <path d="M 10 -8 Q 14 -3 10 0" fill="none" stroke="#f59e0b" strokeWidth={3} strokeLinecap="round" />
              </g>
            )}
          </g>
          {/* Destination kitchen mug on right */}
          <g opacity={isBlank ? 0.25 : 1} transform={`translate(274, ${142})`}>
            <rect x={-18} y={0} width={36} height={32} rx={6} fill="#0284c7" stroke="#0f172a" strokeWidth={3.5} />
            <path d="M 18 6 Q 28 14 18 22" fill="none" stroke="#0f172a" strokeWidth={3.5} />
            <text x={0} y={-14} textAnchor="middle" fontSize={14} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#b45309">DAPUR</text>
          </g>
        </svg>
      );
    }

    case "brain_archive": {
      const stage = cueStage ?? "chapter";
      const popIn = spring({
        frame: cueElapsedFrames,
        fps,
        config: { damping: 13, stiffness: 200, mass: 0.65 },
      });
      if (stage === "archive_old") {
        const slide = interpolate(popIn, [0, 1], [34, 0]);
        return (
          <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
            <circle cx={180} cy={104} r={80 * pulse} fill="#ccfbf1" opacity={0.55} />
            {/* Filing cabinet body */}
            <rect x={106} y={26} width={148} height={156} rx={14} fill="#334155" stroke="#0f172a" strokeWidth={5} />
            {/* Closing drawer */}
            <g transform={`translate(0, ${slide})`}>
              <rect x={122} y={42} width={116} height={54} rx={8} fill="#1e293b" stroke="#64748b" strokeWidth={3.5} />
              <rect x={130} y={32} width={100} height={22} rx={5} fill="#fde047" stroke="#0f172a" strokeWidth={3} />
              <text x={180} y={47} textAnchor="middle" fontSize={11} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#0f172a">RUANG LAMA</text>
            </g>
            {/* Brass Lock badge */}
            <g transform={`translate(180, ${138 + bob * 0.25}) scale(${popIn})`}>
              <rect x={-26} y={-12} width={52} height={36} rx={8} fill="#facc15" stroke="#0f172a" strokeWidth={4} />
              <path d="M -14 -12 L -14 -24 A 14 14 0 0 1 14 -24 L 14 -12" fill="none" stroke="#0f172a" strokeWidth={5} />
              <circle cx={0} cy={6} r={5} fill="#0f172a" />
            </g>
          </svg>
        );
      }
      if (stage === "new_file") {
        return (
          <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
            <circle cx={180} cy={104} r={84 * pulse} fill="#fef08a" opacity={0.62} />
            <g transform={`translate(180, ${108 + bob * 0.3}) scale(${0.8 + popIn * 0.2})`}>
              <path d="M -86 -52 L -20 -52 L -4 -34 L 86 -34 L 86 64 L -86 64 Z" fill="#f59e0b" stroke="#0f172a" strokeWidth={5} strokeLinejoin="round" />
              <rect x={-72} y={-18} width={144} height={74} rx={8} fill="#ffffff" stroke="#0f172a" strokeWidth={4} />
              <text x={0} y={14} textAnchor="middle" fontSize={17} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#0f172a">[ KOSONG ]</text>
              <line x1={-46} y1={34} x2={46} y2={34} stroke="#cbd5e1" strokeWidth={5} strokeDasharray="8 6" strokeLinecap="round" />
            </g>
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={180} cy={104} r={80 * pulse} fill="#ccfbf1" opacity={0.55} />
          <rect x={44} y={44} width={98} height={116} rx={12} fill="#e2e8f0" stroke="#475569" strokeWidth={4.5} />
          <text x={93} y={96} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#334155">BAB 1</text>
          <text x={93} y={120} textAnchor="middle" fontSize={13} fontWeight={700} fontFamily="system-ui, sans-serif" fill="#64748b">Ruang Lama</text>
          {/* Center glowing threshold */}
          <rect x={162} y={32} width={36} height={140} rx={6} fill="#fef08a" stroke="#b45309" strokeWidth={4.5} />
          <path d={`M 145 102 L 214 102`} stroke="#0f172a" strokeWidth={6} strokeLinecap="round" />
          <polyline points="204,90 218,102 204,114" fill="none" stroke="#0f172a" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
          <rect x={218} y={44} width={98} height={116} rx={12} fill="#fef9c3" stroke="#ca8a04" strokeWidth={5} />
          <text x={267} y={96} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#0f172a">BAB 2</text>
          <text x={267} y={120} textAnchor="middle" fontSize={13} fontWeight={800} fontFamily="system-ui, sans-serif" fill="#b45309">Ruang Baru</text>
        </svg>
      );
    }

    case "case_closed_tip": {
      const stage = cueStage ?? "organize";
      const popIn = spring({
        frame: cueElapsedFrames,
        fps,
        config: { damping: 11, stiffness: 240, mass: 0.6 },
      });
      if (stage === "closed") {
        return (
          <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
            <circle cx={180} cy={104} r={86 * pulse} fill="#fef08a" opacity={0.62} />
            <g transform={`translate(180, 104) rotate(-8) scale(${1.32 - popIn * 0.32})`}>
              <rect x={-138} y={-44} width={276} height={88} rx={14} fill="#dc2626" stroke="#0f172a" strokeWidth={6} />
              <rect x={-128} y={-34} width={256} height={68} rx={8} fill="none" stroke="#fef08a" strokeWidth={3.5} strokeDasharray="8 5" />
              <text x={0} y={10} textAnchor="middle" fontSize={25} fontWeight={900} fontFamily="system-ui, sans-serif" fill="#ffffff" letterSpacing="1">
                KASUS DITUTUP!
              </text>
            </g>
          </svg>
        );
      }
      if (stage === "vocal_tip") {
        const wave = ((frame * 0.08) % 1);
        return (
          <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
            <circle cx={180} cy={104} r={82 * pulse} fill="#dbeafe" opacity={0.65} />
            {/* Soundwave megaphone icon on left */}
            <g transform={`translate(88, ${108 + bob * 0.3})`}>
              <polygon points="-24,-10 14,-28 14,28 -24,10" fill="#2563eb" stroke="#0f172a" strokeWidth={4} strokeLinejoin="round" />
              <rect x={-32} y={8} width={12} height={24} rx={4} fill="#0f172a" />
              {[1, 2].map((ri) => (
                <path
                  key={ri}
                  d={`M ${24 + ri * 14} -22 Q ${38 + ri * 14} 0 ${24 + ri * 14} 22`}
                  fill="none"
                  stroke="#facc15"
                  strokeWidth={5}
                  strokeLinecap="round"
                  opacity={1 - ((wave + ri * 0.3) % 1) * 0.7}
                />
              ))}
            </g>
            {/* Doorway */}
            <rect x={166} y={36} width={54} height={134} rx={8} fill="#fef9c3" stroke="#b45309" strokeWidth={5} />
            {/* Glowing intact lightbulb memory crossing safely */}
            <g transform={`translate(274, ${102 + bob * 0.4})`}>
              <circle cx={0} cy={0} r={34 * pulse} fill="#fde047" stroke="#b45309" strokeWidth={4.5} />
              <polyline points="-12,2 -2,12 16,-10" fill="none" stroke="#15803d" strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={180} cy={104} r={80 * pulse} fill="#dcfce7" opacity={0.65} />
          <line x1={62} y1={164} x2={298} y2={164} stroke="#15803d" strokeWidth={6} strokeLinecap="round" />
          {[
            { x: 96, color: "#f59e0b" },
            { x: 148, color: "#3b82f6" },
            { x: 200, color: "#10b981" },
            { x: 252, color: "#ec4899" },
          ].map((f, fi) => (
            <g key={fi} transform={`translate(${f.x}, ${112 + Math.sin(frame * 0.14 + fi) * 4})`}>
              <rect x={-18} y={-46} width={36} height={96} rx={7} fill={f.color} stroke="#0f172a" strokeWidth={4} />
              <rect x={-10} y={-28} width={20} height={18} rx={3} fill="#ffffff" />
            </g>
          ))}
        </svg>
      );
    }

    case "kitchen_mug": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={104} r={70 * pulse} fill="#fed7aa" opacity={0.65} />
          <rect x={72} y={72} width={84} height={82} rx={14} fill="#f43f5e" stroke="#0f172a" strokeWidth={6} />
          <path d="M 156 88 Q 186 108 156 132" fill="none" stroke="#0f172a" strokeWidth={7} strokeLinecap="round" />
          <path d={`M 98 ${54 + bob * 0.4} Q 108 40 98 26`} fill="none" stroke="#ea580c" strokeWidth={6} strokeLinecap="round" />
          <path d={`M 124 ${50 - bob * 0.3} Q 134 36 124 22`} fill="none" stroke="#f59e0b" strokeWidth={6} strokeLinecap="round" />
        </svg>
      );
    }

    case "door_threshold": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={72 * pulse} fill="#fde68a" opacity={0.6} />
          <rect x={78} y={32} width={84} height={138} rx={8} fill="#fef9c3" stroke="#b45309" strokeWidth={6} />
          <polygon points="78,32 54,44 54,158 78,170" fill="#d97706" stroke="#78350f" strokeWidth={4.5} />
          <circle cx={63} cy={104} r={5} fill="#fef08a" />
        </svg>
      );
    }

    case "case_folder": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={104} r={70 * pulse} fill="#fef08a" opacity={0.65} />
          <path d="M 44 54 L 98 54 L 114 70 L 196 70 L 196 156 L 44 156 Z" fill="#f59e0b" stroke="#0f172a" strokeWidth={6} strokeLinejoin="round" />
          <rect x={58} y={84} width={124} height={58} rx={6} fill="#ffffff" stroke="#0f172a" strokeWidth={4} />
        </svg>
      );
    }

    case "clipboard_lab": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={72 * pulse} fill="#bae6fd" opacity={0.65} />
          <rect x={58} y={36} width={124} height={140} rx={14} fill="#ffffff" stroke="#0284c7" strokeWidth={6} />
          <rect x={92} y={24} width={56} height={22} rx={6} fill="#0f172a" />
          <line x1={80} y1={82} x2={160} y2={82} stroke="#0284c7" strokeWidth={7} strokeLinecap="round" />
          <line x1={80} y1={110} x2={146} y2={110} stroke="#64748b" strokeWidth={7} strokeLinecap="round" />
          <line x1={80} y1={138} x2={132} y2={138} stroke="#dc2626" strokeWidth={7} strokeLinecap="round" />
        </svg>
      );
    }

    case "megaphone_tip": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={72 * pulse} fill="#dbeafe" opacity={0.7} />
          <polygon points="56,88 134,52 134,148 56,112" fill="#2563eb" stroke="#0f172a" strokeWidth={6} strokeLinejoin="round" />
          <rect x={52} y={110} width={22} height={40} rx={6} fill="#0f172a" />
          <path d="M 154 74 Q 178 100 154 126" fill="none" stroke="#f59e0b" strokeWidth={8} strokeLinecap="round" />
          <path d="M 176 58 Q 208 100 176 142" fill="none" stroke="#eab308" strokeWidth={8} strokeLinecap="round" />
        </svg>
      );
    }

    case "closed_stamp": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={72 * pulse} fill="#fecaca" opacity={0.7} />
          <circle cx={120} cy={100} r={58} fill="#16a34a" stroke="#0f172a" strokeWidth={6} />
          <polyline points="90,102 112,124 154,78" fill="none" stroke="#ffffff" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }

    case "clock_3am_case": {
      const st = cueStage ?? "clock_blink";
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={180} cy={105} r={88 * pulse} fill={st === "no_ghost" ? "#fee2e2" : "#e0e7ff"} opacity={0.55} />
          {st === "no_ghost" ? (
            <g>
              {/* Crossed-out ghost myth vs detective lens */}
              <path d="M 145 148 L 145 92 C 145 64 215 64 215 92 L 215 148 L 198 136 L 180 148 L 162 136 Z" fill="#cbd5e1" stroke="#475569" strokeWidth={5} strokeLinejoin="round" />
              <circle cx={168} cy={95} r={5} fill="#0f172a" />
              <circle cx={192} cy={95} r={5} fill="#0f172a" />
              <circle cx={180} cy={105} r={58} fill="none" stroke="#dc2626" strokeWidth={10} />
              <line x1={138} y1={147} x2={222} y2={63} stroke="#dc2626" strokeWidth={11} strokeLinecap="round" />
            </g>
          ) : st === "brain_culprit" || st === "reveal" ? (
            <g>
              {/* Glowing 03:00 clock + suspect brain silhouette */}
              <rect x={42} y={56} width={132} height={74} rx={14} fill="#0f172a" stroke="#eab308" strokeWidth={5} />
              <text x={108} y={104} textAnchor="middle" fontSize={36} fontWeight={900} fontFamily="monospace" fill="#ef4444">03:00</text>
              <path d="M 184 94 L 216 94" stroke="#d97706" strokeWidth={6} strokeLinecap="round" strokeDasharray="6 6" />
              <g transform={`translate(268, ${102 + bob * 0.4})`}>
                <path d="M -5 -38 C -36 -44 -56 -20 -52 4 C -56 22 -42 38 -18 36 C -8 40 -3 36 -3 28 L -3 -36 Z" fill="#f472b6" stroke="#7c3aed" strokeWidth={4.5} />
                <path d="M 5 -38 C 36 -44 56 -20 52 4 C 56 22 42 38 18 36 C 8 40 3 36 3 28 L 3 -36 Z" fill="#e879f9" stroke="#7c3aed" strokeWidth={4.5} />
                <circle cx={0} cy={-4} r={16} fill="#fef08a" stroke="#d97706" strokeWidth={3} />
                <text x={0} y={4} textAnchor="middle" fontSize={20} fontWeight={900} fill="#b45309">!</text>
              </g>
            </g>
          ) : (
            <g transform={`translate(0, ${bob * 0.35})`}>
              {/* Dramatic pulsing digital 03:00 nightstand clock */}
              <rect x={76} y={46} width={208} height={110} rx={20} fill="#0f172a" stroke="#ef4444" strokeWidth={6} />
              <rect x={92} y={62} width={176} height={78} rx={12} fill="#020617" />
              <text x={180} y={118} textAnchor="middle" fontSize={54} fontWeight={900} fontFamily="monospace" fill="#ef4444">03:00</text>
              <circle cx={96} cy={38} r={8} fill="#facc15" />
              <circle cx={264} cy={38} r={8} fill="#facc15" />
            </g>
          )}
        </svg>
      );
    }

    case "sleep_cycle_wave": {
      const st = cueStage ?? "cycle";
      const waveDrop = interpolate(cueElapsedFrames, [0, 22], [0, 1], { extrapolateRight: "clamp" });
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <rect x={26} y={24} width={308} height={156} rx={18} fill="#0f172a" stroke="#0284c7" strokeWidth={5} />
          {/* Threshold lines: TIDUR RINGAN vs DEEP SLEEP */}
          <line x1={46} y1={66} x2={316} y2={66} stroke="rgba(250, 204, 21, 0.45)" strokeWidth={2.5} strokeDasharray="6 6" />
          <line x1={46} y1={142} x2={316} y2={142} stroke="rgba(56, 189, 248, 0.35)" strokeWidth={2.5} strokeDasharray="6 6" />
          {/* Sleep architecture hypnogram curve */}
          <path
            d="M 48 68 C 72 68 82 146 112 146 C 142 146 154 74 180 74 C 206 74 218 122 240 122 C 262 122 272 56 306 56"
            fill="none"
            stroke="#38bdf8"
            strokeWidth={7}
            strokeLinecap="round"
          />
          {st === "deep" ? (
            <g>
              <circle cx={112} cy={146} r={14 * pulse} fill="#3b82f6" stroke="#ffffff" strokeWidth={3.5} />
              <rect x={60} y={154} width={118} height={24} rx={8} fill="#1d4ed8" />
              <text x={119} y={171} textAnchor="middle" fontSize={13} fontWeight={900} fill="#ffffff">DEEP SLEEP</text>
            </g>
          ) : st === "light_rem" ? (
            <g opacity={waveDrop}>
              <circle cx={292} cy={58} r={15 * pulse} fill="#ef4444" stroke="#facc15" strokeWidth={4} />
              <rect x={198} y={28} width={126} height={24} rx={8} fill="#dc2626" />
              <text x={261} y={45} textAnchor="middle" fontSize={12} fontWeight={900} fill="#ffffff">03:00 · RINGAN</text>
            </g>
          ) : (
            <g>
              <rect x={116} y={32} width={128} height={26} rx={9} fill="#0284c7" />
              <text x={180} y={50} textAnchor="middle" fontSize={14} fontWeight={900} fill="#ffffff">SIKLUS 90 MENIT</text>
            </g>
          )}
        </svg>
      );
    }

    case "hormone_seesaw": {
      const st = cueStage ?? "hormones";
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={180} cy={104} r={86 * pulse} fill={st === "switch_on" ? "#fef08a" : "#e0f2fe"} opacity={0.55} />
          {st === "drive" ? (
            <g>
              {/* Depleting sleep drive battery */}
              <rect x={95} y={62} width={160} height={82} rx={16} fill="#ffffff" stroke="#334155" strokeWidth={6} />
              <rect x={255} y={88} width={16} height={30} rx={5} fill="#334155" />
              <rect x={108} y={74} width={44} height={58} rx={8} fill="#f59e0b" />
              <text x={180} y={178} textAnchor="middle" fontSize={16} fontWeight={900} fill="#b45309">DORONGAN KANTUK MENIPIS</text>
            </g>
          ) : st === "switch_on" ? (
            <g>
              {/* Bright circuit breaker flipping to AWAKE */}
              <rect x={108} y={34} width={144} height={140} rx={20} fill="#0f172a" stroke="#facc15" strokeWidth={6} />
              <rect x={136} y={54} width={88} height={64} rx={10} fill="#dc2626" />
              <text x={180} y={96} textAnchor="middle" fontSize={26} fontWeight={900} fontFamily="monospace" fill="#ffffff">ON ⚡</text>
              <text x={180} y={154} textAnchor="middle" fontSize={16} fontWeight={900} fill="#facc15">SAKLAR MENYALA!</text>
            </g>
          ) : (
            <g>
              {/* Dual meter: Melatonin down vs Cortisol up */}
              <rect x={54} y={36} width={110} height={138} rx={14} fill="#1e1b4b" stroke="#6366f1" strokeWidth={5} />
              <rect x={86} y={108} width={46} height={46} rx={6} fill="#818cf8" />
              <text x={109} y={66} textAnchor="middle" fontSize={15} fontWeight={900} fill="#c7d2fe">MELATONIN</text>
              <text x={109} y={94} textAnchor="middle" fontSize={28} fontWeight={900} fill="#a5b4fc">↓</text>

              <rect x={196} y={36} width={110} height={138} rx={14} fill="#451a03" stroke="#f59e0b" strokeWidth={5} />
              <rect x={228} y={72} width={46} height={82} rx={6} fill="#facc15" />
              <text x={251} y={66} textAnchor="middle" fontSize={15} fontWeight={900} fill="#fef08a">KORTISOL</text>
              <text x={251} y={122} textAnchor="middle" fontSize={28} fontWeight={900} fill="#78350f">↑</text>
            </g>
          )}
        </svg>
      );
    }

    case "brain_bias_3am": {
      const st = cueStage ?? "prefrontal";
      const bloat = 1 + 0.14 * Math.sin(frame * 0.15);
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={180} cy={104} r={86 * pulse} fill="#ede9fe" opacity={0.55} />
          {st === "inflate" ? (
            <g>
              {/* Tiny pebble problem inflating into huge midnight monster cloud */}
              <circle cx={80} cy={126} r={22} fill="#94a3b8" stroke="#334155" strokeWidth={4} />
              <text x={80} y={132} textAnchor="middle" fontSize={13} fontWeight={900} fill="#ffffff">KECIL</text>
              <path d="M 116 116 L 156 104" stroke="#7c3aed" strokeWidth={6} strokeLinecap="round" />
              <polygon points="154,96 170,100 158,114" fill="#7c3aed" />
              <g transform={`translate(248, 102) scale(${bloat})`}>
                <ellipse cx={0} cy={0} rx={68} ry={48} fill="#7c3aed" stroke="#0f172a" strokeWidth={5} />
                <text x={0} y={8} textAnchor="middle" fontSize={22} fontWeight={900} fill="#fef08a">BENCANA?!</text>
              </g>
            </g>
          ) : (
            <g>
              {/* Brain with dimmed front logic area vs lit amygdala bias */}
              <g transform={`translate(180, ${102 + bob * 0.35})`}>
                <path d="M -8 -50 C -52 -58 -82 -24 -76 8 C -82 34 -58 56 -24 52 C -10 58 -2 54 -2 40 L -2 -48 Z" fill="#1e293b" stroke="#64748b" strokeWidth={5} />
                <path d="M 8 -50 C 52 -58 82 -24 76 8 C 82 34 58 56 24 52 C 10 58 2 54 2 40 L 2 -48 Z" fill="#f43f5e" stroke="#881337" strokeWidth={5} />
                <text x={-40} y={6} textAnchor="middle" fontSize={14} fontWeight={900} fill="#94a3b8">LOGIKA</text>
                <text x={-40} y={24} textAnchor="middle" fontSize={12} fontWeight={900} fill="#64748b">PADAM</text>
                <text x={40} y={6} textAnchor="middle" fontSize={14} fontWeight={900} fill="#ffffff">CEMAS</text>
                <text x={40} y={24} textAnchor="middle" fontSize={12} fontWeight={900} fill="#fef08a">AKTIF!</text>
              </g>
              <rect x={68} y={168} width={224} height={24} rx={8} fill="#7c3aed" />
              <text x={180} y={185} textAnchor="middle" fontSize={13} fontWeight={900} fill="#ffffff">RISET PROF. GREG MURRAY</text>
            </g>
          )}
        </svg>
      );
    }

    case "phone_glare_trap": {
      const st = cueStage ?? "blue_beam";
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={180} cy={104} r={86 * pulse} fill={st === "awake_alarm" ? "#fee2e2" : "#bae6fd"} opacity={0.6} />
          {/* Smartphone emitting harsh blue beams */}
          <g transform="translate(86, 42)">
            <rect x={0} y={0} width={76} height={126} rx={14} fill="#0f172a" stroke="#0284c7" strokeWidth={5} />
            <rect x={8} y={12} width={60} height={96} rx={8} fill="#7dd3fc" />
            <text x={38} y={56} textAnchor="middle" fontSize={19} fontWeight={900} fontFamily="monospace" fill="#0c4a6e">03:04</text>
            <circle cx={38} cy={117} r={4} fill="#64748b" />
          </g>
          {/* Blue glare rays */}
          <polygon points="164,66 254,44 254,154 164,126" fill="rgba(56, 189, 248, 0.48)" />
          {st === "awake_alarm" ? (
            <g transform={`translate(264, ${102 + bob * 0.4})`}>
              <circle cx={0} cy={0} r={48} fill="#dc2626" stroke="#0f172a" strokeWidth={5} />
              <text x={0} y={-4} textAnchor="middle" fontSize={18} fontWeight={900} fill="#ffffff">BANGUN</text>
              <text x={0} y={18} textAnchor="middle" fontSize={18} fontWeight={900} fill="#fef08a">TOTAL!</text>
            </g>
          ) : (
            <g transform="translate(264, 102)">
              <ellipse cx={0} cy={0} rx={44} ry={28} fill="#ffffff" stroke="#0284c7" strokeWidth={5} />
              <circle cx={0} cy={0} r={14} fill="#0ea5e9" />
              <circle cx={4} cy={-4} r={5} fill="#ffffff" />
            </g>
          )}
        </svg>
      );
    }

    case "case_002_closed": {
      const st = cueStage ?? "twenty_min";
      const stampScale = spring({
        frame: Math.max(0, cueElapsedFrames),
        fps,
        config: { damping: 10, stiffness: 260, mass: 0.6 },
      });
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={180} cy={104} r={86 * pulse} fill="#dcfce7" opacity={0.6} />
          {st === "calm_eyes" ? (
            <g>
              <circle cx={180} cy={98} r={58} fill="#fef9c3" stroke="#16a34a" strokeWidth={6} />
              <path d="M 146 94 Q 158 106 170 94" stroke="#0f172a" strokeWidth={5} strokeLinecap="round" fill="none" />
              <path d="M 190 94 Q 202 106 214 94" stroke="#0f172a" strokeWidth={5} strokeLinecap="round" fill="none" />
              <path d="M 164 118 Q 180 128 196 118" stroke="#16a34a" strokeWidth={4.5} strokeLinecap="round" fill="none" />
              <text x={180} y={178} textAnchor="middle" fontSize={15} fontWeight={900} fill="#15803d">TENANG · PEJAMKAN MATA</text>
            </g>
          ) : st === "closed" ? (
            <g>
              <g opacity={0.38} transform="translate(0, 6)">
                <polygon points="88,82 180,96 180,150 88,136" fill="#fef3c7" stroke="#b45309" strokeWidth={4} />
                <polygon points="180,96 272,82 272,136 180,150" fill="#fffbeb" stroke="#b45309" strokeWidth={4} />
              </g>
              <g transform={`translate(180, 102) rotate(-10) scale(${0.65 + stampScale * 0.35})`}>
                <rect x={-136} y={-40} width={272} height={80} rx={12} fill="rgba(220, 38, 38, 0.14)" stroke="#dc2626" strokeWidth={7} />
                <text x={0} y={12} textAnchor="middle" fontSize={28} fontWeight={900} fontFamily="ui-monospace, monospace" fill="#dc2626">
                  KASUS DITUTUP!
                </text>
              </g>
            </g>
          ) : (
            <g>
              {/* 20-minute timer badge + open dim book */}
              <rect x={60} y={40} width={104} height={116} rx={16} fill="#ffffff" stroke="#16a34a" strokeWidth={5} />
              <text x={112} y={96} textAnchor="middle" fontSize={36} fontWeight={900} fill="#15803d">20m</text>
              <text x={112} y={126} textAnchor="middle" fontSize={13} fontWeight={900} fill="#334155">PINDAH</text>
              <g transform="translate(238, 104)">
                <polygon points="-58,-28 0,-14 0,44 -58,30" fill="#fef3c7" stroke="#d97706" strokeWidth={4.5} strokeLinejoin="round" />
                <polygon points="0,-14 58,-28 58,30 0,44" fill="#fffbeb" stroke="#d97706" strokeWidth={4.5} strokeLinejoin="round" />
                <circle cx={0} cy={-50} r={14} fill="#fde047" opacity={0.8} />
              </g>
            </g>
          )}
        </svg>
      );
    }

    case "digital_clock_3am": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={70 * pulse} fill="#fecaca" opacity={0.65} />
          <rect x={40} y={62} width={160} height={76} rx={14} fill="#0f172a" stroke="#ef4444" strokeWidth={6} />
          <text x={120} y={114} textAnchor="middle" fontSize={42} fontWeight={900} fontFamily="monospace" fill="#ef4444">03:00</text>
        </svg>
      );
    }

    case "wave_meter": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={70 * pulse} fill="#bae6fd" opacity={0.7} />
          <rect x={44} y={50} width={152} height={100} rx={14} fill="#0f172a" stroke="#0284c7" strokeWidth={6} />
          <path d="M 60 100 Q 82 62 104 100 T 148 100 T 182 82" fill="none" stroke="#38bdf8" strokeWidth={8} strokeLinecap="round" />
        </svg>
      );
    }

    case "cortisol_switch": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={72 * pulse} fill="#fef08a" opacity={0.75} />
          <rect x={68} y={42} width={104} height={116} rx={14} fill="#0f172a" stroke="#d97706" strokeWidth={6} />
          <rect x={86} y={64} width={68} height={44} rx={8} fill="#ef4444" />
          <text x={120} y={96} textAnchor="middle" fontSize={24} fontWeight={900} fill="#ffffff">ON</text>
          <polygon points="124,116 112,136 122,136 116,152 134,130 122,130" fill="#facc15" />
        </svg>
      );
    }

    case "overthink_cloud": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={70 * pulse} fill="#ddd6fe" opacity={0.7} />
          <ellipse cx={120} cy={98} rx={68} ry={42} fill="#7c3aed" stroke="#0f172a" strokeWidth={6} />
          <circle cx={80} cy={146} r={12} fill="#7c3aed" stroke="#0f172a" strokeWidth={4} />
          <text x={120} y={110} textAnchor="middle" fontSize={36} fontWeight={900} fill="#fef08a">?!</text>
        </svg>
      );
    }

    case "phone_glare": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={72 * pulse} fill="#bae6fd" opacity={0.75} />
          <rect x={82} y={36} width={76} height={128} rx={14} fill="#0f172a" stroke="#0284c7" strokeWidth={6} />
          <rect x={92} y={48} width={56} height={96} rx={6} fill="#38bdf8" />
          <text x={120} y={102} textAnchor="middle" fontSize={18} fontWeight={900} fontFamily="monospace" fill="#0c4a6e">03:04</text>
        </svg>
      );
    }

    case "reading_lamp": {
      return (
        <svg viewBox="0 0 240 200" style={{ width: "100%", height: "100%" }}>
          <circle cx={120} cy={100} r={72 * pulse} fill="#fef08a" opacity={0.75} />
          <polygon points="78,108 120,90 120,146 78,136" fill="#fef3c7" stroke="#0f172a" strokeWidth={5} strokeLinejoin="round" />
          <polygon points="120,90 162,108 162,136 120,146" fill="#fffbeb" stroke="#0f172a" strokeWidth={5} strokeLinejoin="round" />
          <circle cx={120} cy={58} r={18} fill="#fde047" stroke="#d97706" strokeWidth={4} />
        </svg>
      );
    }

    case "earworm_vinyl_case": {
      const spin = (frame * 5) % 360;
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={180} cy={105} r={88 * pulse} fill="#fef08a" opacity={0.42} />
          {/* Rotating black vinyl record */}
          <g transform={`translate(180, 105) rotate(${spin})`}>
            <circle cx={0} cy={0} r={72} fill="#0f172a" stroke="#facc15" strokeWidth={6} />
            <circle cx={0} cy={0} r={54} fill="none" stroke="rgba(148, 163, 184, 0.35)" strokeWidth={2.5} />
            <circle cx={0} cy={0} r={38} fill="none" stroke="rgba(148, 163, 184, 0.35)" strokeWidth={2.5} />
            <circle cx={0} cy={0} r={22} fill="#ef4444" stroke="#ffffff" strokeWidth={3} />
            <circle cx={0} cy={0} r={6} fill="#0f172a" />
          </g>
          {/* Floating musical notes orbiting */}
          <text x={72} y={76} fontSize={36} fontWeight={900} fill="#facc15" stroke="#0f172a" strokeWidth={1.5}>♪</text>
          <text x={264} y={66} fontSize={40} fontWeight={900} fill="#38bdf8" stroke="#0f172a" strokeWidth={1.5}>♫</text>
          <text x={274} y={162} fontSize={34} fontWeight={900} fill="#f43f5e" stroke="#0f172a" strokeWidth={1.5}>↻</text>
        </svg>
      );
    }

    case "yawn_contagion_case": {
      const waveOffset = Math.sin(frame * 0.2) * 4;
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <circle cx={180} cy={105} r={88 * pulse} fill="#fde047" opacity={0.35} />
          {/* Left Yawning Head */}
          <g transform="translate(88, 108)">
            <circle cx={0} cy={0} r={44} fill="#fffbeb" stroke="#0f172a" strokeWidth={5} />
            <path d="M -20 -12 Q -12 -5 -4 -12" stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" fill="none" />
            <path d="M 4 -12 Q 12 -5 20 -12" stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" fill="none" />
            <ellipse cx={6} cy={15} rx={12} ry={16} fill="#0f172a" />
            <ellipse cx={6} cy={22} rx={7} ry={5} fill="#ef4444" />
          </g>
          {/* Contagion Signal Waves */}
          <g transform={`translate(${180 + waveOffset}, 102)`} fill="none" strokeLinecap="round">
            <path d="M -28 -26 Q -14 0 -28 26" stroke="#ef4444" strokeWidth={6} />
            <path d="M -6 -36 Q 12 0 -6 36" stroke="#f59e0b" strokeWidth={6} />
            <path d="M 16 -44 Q 36 0 16 44" stroke="#38bdf8" strokeWidth={6} />
          </g>
          {/* Right Catching-Yawn Head */}
          <g transform="translate(272, 108)">
            <circle cx={0} cy={0} r={44} fill="#fef3c7" stroke="#dc2626" strokeWidth={5} />
            <path d="M -20 -12 Q -12 -5 -4 -12" stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" fill="none" />
            <path d="M 4 -12 Q 12 -5 20 -12" stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" fill="none" />
            <ellipse cx={-4} cy={15} rx={12} ry={16} fill="#0f172a" />
            <ellipse cx={-4} cy={22} rx={7} ry={5} fill="#ef4444" />
            <text x={24} y={-34} fontSize={26} fontWeight={900} fill="#dc2626">!</text>
          </g>
        </svg>
      );
    }

    case "laptop":
    default: {
      return (
        <svg viewBox="0 0 360 210" style={{ width: "100%", height: "100%" }}>
          <rect x={78} y={32} width={204} height={126} rx={16} fill="#334155" stroke="#0f172a" strokeWidth={6} />
          <rect x={94} y={48} width={172} height={94} rx={8} fill="#38bdf8" />
          <path d="M 52 162 L 308 162 L 292 184 L 68 184 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth={5} strokeLinejoin="round" />
          <circle cx={180} cy={95} r={22 * pulse} fill="#fef08a" />
        </svg>
      );
    }
  }
};

const HeroCardProp: React.FC<{
  item: SceneProp;
  index: number;
  width: number;
  height: number;
  isPortrait: boolean;
  cardOpacity: number;
  skinCfg: SkinConfig;
  sceneSec: number;
}> = ({ item, index, width, height, isPortrait, cardOpacity, skinCfg, sceneSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (cardOpacity <= 0.01) {
    return null;
  }

  let activeCue: { atSec: number; badge?: string; label?: string; subtitle?: string; stage?: string } | undefined;
  if (item.cues && item.cues.length > 0) {
    const sorted = [...item.cues].sort((a, b) => a.atSec - b.atSec);
    for (const cue of sorted) {
      if (sceneSec >= cue.atSec) {
        activeCue = cue;
      }
    }
  }
  const cueElapsedFrames = activeCue ? Math.max(0, frame - Math.round(activeCue.atSec * fps)) : frame;
  const cueKick =
    activeCue && activeCue.atSec > 0
      ? 1 + Math.sin(Math.min(1, cueElapsedFrames / 9) * Math.PI) * 0.032
      : 1;

  const pop = spring({
    frame: Math.max(0, frame - index * 4),
    fps,
    config: { damping: 14, stiffness: 190, mass: 0.7 },
  });
  const slideY = interpolate(pop, [0, 1], [28, 0]) - (1 - cardOpacity) * 32;
  const sheenProgress = ((frame - 6) % 90) / 28;
  const sheenLeftPct = sheenProgress >= 0 && sheenProgress <= 1 ? interpolate(sheenProgress, [0, 1], [-45, 135]) : -100;
  const theme = PROP_THEMES[item.type];
  const cardCfg = skinCfg.heroCard;
  const accent = item.accent_color || cardCfg.accentColorOverride || theme.accent;
  const borderColor = cardCfg.borderColorOverride || accent;
  const badgeBg = cardCfg.badgeBgOverride || accent;
  const badgeText = activeCue?.badge ?? item.badge ?? theme.defaultBadge;
  const title = activeCue?.label ?? item.label ?? theme.defaultLabel;
  const subtitleText = activeCue?.subtitle ?? item.subtitle;

  const cardWidth = isPortrait ? Math.round(width * 0.82) : Math.round(width * 0.28);
  const cardHeight = isPortrait ? Math.round(height * 0.345) : Math.round(height * 0.36);
  const borderRadius = isPortrait ? cardCfg.borderRadiusPortrait : cardCfg.borderRadiusLandscape;
  const borderWidth = isPortrait ? cardCfg.borderWidthPortrait : cardCfg.borderWidthLandscape;

  const tintGradient =
    cardCfg.styleMode === "evidence"
      ? `linear-gradient(180deg, rgba(253, 224, 71, 0.22) 0%, ${cardCfg.gradientBottomColor} 78%)`
      : cardCfg.styleMode === "glass"
        ? `linear-gradient(155deg, rgba(34, 211, 238, 0.16) 0%, ${cardCfg.gradientBottomColor} 72%)`
        : cardCfg.styleMode === "brutal"
          ? `linear-gradient(180deg, #ffffff 0%, ${cardCfg.gradientBottomColor} 88%)`
          : `linear-gradient(180deg, ${theme.bgTint} 0%, ${cardCfg.gradientBottomColor} 75%)`;

  const posStyle: React.CSSProperties = isPortrait
    ? {
        left: "50%",
        top: Math.round(height * 0.055),
        marginLeft: -cardWidth / 2,
      }
    : {
        left: Math.round(item.x * width - cardWidth / 2),
        top: Math.round(item.y * height - cardHeight / 2),
      };

  return (
    <div
      style={{
        position: "absolute",
        ...posStyle,
        width: cardWidth,
        height: cardHeight,
        opacity: cardOpacity,
        transform: `translateY(${slideY}px) scale(${(0.92 + pop * 0.08) * item.scale * cueKick})`,
        backgroundColor: cardCfg.surfaceColor,
        backdropFilter: cardCfg.backdropBlurPx > 0 ? `blur(${cardCfg.backdropBlurPx}px)` : undefined,
        borderRadius,
        border: `${borderWidth}px solid ${borderColor}`,
        boxShadow: cardCfg.boxShadow,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: isPortrait ? "18px 28px 22px" : "16px 20px 18px",
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: tintGradient,
          zIndex: 0,
        }}
      />

      {/* Evidence Card decor: dossier ruled lines, corner brackets, pushpin, and stamp */}
      {cardCfg.styleMode === "evidence" && (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage:
                "repeating-linear-gradient(180deg, transparent, transparent 27px, rgba(180, 83, 9, 0.08) 28px)",
              zIndex: 0,
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 8,
              left: "50%",
              transform: "translateX(-50%)",
              width: isPortrait ? 18 : 14,
              height: isPortrait ? 18 : 14,
              borderRadius: "50%",
              backgroundColor: "#dc2626",
              border: "2.5px solid #0f172a",
              boxShadow: "0 3px 5px rgba(15, 23, 42, 0.45)",
              zIndex: 3,
            }}
          />
          {[
            { top: 10, left: 10, borderTop: "3px solid #ca8a04", borderLeft: "3px solid #ca8a04" },
            { top: 10, right: 10, borderTop: "3px solid #ca8a04", borderRight: "3px solid #ca8a04" },
            { bottom: 10, left: 10, borderBottom: "3px solid #ca8a04", borderLeft: "3px solid #ca8a04" },
            { bottom: 10, right: 10, borderBottom: "3px solid #ca8a04", borderRight: "3px solid #ca8a04" },
          ].map((corner, idx) => (
            <div
              key={`corner-${idx}`}
              style={{
                position: "absolute",
                width: isPortrait ? 18 : 12,
                height: isPortrait ? 18 : 12,
                ...corner,
                zIndex: 2,
              }}
            />
          ))}
          {cardCfg.evidenceStampText ? (
            <div
              style={{
                position: "absolute",
                top: isPortrait ? 20 : 12,
                right: isPortrait ? 22 : 14,
                transform: "rotate(-11deg)",
                border: "2.5px solid rgba(185, 28, 28, 0.48)",
                color: "rgba(185, 28, 28, 0.58)",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                fontSize: isPortrait ? 15 : 11,
                fontWeight: 900,
                letterSpacing: "0.14em",
                padding: isPortrait ? "3px 10px" : "2px 6px",
                borderRadius: 4,
                zIndex: 2,
              }}
            >
              {cardCfg.evidenceStampText}
            </div>
          ) : null}
        </>
      )}

      {/* Glassmorphism decor: frosted diagonal shimmer + corner HUD ticks */}
      {cardCfg.styleMode === "glass" && (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(135deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 45%)",
              zIndex: 0,
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 12,
              left: 14,
              width: 14,
              height: 14,
              borderTop: "2px solid #22d3ee",
              borderLeft: "2px solid #22d3ee",
              opacity: 0.85,
              zIndex: 2,
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 12,
              right: 14,
              width: 14,
              height: 14,
              borderBottom: "2px solid #a855f7",
              borderRight: "2px solid #a855f7",
              opacity: 0.85,
              zIndex: 2,
            }}
          />
        </>
      )}

      {/* Glossy sheen sweep */}
      {cardCfg.sheenEnabled && sheenLeftPct > -60 && (
        <div
          style={{
            position: "absolute",
            top: "-20%",
            bottom: "-20%",
            left: `${sheenLeftPct}%`,
            width: "34%",
            transform: "skewX(-22deg)",
            background: `linear-gradient(90deg, rgba(255,255,255,0) 0%, ${cardCfg.sheenColor} 50%, rgba(255,255,255,0) 100%)`,
            zIndex: 2,
            pointerEvents: "none",
          }}
        />
      )}

      <div
        style={{
          position: "relative",
          zIndex: 1,
          backgroundColor: badgeBg,
          color: cardCfg.badgeTextColor,
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: isPortrait ? 20 : 14,
          fontWeight: 800,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          padding: isPortrait ? "7px 22px" : "4px 14px",
          borderRadius: cardCfg.badgeRadius,
          border: cardCfg.badgeBorder,
          boxShadow: cardCfg.styleMode === "brutal" ? "4px 4px 0px #000000" : undefined,
        }}
      >
        {badgeText}
      </div>

      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          flex: 1,
          minHeight: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: isPortrait ? "8px 0" : "4px 0",
        }}
      >
        <IllustratedSvg
          type={item.type}
          frame={frame}
          fps={fps}
          cueStage={activeCue?.stage}
          cueElapsedFrames={cueElapsedFrames}
        />
      </div>

      <div
        style={{
          position: "relative",
          zIndex: 1,
          textAlign: "center",
          width: "100%",
        }}
      >
        <div
          style={{
            fontFamily: "system-ui, -apple-system, sans-serif",
            fontSize: isPortrait ? 42 : 28,
            fontWeight: 900,
            color: cardCfg.titleColor,
            lineHeight: 1.12,
          }}
        >
          {title}
        </div>
        {subtitleText ? (
          <div
            style={{
              marginTop: isPortrait ? 6 : 4,
              fontFamily: "system-ui, -apple-system, sans-serif",
              fontSize: isPortrait ? 24 : 16,
              fontWeight: 700,
              color: cardCfg.subtitleColor,
              lineHeight: 1.25,
            }}
          >
            {subtitleText}
          </div>
        ) : null}
      </div>
    </div>
  );
};

const StagePropBadge: React.FC<{
  item: SceneProp;
  index: number;
  width: number;
  height: number;
  isPortrait: boolean;
  stagePropOpacity: number;
  skinCfg: SkinConfig;
  sceneSec: number;
}> = ({ item, index, width, height, isPortrait, stagePropOpacity, skinCfg, sceneSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (stagePropOpacity <= 0.01) {
    return null;
  }
  if (item.enterAtSec !== undefined && sceneSec < item.enterAtSec) {
    return null;
  }
  if (item.exitAtSec !== undefined && sceneSec > item.exitAtSec) {
    return null;
  }

  const exitFade =
    item.exitAtSec !== undefined && sceneSec > item.exitAtSec - 0.15
      ? Math.max(0, (item.exitAtSec - sceneSec) / 0.15)
      : 1;
  const enterDelayFrames =
    item.enterAtSec !== undefined ? Math.round(item.enterAtSec * fps) : index * 6;
  const pop = spring({
    frame: Math.max(0, frame - enterDelayFrames),
    fps,
    config: { damping: 12, stiffness: 200, mass: 0.6 },
  });
  const floatY = Math.sin(frame * 0.14 + index) * 6;
  const theme = PROP_THEMES[item.type];
  const propCfg = skinCfg.stageProp;
  const accent = item.accent_color || propCfg.borderColorOverride || theme.accent;
  const boxSize = isPortrait ? 168 : 145;

  return (
    <div
      style={{
        position: "absolute",
        left: item.x * width,
        top: item.y * height + floatY,
        width: boxSize,
        marginLeft: -boxSize / 2,
        marginTop: -boxSize / 2,
        opacity: stagePropOpacity * exitFade,
        transform: `scale(${pop * item.scale})`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "relative",
          width: boxSize,
          height: boxSize * 0.78,
          backgroundColor: propCfg.surfaceColor,
          backdropFilter: propCfg.backdropBlurPx > 0 ? `blur(${propCfg.backdropBlurPx}px)` : undefined,
          borderRadius: propCfg.borderRadius,
          border: `${propCfg.borderWidth}px solid ${accent}`,
          boxShadow: propCfg.boxShadow,
          padding: 10,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {skinCfg.heroCard.styleMode === "evidence" && (
          <div
            style={{
              position: "absolute",
              top: -7,
              left: "50%",
              transform: "translateX(-50%)",
              width: 14,
              height: 14,
              borderRadius: "50%",
              backgroundColor: "#dc2626",
              border: "2px solid #0f172a",
            }}
          />
        )}
        <IllustratedSvg type={item.type} frame={frame} fps={fps} compact />
      </div>
      {item.label ? (
        <span
          style={{
            marginTop: 8,
            fontFamily: "system-ui, sans-serif",
            fontSize: isPortrait ? 22 : 18,
            fontWeight: 800,
            color: propCfg.labelTextColor,
            backgroundColor: propCfg.labelBg,
            padding: "4px 14px",
            borderRadius: propCfg.labelRadius,
            border: `${propCfg.labelBorderWidth}px solid ${accent}`,
            boxShadow: skinCfg.heroCard.styleMode === "brutal" ? "4px 4px 0px #000000" : undefined,
            whiteSpace: "nowrap",
          }}
        >
          {item.label}
        </span>
      ) : null}
    </div>
  );
};

export const PropsLayer: React.FC<PropsLayerProps> = ({
  propsList,
  width,
  height,
  cardOpacity = 1,
  stagePropOpacity = 1,
  skin = "lidi",
  sceneSec = 0,
}) => {
  const isPortrait = height > width;
  const skinCfg = getSkinConfig(skin);
  let cardAssigned = false;

  return (
    <>
      {propsList.map((item, index) => {
        const shouldRenderAsCard =
          item.variant === "card" ||
          (item.variant !== "prop" && !cardAssigned && item.y < 0.48);

        if (shouldRenderAsCard) {
          cardAssigned = true;
          return (
            <HeroCardProp
              key={`${item.type}-card-${index}`}
              item={item}
              index={index}
              width={width}
              height={height}
              isPortrait={isPortrait}
              cardOpacity={cardOpacity}
              skinCfg={skinCfg}
              sceneSec={sceneSec}
            />
          );
        }

        return (
          <StagePropBadge
            key={`${item.type}-prop-${index}`}
            item={item}
            index={index}
            width={width}
            height={height}
            isPortrait={isPortrait}
            stagePropOpacity={stagePropOpacity}
            skinCfg={skinCfg}
            sceneSec={sceneSec}
          />
        );
      })}
    </>
  );
};
