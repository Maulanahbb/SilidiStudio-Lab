import React from "react";
import { interpolate, spring } from "remotion";
import type { BuiltVisualCue } from "../types/scene";

interface Case14HudOverlayProps {
  cinematicScene: string;
  speaker: string;
  frame: number;
  fps: number;
  width: number;
  height: number;
  visualCues?: BuiltVisualCue[];
}

const SPEAKER_BADGE: Record<string, { name: string; role: string; color: string; bg: string }> = {
  kael: {
    name: "DETEKTIF KAEL",
    role: "PENYELIDIK BLOK B",
    color: "#F5C451",
    bg: "rgba(15, 23, 42, 0.9)",
  },
  raka: {
    name: "RAKA",
    role: "TETANGGA PELAPOR",
    color: "#63B3ED",
    bg: "rgba(15, 23, 42, 0.9)",
  },
  darman: {
    name: "PAK DARMAN",
    role: "TERSANGKA (?) BLOK B",
    color: "#68D391",
    bg: "rgba(15, 23, 42, 0.9)",
  },
};

/**
 * Clean 2D HUD & Deduction Blueprint overlay rendered in the upper safe zone above 3D ThreeStage.
 */
export const Case14HudOverlay: React.FC<Case14HudOverlayProps> = ({
  cinematicScene,
  speaker,
  frame,
  fps,
  width,
  height,
  visualCues = [],
}) => {
  const sec = frame / Math.max(1, fps);
  const isPortrait = height > width;
  const badge = SPEAKER_BADGE[speaker] ?? SPEAKER_BADGE.kael;
  const isTwist =
    cinematicScene === "case014_07_cctv_twist" ||
    cinematicScene === "case014_08_bait_reveal" ||
    cinematicScene === "case014_09_case_closed";

  const activeCue = [...visualCues]
    .reverse()
    .find((c) => sec >= Math.max(0, c.startSec - 0.1));

  const clueColor =
    activeCue?.visual.includes("cctv")
      ? "#EF4444"
      : activeCue?.visual.includes("bait") || activeCue?.visual.includes("raka")
        ? "#38BDF8"
        : "#FACC15";

  const cuePop = activeCue
    ? spring({
        frame: Math.max(0, frame - Math.round(activeCue.startSec * fps)),
        fps,
        config: { damping: 13, stiffness: 220 },
      })
    : 0;

  const showBlueprint = cinematicScene === "case014_03_deduction_glare" && sec < 4.5;
  const showSplitTag = cinematicScene === "case014_05_split_verdict";
  const showClosedStamp =
    cinematicScene === "case014_09_case_closed" &&
    sec >= (visualCues.find((c) => c.visual === "case_014_closed_stamp")?.startSec ?? 4.6);

  const stampPop = showClosedStamp
    ? spring({
        frame: Math.max(
          0,
          frame - Math.round((visualCues.find((c) => c.visual === "case_014_closed_stamp")?.startSec ?? 4.6) * fps),
        ),
        fps,
        config: { damping: 10, stiffness: 260, mass: 0.7 },
      })
    : 0;

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* Upper Safe Header Row */}
      <div
        style={{
          position: "absolute",
          top: isPortrait ? "4.8%" : "5%",
          left: "5%",
          right: "5%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div
          style={{
            backgroundColor: "rgba(9, 13, 22, 0.88)",
            border: `2.5px solid ${isTwist ? "#68D391" : "#FACC15"}`,
            borderRadius: 12,
            padding: isPortrait ? "8px 14px" : "8px 16px",
            boxShadow: "0 8px 20px rgba(0,0,0,0.45)",
          }}
        >
          <div
            style={{
              fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
              fontSize: isPortrait ? 19 : 17,
              fontWeight: 900,
              color: isTwist ? "#68D391" : "#FACC15",
              letterSpacing: "0.06em",
            }}
          >
            {isTwist ? "BLOK B · TERUNGKAP" : "ARSIP KASUS #014 · 02:00 WIB"}
          </div>
        </div>

        <div
          style={{
            backgroundColor: badge.bg,
            border: `2.5px solid ${badge.color}`,
            borderRadius: 12,
            padding: isPortrait ? "8px 14px" : "8px 16px",
            boxShadow: "0 8px 20px rgba(0,0,0,0.45)",
            textAlign: "right",
          }}
        >
          <div
            style={{
              fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
              fontSize: isPortrait ? 20 : 18,
              fontWeight: 900,
              color: badge.color,
              letterSpacing: "0.04em",
            }}
          >
            {badge.name}
          </div>
        </div>
      </div>

      {/* Color-Coded Clue Banner in Upper Safe Zone (y ~ 11%) */}
      {activeCue?.label && !showClosedStamp && (
        <div
          style={{
            position: "absolute",
            top: isPortrait ? "11.2%" : "13%",
            left: "50%",
            transform: `translateX(-50%) scale(${(0.86 + cuePop * 0.14).toFixed(3)})`,
            opacity: interpolate(cuePop, [0, 0.3], [0, 1], { extrapolateRight: "clamp" }),
            backgroundColor: "rgba(15, 23, 42, 0.92)",
            border: `2.5px solid ${clueColor}`,
            borderRadius: 999,
            padding: isPortrait ? "7px 20px" : "6px 18px",
            boxShadow: `0 6px 22px ${clueColor}44`,
          }}
        >
          <span
            style={{
              fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
              fontSize: isPortrait ? 22 : 20,
              fontWeight: 800,
              color: clueColor,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            {`● ${activeCue.label}`}
          </span>
        </div>
      )}

      {/* S06 Deduction Blueprint HUD (Upper Frame Grid Corners) */}
      {showBlueprint && (
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{ position: "absolute", inset: 0, opacity: 0.72 }}
        >
          <rect
            x={width * 0.08}
            y={height * 0.17}
            width={width * 0.84}
            height={height * 0.24}
            rx={16}
            fill="rgba(2, 132, 199, 0.12)"
            stroke="#38BDF8"
            strokeWidth={2}
            strokeDasharray="10 8"
          />
          <text
            x={width * 0.12}
            y={height * 0.205}
            fill="#FACC15"
            fontSize={isPortrait ? 22 : 20}
            fontWeight="800"
            fontFamily="monospace"
          >
            POLA #1: TEKO KUNING · TAKARAN PRESISI
          </text>
          <text
            x={width * 0.12}
            y={height * 0.245}
            fill="#7DD3FC"
            fontSize={isPortrait ? 20 : 18}
            fontWeight="700"
            fontFamily="monospace"
          >
            POLA #2: LIRIK KE ATAS (+38°) TIAP 02:00
          </text>
        </svg>
      )}

      {/* S11 Dual Investigation Evidence Header */}
      {showSplitTag && (
        <div
          style={{
            position: "absolute",
            top: isPortrait ? "17.5%" : "18%",
            left: "50%",
            transform: "translateX(-50%)",
            width: isPortrait ? "82%" : "60%",
            display: "flex",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div
            style={{
              flex: 1,
              backgroundColor: "rgba(30, 58, 138, 0.85)",
              border: "2px solid #63B3ED",
              borderRadius: 10,
              padding: "8px 12px",
              color: "#e0f2fe",
              fontWeight: 800,
              fontSize: isPortrait ? 18 : 16,
              textAlign: "center",
            }}
          >
            MOTIF RITUAL? ❌
          </div>
          <div
            style={{
              flex: 1,
              backgroundColor: "rgba(180, 83, 9, 0.88)",
              border: "2px solid #FACC15",
              borderRadius: 10,
              padding: "8px 12px",
              color: "#fef08a",
              fontWeight: 800,
              fontSize: isPortrait ? 18 : 16,
              textAlign: "center",
            }}
          >
            NGASIH KODE? ✓
          </div>
        </div>
      )}

      {/* S21 Closing Case Stamp */}
      {showClosedStamp && (
        <div
          style={{
            position: "absolute",
            top: isPortrait ? "19%" : "20%",
            left: "50%",
            transform: `translateX(-50%) rotate(-6deg) scale(${(1.65 - stampPop * 0.65).toFixed(3)})`,
            opacity: Math.min(1, stampPop * 1.4),
            backgroundColor: "rgba(15, 23, 42, 0.94)",
            border: "5px solid #EF4444",
            borderRadius: 16,
            padding: isPortrait ? "12px 28px" : "10px 26px",
            boxShadow: "0 14px 36px rgba(239, 68, 68, 0.45)",
          }}
        >
          <div
            style={{
              fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
              fontSize: isPortrait ? 38 : 34,
              fontWeight: 900,
              color: "#FACC15",
              letterSpacing: "0.08em",
              textAlign: "center",
            }}
          >
            KASUS SELESAI!
          </div>
          <div
            style={{
              fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
              fontSize: isPortrait ? 17 : 15,
              fontWeight: 800,
              color: "#FCA5A5",
              letterSpacing: "0.14em",
              textAlign: "center",
              marginTop: 2,
            }}
          >
            ARSIP #014 · KAMERAMU KEPO
          </div>
        </div>
      )}
    </div>
  );
};
