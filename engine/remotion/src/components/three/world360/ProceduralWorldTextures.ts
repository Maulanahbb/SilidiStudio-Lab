import * as THREE from "three";

const WORLD_TEX_CACHE = new Map<string, THREE.CanvasTexture>();

function hash2d(x: number, y: number, seed = 1): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function makeTex(
  key: string,
  w: number,
  h: number,
  repeatX: number,
  repeatY: number,
  srgb: boolean,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cached = WORLD_TEX_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  WORLD_TEX_CACHE.set(key, tex);
  return tex;
}

export function getPebbleBallastTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  const palette = [
    "#c2875a",
    "#9c7a64",
    "#7a6a63",
    "#d6a87c",
    "#a85c3a",
    "#b8b0a8",
    "#645c58",
    "#e0c3a4",
  ];
  const map = makeTex("ballast_albedo_360", 512, 512, 2, 18, true, (ctx, w, h) => {
    ctx.fillStyle = "#3f332c";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      const px = hash2d(i, 1, 13) * w;
      const py = hash2d(i, 2, 17) * h;
      const rx = 8 + hash2d(i, 3, 19) * 16;
      const ry = 6 + hash2d(i, 4, 23) * 13;
      const rot = hash2d(i, 5, 29) * Math.PI;
      const col = palette[Math.floor(hash2d(i, 6, 31) * palette.length)];
      // Draw wrapped across seam for seamless tiling
      for (const ox of [-w, 0, w]) {
        for (const oy of [-h, 0, h]) {
          if (px + ox < -40 || px + ox > w + 40 || py + oy < -40 || py + oy > h + 40) continue;
          ctx.save();
          ctx.translate(px + ox, py + oy);
          ctx.rotate(rot);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(30,22,18,0.65)";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  });

  const bumpMap = makeTex("ballast_bump_360", 512, 512, 2, 18, false, (ctx, w, h) => {
    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      const px = hash2d(i, 1, 13) * w;
      const py = hash2d(i, 2, 17) * h;
      const rx = 8 + hash2d(i, 3, 19) * 16;
      const ry = 6 + hash2d(i, 4, 23) * 13;
      const rot = hash2d(i, 5, 29) * Math.PI;
      for (const ox of [-w, 0, w]) {
        for (const oy of [-h, 0, h]) {
          if (px + ox < -40 || px + ox > w + 40 || py + oy < -40 || py + oy > h + 40) continue;
          ctx.save();
          ctx.translate(px + ox, py + oy);
          ctx.rotate(rot);
          const g = ctx.createRadialGradient(0, 0, 1, 0, 0, Math.max(rx, ry));
          g.addColorStop(0, "#ffffff");
          g.addColorStop(1, "#222222");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  });

  return { map, bumpMap };
}

export function getCanyonStrataTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  const bands = [
    "#7c2d12",
    "#c2410c",
    "#f97316",
    "#ea580c",
    "#9a3412",
    "#fb923c",
    "#b45309",
    "#dc2626",
    "#d97706",
  ];
  const map = makeTex("canyon_strata_albedo", 512, 512, 4, 2, true, (ctx, w, h) => {
    let y = 0;
    let idx = 0;
    while (y < h) {
      const bh = 18 + Math.floor(hash2d(idx, 1, 41) * 42);
      ctx.fillStyle = bands[idx % bands.length];
      ctx.fillRect(0, y, w, bh);
      // Erosion highlights & crevices
      ctx.fillStyle = "rgba(255, 224, 178, 0.14)";
      ctx.fillRect(0, y, w, 3);
      ctx.fillStyle = "rgba(40, 12, 4, 0.25)";
      ctx.fillRect(0, y + bh - 4, w, 4);
      y += bh;
      idx++;
    }
    // Vertical erosion streaks like f_0_5.png
    for (let i = 0; i < 65; i++) {
      const sx = hash2d(i, 2, 53) * w;
      const sw = 3 + hash2d(i, 3, 59) * 14;
      ctx.fillStyle =
        hash2d(i, 4, 61) > 0.45 ? "rgba(255, 237, 213, 0.16)" : "rgba(67, 20, 7, 0.22)";
      ctx.fillRect(sx, 0, sw, h);
    }
  });

  const bumpMap = makeTex("canyon_strata_bump", 512, 512, 4, 2, false, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) {
      const shade = Math.floor(100 + hash2d(y, 1, 71) * 120);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, w, 18);
    }
    for (let i = 0; i < 80; i++) {
      const sx = hash2d(i, 5, 83) * w;
      ctx.fillStyle = "rgba(30,30,30,0.45)";
      ctx.fillRect(sx, 0, 5, h);
    }
  });

  return { map, bumpMap };
}

export function getWoodSleeperTexture(): THREE.CanvasTexture | null {
  return makeTex("wood_sleeper_360", 256, 256, 1, 1, true, (ctx, w, h) => {
    ctx.fillStyle = "#8d745e";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      const v = Math.sin(y * 0.16) * 12 + (hash2d(y, 1, 9) - 0.5) * 14;
      ctx.fillStyle = `rgb(${Math.round(138 + v)},${Math.round(115 + v * 0.85)},${Math.round(92 + v * 0.7)})`;
      ctx.fillRect(0, y, w, 3);
    }
    ctx.strokeStyle = "rgba(46, 33, 22, 0.38)";
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  });
}

export function getSky360Texture(): THREE.CanvasTexture | null {
  return makeTex("sky_equirect_360", 1024, 512, 1, 1, true, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, "#1d4ed8");
    grad.addColorStop(0.32, "#2563eb");
    grad.addColorStop(0.54, "#60a5fa");
    grad.addColorStop(0.68, "#bae6fd");
    grad.addColorStop(0.79, "#fed7aa");
    grad.addColorStop(1.0, "#ea580c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Soft painted clouds across full 360 horizontal band
    for (let i = 0; i < 48; i++) {
      const cx = hash2d(i, 1, 101) * w;
      const cy = h * (0.24 + hash2d(i, 2, 103) * 0.28);
      const rx = 55 + hash2d(i, 3, 107) * 95;
      const ry = 16 + hash2d(i, 4, 109) * 26;
      for (const ox of [-w, 0, w]) {
        const g = ctx.createRadialGradient(cx + ox, cy, 2, cx + ox, cy, rx);
        g.addColorStop(0, "rgba(255, 255, 255, 0.72)");
        g.addColorStop(0.55, "rgba(241, 245, 249, 0.32)");
        g.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx + ox, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

export function getSoftPuffTexture(): THREE.CanvasTexture | null {
  return makeTex("soft_smoke_puff_360", 256, 256, 1, 1, true, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const lobes = [
      [128, 128, 96, 0.92],
      [98, 118, 66, 0.75],
      [158, 122, 64, 0.75],
      [128, 96, 62, 0.7],
      [124, 156, 62, 0.65],
    ];
    for (const [lx, ly, lr, alpha] of lobes) {
      const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, lr);
      g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      g.addColorStop(0.45, `rgba(245, 245, 245, ${alpha * 0.55})`);
      g.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function getCaliperTexture(): THREE.CanvasTexture | null {
  return makeTex("caliper_ruler_tex", 512, 128, 1, 1, true, (ctx, w, h) => {
    ctx.fillStyle = "#d6c8bc";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.font = "bold 20px Georgia, serif";
    for (let i = 0; i <= 16; i++) {
      const x = 24 + (i / 16) * (w - 48);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 34);
      ctx.stroke();
      ctx.fillText(String(i), x - 6, 56);
    }
  });
}

export function getCalendarTexture(month = "MAY", year = "1880"): THREE.CanvasTexture | null {
  return makeTex(`calendar_${month}_${year}`, 256, 320, 1, 1, true, (ctx, w, h) => {
    ctx.fillStyle = "#b91c1c";
    ctx.fillRect(0, 0, w, 96);
    ctx.fillStyle = "#fef3c7";
    ctx.textAlign = "center";
    ctx.font = "bold 18px Georgia, serif";
    ctx.fillText("CALENDAR", w / 2, 30);
    ctx.font = "bold 30px Georgia, serif";
    ctx.fillText(year, w / 2, 74);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(10, 96, w - 20, h - 108);
    ctx.strokeStyle = "#d6d3d1";
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 96, w - 20, h - 108);

    ctx.fillStyle = "#b91c1c";
    ctx.font = "900 44px Georgia, serif";
    ctx.fillText(month, w / 2, 162);

    ctx.fillStyle = "#57534e";
    ctx.font = "14px monospace";
    for (let r = 0; r < 4; r++) {
      const line = Array.from({ length: 7 }, (_, c) => String(r * 7 + c + 1).padStart(2, " ")).join(" ");
      ctx.fillText(line, w / 2, 200 + r * 26);
    }
  });
}

export function getRiverFlowTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  const map = makeTex("river_flow_albedo", 512, 256, 18, 2, true, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, "#0369a1");
    g.addColorStop(0.5, "#0284c7");
    g.addColorStop(1.0, "#0369a1");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 65; i++) {
      const x = hash2d(i, 1, 211) * w;
      const y = hash2d(i, 2, 223) * h;
      const len = 45 + hash2d(i, 3, 227) * 95;
      ctx.strokeStyle =
        hash2d(i, 4, 229) > 0.35 ? "rgba(186, 230, 253, 0.42)" : "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 2 + hash2d(i, 5, 233) * 3.5;
      for (const ox of [-w, 0, w]) {
        ctx.beginPath();
        ctx.moveTo(x + ox, y);
        ctx.quadraticCurveTo(x + ox + len * 0.5, y + Math.sin(i) * 8, x + ox + len, y);
        ctx.stroke();
      }
    }
  });

  const bumpMap = makeTex("river_flow_bump", 512, 256, 18, 2, false, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 85; i++) {
      const x = hash2d(i, 1, 241) * w;
      const y = hash2d(i, 2, 251) * h;
      const len = 35 + hash2d(i, 3, 257) * 80;
      ctx.strokeStyle = hash2d(i, 4, 263) > 0.5 ? "#d4d4d4" : "#3a3a3a";
      ctx.lineWidth = 4;
      for (const ox of [-w, 0, w]) {
        ctx.beginPath();
        ctx.moveTo(x + ox, y);
        ctx.lineTo(x + ox + len, y + 4);
        ctx.stroke();
      }
    }
  });

  return { map, bumpMap };
}

export function getSignboardTexture(
  title: string,
  subtitle = "",
  bgHex = "#fef3c7",
  accentHex = "#b91c1c",
): THREE.CanvasTexture | null {
  return makeTex(`sign_${title}_${subtitle}`, 512, 256, 1, 1, true, (ctx, w, h) => {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#1e1b1c";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = accentHex;
    ctx.fillRect(14, 14, w - 28, 56);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 30px Georgia, serif";
    ctx.fillText(subtitle || "RED MESA RAILWAY", w / 2, 52);

    ctx.fillStyle = "#1e1b1c";
    ctx.font = "900 44px Georgia, serif";
    ctx.fillText(title, w / 2, subtitle ? 164 : 154);
  });
}

export function getThermometerTexture(heatRatio = 0.35): THREE.CanvasTexture | null {
  const step = Math.round(heatRatio * 20) / 20;
  return makeTex(`thermo_${step}`, 128, 512, 1, 1, true, (ctx, w, h) => {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#1e1b1c";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = "#334155";
    ctx.font = "bold 20px monospace";
    for (let i = 0; i <= 10; i++) {
      const y = 55 + (i / 10) * 320;
      ctx.fillRect(16, y, 24, 4);
      ctx.fillText(`${120 - i * 10}°`, 74, y + 7);
    }
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(46, 48, 20, 345);
    const fillH = Math.max(25, Math.min(340, 40 + step * 300));
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(49, 393 - fillH, 14, fillH);
    ctx.beginPath();
    ctx.arc(56, 428, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1e1b1c";
    ctx.lineWidth = 5;
    ctx.stroke();
  });
}
