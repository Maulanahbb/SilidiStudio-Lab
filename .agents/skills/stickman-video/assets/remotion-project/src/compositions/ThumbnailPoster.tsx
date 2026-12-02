import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { Background } from "../components/Background";
import { IllustratedSvg } from "../components/PropsLayer";
import { Stickman } from "../components/Stickman";
import { POSES } from "../lib/poses";
import { getSkinConfig } from "../skins";
import type { ActionName, PropType, VideoProps } from "../types/scene";

function resolvePosterPose(action: ActionName) {
  switch (action) {
    case "shocked":
      return POSES.shocked;
    case "shrug":
      return POSES.shrug;
    case "point":
      return POSES.pointing;
    case "think":
      return POSES.thinking;
    case "jump":
      return POSES.jumping;
    case "wave":
      return POSES.waving_a;
    case "look_up":
      return POSES.look_up;
    case "yawn":
      return POSES.yawn;
    case "suppress_yawn":
      return POSES.suppress_yawn;
    default:
      return POSES.shocked;
  }
}

function renderHeadlineParts(headline: string, highlightText?: string, highlightColor = "#facc15") {
  const clean = headline.trim();
  if (highlightText) {
    const idx = clean.toUpperCase().indexOf(highlightText.trim().toUpperCase());
    if (idx >= 0) {
      const before = clean.slice(0, idx).trim();
      const match = clean.slice(idx, idx + highlightText.trim().length);
      const after = clean.slice(idx + highlightText.trim().length).trim();
      return (
        <>
          {before ? (
            <div style={{ color: "#ffffff" }}>{before}</div>
          ) : null}
          <div style={{ color: highlightColor }}>
            {match}
            {after ? <span style={{ color: "#ffffff" }}> {after}</span> : null}
          </div>
        </>
      );
    }
  }

  const words = clean.split(/\s+/);
  if (words.length <= 2) {
    return <div style={{ color: "#ffffff" }}>{clean}</div>;
  }
  const splitAt = Math.ceil(words.length / 2);
  return (
    <>
      <div style={{ color: "#ffffff" }}>{words.slice(0, splitAt).join(" ")}</div>
      <div style={{ color: highlightColor }}>{words.slice(splitAt).join(" ")}</div>
    </>
  );
}

export const ThumbnailPoster: React.FC<VideoProps> = ({
  title,
  skin,
  thumbnail,
  scenes,
}) => {
  const { width, height } = useVideoConfig();
  const skinCfg = getSkinConfig(skin);
  const bgType = scenes[0]?.background ?? "office";
  const pal = skinCfg.background.palettes[bgType];

  const headline = thumbnail?.headline || title;
  const highlightText = thumbnail?.highlightText;
  const kicker = thumbnail?.kicker || "FAKTA SAINS";
  const stampText = thumbnail?.stampText;
  const subBadge = thumbnail?.subBadge || "@siliditahu";
  const expression = thumbnail?.expression ?? "surprised";
  const action = thumbnail?.action ?? "shocked";
  const propType: PropType =
    thumbnail?.prop ??
    scenes[0]?.props?.[0]?.type ??
    "question_mark";
  const propStage = thumbnail?.propStage;
  const accentColor = thumbnail?.accentColor ?? "#facc15";

  const mainChar = scenes[0]?.characters?.[0];
  const outfitColor = mainChar?.outfit_color ?? skinCfg.character.outfitColorOverride ?? "#d97706";
  const hat = mainChar?.hat ?? skinCfg.character.defaultHat;
  const handProp = mainChar?.hand_prop ?? skinCfg.character.optionalHandProp;

  const isDetektif = skinCfg.id === "detektif";
  const isBrutal = skinCfg.id === "brutal";
  const textOutlineShadow =
    "-5px -5px 0 #050914, 5px -5px 0 #050914, -5px 5px 0 #050914, 5px 5px 0 #050914, 0 -6px 0 #050914, 0 6px 0 #050914, -6px 0 0 #050914, 6px 0 0 #050914, 0 14px 28px rgba(0, 0, 0, 0.72)";

  // 1080x1920 Center-Safe Zone sits inside y: 420..1500 (y: 22%..78%) so 1:1 channel grid crop never clips headline, face, or visual prop.
  const rays = Array.from({ length: 16 }, (_, idx) => (idx * 360) / 16);

  return (
    <AbsoluteFill style={{ backgroundColor: pal.top, overflow: "hidden" }}>
      {/* Ambient base background */}
      <Background type={bgType} width={width} height={height} layer="far_bg" skin={skinCfg.id} />

      {/* Dramatic radial spotlight & comic burst behind focal zone */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        <defs>
          <radialGradient id="poster-glow" cx="50%" cy="56%" r="52%">
            <stop offset="0%" stopColor={accentColor} stopOpacity={0.34} />
            <stop offset="55%" stopColor={accentColor} stopOpacity={0.11} />
            <stop offset="100%" stopColor="#020617" stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect x={0} y={0} width={width} height={height} fill="url(#poster-glow)" />
        <g transform={`translate(${width * 0.48}, ${height * 0.59})`} opacity={0.14}>
          {rays.map((deg) => (
            <polygon
              key={deg}
              points="0,0 -44,-980 44,-980"
              fill={accentColor}
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
      </svg>

      {/* Outer 9:16 Decorative Detective/Channel Tape Borders (top & bottom outside 1:1 crop) */}
      <div
        style={{
          position: "absolute",
          top: Math.round(height * 0.065),
          left: "-6%",
          width: "112%",
          height: 54,
          backgroundColor: isDetektif || isBrutal ? "#facc15" : accentColor,
          borderTop: "4px solid #0f172a",
          borderBottom: "4px solid #0f172a",
          transform: "rotate(-2.2deg)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 10px 24px rgba(0, 0, 0, 0.45)",
        }}
      >
        <span
          style={{
            fontFamily: "system-ui, -apple-system, sans-serif",
            fontSize: 22,
            fontWeight: 900,
            color: "#0f172a",
            letterSpacing: "0.18em",
            whiteSpace: "nowrap",
          }}
        >
          SILIDITAHU · INVESTIGASI SAINS · @SILIDITAHU · FAKTA UNIK
        </span>
      </div>

      {/* ==================== CENTER-SAFE 1:1 ZONE (y: 22%..78%) ==================== */}
      {/* Top Safe Header Row: Kicker + Brand Handle */}
      <div
        style={{
          position: "absolute",
          top: Math.round(height * 0.228),
          left: 56,
          right: 56,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            backgroundColor: "#dc2626",
            color: "#ffffff",
            border: "4px solid #0f172a",
            borderRadius: 12,
            padding: "8px 22px",
            fontFamily: "system-ui, -apple-system, sans-serif",
            fontSize: 28,
            fontWeight: 900,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            boxShadow: "6px 6px 0 #0f172a",
          }}
        >
          {kicker}
        </div>

        <div
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.92)",
            color: "#facc15",
            border: "3px solid #eab308",
            borderRadius: 999,
            padding: "8px 22px",
            fontFamily: "system-ui, -apple-system, sans-serif",
            fontSize: 26,
            fontWeight: 900,
            letterSpacing: "0.04em",
            boxShadow: "0 8px 18px rgba(0,0,0,0.45)",
          }}
        >
          {subBadge}
        </div>
      </div>

      {/* Giant Curiosity Headline */}
      <div
        style={{
          position: "absolute",
          top: Math.round(height * 0.278),
          left: 44,
          right: 44,
          textAlign: "center",
          transform: "rotate(-2.2deg)",
          fontFamily: "system-ui, -apple-system, Impact, sans-serif",
          fontSize: 102,
          fontWeight: 900,
          lineHeight: 0.98,
          letterSpacing: "-0.02em",
          textTransform: "uppercase",
          textShadow: textOutlineShadow,
        }}
      >
        {renderHeadlineParts(headline, highlightText, accentColor)}
      </div>

      {/* Focal Visual Prop Card (Right side of Center-Safe zone) */}
      <div
        style={{
          position: "absolute",
          right: 42,
          top: Math.round(height * 0.482),
          width: 450,
          height: 392,
          transform: "rotate(4deg)",
          backgroundColor: skinCfg.heroCard.surfaceColor,
          borderRadius: 24,
          border: `7px solid ${accentColor}`,
          boxShadow: "0 20px 44px rgba(2, 6, 23, 0.65), 10px 10px 0 #0f172a",
          padding: 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(253, 224, 71, 0.22) 0%, rgba(254, 243, 199, 0.94) 85%)",
          }}
        />
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          <IllustratedSvg
            type={propType}
            frame={28}
            fps={30}
            cueStage={propStage}
            cueElapsedFrames={28}
          />
        </div>
      </div>

      {/* Big Expressive Si Lidi Character (Left-Center, cropped cleanly inside 1:1 safe floor) */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width,
          height: Math.round(height * 0.778),
          overflow: "hidden",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: Math.round(width * 0.30),
            top: Math.round(height * 0.795),
          }}
        >
          <Stickman
            pose={resolvePosterPose(action)}
            facing="right"
            scale={2.75}
            color="#111827"
            outfitColor={outfitColor}
            accessory={mainChar?.accessory ?? "shirt"}
            hat={hat}
            handProp={handProp}
            activeAction={action}
            skin={skinCfg.id}
            mouthOpen={0.78}
            expression={expression}
            emotionTags={[expression]}
            showLabel={false}
          />
        </div>
      </div>

      {/* Curved Comic Red/Gold Highlight Arrow pointing between Visual & Si Lidi */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        <path
          d={`M ${width * 0.59} ${height * 0.478} Q ${width * 0.49} ${height * 0.428} ${width * 0.39} ${height * 0.462}`}
          fill="none"
          stroke="#0f172a"
          strokeWidth={18}
          strokeLinecap="round"
        />
        <path
          d={`M ${width * 0.59} ${height * 0.478} Q ${width * 0.49} ${height * 0.428} ${width * 0.39} ${height * 0.462}`}
          fill="none"
          stroke="#ef4444"
          strokeWidth={11}
          strokeLinecap="round"
        />
        <polygon
          points={`${width * 0.362},${height * 0.470} ${width * 0.415},${height * 0.444} ${width * 0.402},${height * 0.486}`}
          fill="#ef4444"
          stroke="#0f172a"
          strokeWidth={4}
          strokeLinejoin="round"
        />
      </svg>

      {/* Detective Stamp Badge at lower-right inside 1:1 safe zone */}
      {stampText ? (
        <div
          style={{
            position: "absolute",
            right: 54,
            top: Math.round(height * 0.705),
            transform: "rotate(-9deg)",
            backgroundColor: "#dc2626",
            color: "#ffffff",
            border: "5px solid #0f172a",
            borderRadius: 12,
            padding: "8px 24px",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
            fontSize: 34,
            fontWeight: 900,
            letterSpacing: "0.14em",
            boxShadow: "6px 6px 0 #0f172a",
          }}
        >
          {stampText}
        </div>
      ) : null}

      {/* Bottom 9:16 Decorative Ground Bar */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: Math.round(height * 0.778),
          bottom: 0,
          background: "linear-gradient(180deg, rgba(2, 6, 23, 0.94) 0%, #020617 100%)",
          borderTop: `6px solid ${accentColor}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          paddingTop: 46,
        }}
      >
        <div
          style={{
            backgroundColor: "rgba(250, 204, 21, 0.14)",
            border: `2.5px solid ${accentColor}`,
            borderRadius: 999,
            padding: "12px 34px",
            fontFamily: "system-ui, -apple-system, sans-serif",
            fontSize: 30,
            fontWeight: 900,
            color: accentColor,
            letterSpacing: "0.08em",
          }}
        >
          TONTON PENJELASANNYA ▸
        </div>
      </div>
    </AbsoluteFill>
  );
};
