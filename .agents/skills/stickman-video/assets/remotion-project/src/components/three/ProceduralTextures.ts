import * as THREE from "three";

const TEXTURE_CACHE = new Map<string, THREE.CanvasTexture>();

function makeCanvasTexture(
  key: string,
  size: number,
  repeatX: number,
  repeatY: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cached = TEXTURE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  TEXTURE_CACHE.set(key, tex);
  return tex;
}

/** Deterministic pseudo-random helper for repeatable procedural textures. */
function hash2d(x: number, y: number, seed = 1): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

export function getPorchTileTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture("porch_tile_v2", 256, 4, 3, (ctx, s) => {
    ctx.fillStyle = "#8c7f70";
    ctx.fillRect(0, 0, s, s);
    const step = s / 4;
    for (let gy = 0; gy < 4; gy++) {
      for (let gx = 0; gx < 4; gx++) {
        const tone = (hash2d(gx, gy, 3) - 0.5) * 18;
        const r = Math.round(166 + tone);
        const g = Math.round(152 + tone);
        const b = Math.round(136 + tone);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(gx * step + 3, gy * step + 3, step - 6, step - 6);
      }
    }
    ctx.strokeStyle = "#4b433a";
    ctx.lineWidth = 4;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * step);
      ctx.lineTo(s, i * step);
      ctx.stroke();
    }
  });
}

export function getAsphaltTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture("asphalt_v2", 256, 6, 4, (ctx, s) => {
    ctx.fillStyle = "#2b3545";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2400; i++) {
      const px = Math.floor(hash2d(i, 1, 7) * s);
      const py = Math.floor(hash2d(i, 2, 11) * s);
      const v = Math.floor(38 + hash2d(i, 3, 19) * 38);
      ctx.fillStyle = `rgb(${v},${v + 8},${v + 18})`;
      ctx.fillRect(px, py, 2, 2);
    }
  });
}

export function getWallPlasterTexture(baseHex: string, mortarHex: string, keySuffix: string): THREE.CanvasTexture | null {
  return makeCanvasTexture(`plaster_${keySuffix}`, 256, 2, 2, (ctx, s) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1200; i++) {
      const px = Math.floor(hash2d(i, 4, 23) * s);
      const py = Math.floor(hash2d(i, 5, 29) * s);
      ctx.fillStyle = hash2d(i, 6, 31) > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.055)";
      ctx.fillRect(px, py, 3, 3);
    }
    ctx.strokeStyle = mortarHex;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 2;
    const rows = 8;
    const rh = s / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
      const off = r % 2 === 0 ? 0 : s / 4;
      for (let x = off; x < s; x += s / 2) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rh);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  });
}

export function getWoodTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture("wood_v2", 256, 1, 2, (ctx, s) => {
    ctx.fillStyle = "#7c3f1d";
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 3) {
      const v = Math.sin(y * 0.14) * 14 + (hash2d(y, 1, 5) - 0.5) * 16;
      ctx.fillStyle = `rgb(${Math.round(120 + v)},${Math.round(62 + v * 0.55)},${Math.round(28 + v * 0.35)})`;
      ctx.fillRect(0, y, s, 3);
    }
    ctx.strokeStyle = "rgba(40,18,6,0.38)";
    ctx.lineWidth = 3;
    for (let x = 64; x < s; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, s);
      ctx.stroke();
    }
  });
}

export function getRoofTileTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture("roof_v2", 256, 5, 3, (ctx, s) => {
    ctx.fillStyle = "#7f2d1d";
    ctx.fillRect(0, 0, s, s);
    const rw = s / 6;
    const rh = s / 5;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 6; c++) {
        const shade = (hash2d(c, r, 41) - 0.5) * 20;
        ctx.fillStyle = `rgb(${Math.round(145 + shade)},${Math.round(52 + shade * 0.4)},${Math.round(32 + shade * 0.3)})`;
        ctx.fillRect(c * rw + 2, r * rh + 2, rw - 4, rh - 5);
      }
    }
  });
}

export function getSoilTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture("soil_v2", 128, 2, 2, (ctx, s) => {
    ctx.fillStyle = "#2b1b12";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const px = Math.floor(hash2d(i, 7, 53) * s);
      const py = Math.floor(hash2d(i, 8, 59) * s);
      ctx.fillStyle = hash2d(i, 9, 61) > 0.5 ? "#3f291c" : "#190f0a";
      ctx.fillRect(px, py, 3, 3);
    }
  });
}

export function getNightSkyTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const key = "night_sky_dome_v2";
  const cached = TEXTURE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "#080f1f");
  grad.addColorStop(0.45, "#112240");
  grad.addColorStop(0.82, "#1f3c68");
  grad.addColorStop(1.0, "#2b4b78");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle stars in upper hemisphere
  for (let i = 0; i < 95; i++) {
    const sx = Math.floor(hash2d(i, 10, 71) * 512);
    const sy = Math.floor(hash2d(i, 11, 73) * 320);
    const r = hash2d(i, 12, 79) > 0.78 ? 1.8 : 1.0;
    ctx.fillStyle = `rgba(224, 242, 254, ${(0.3 + hash2d(i, 13, 83) * 0.65).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  TEXTURE_CACHE.set(key, tex);
  return tex;
}

export function getStripedFabricTexture(
  colorA = "#e2e8f0",
  colorB = "#1e3a8a",
  keySuffix = "conductor",
): THREE.CanvasTexture | null {
  return makeCanvasTexture(`striped_${keySuffix}`, 256, 3, 1, (ctx, s) => {
    ctx.fillStyle = colorA;
    ctx.fillRect(0, 0, s, s);
    const stripes = 8;
    const w = s / stripes;
    ctx.fillStyle = colorB;
    for (let i = 0; i < stripes; i += 2) {
      ctx.fillRect(i * w, 0, w * 0.55, s);
    }
  });
}

export function getNewspaperTexture(
  paperTitle = "THE RED MESA HERALD",
  headline = "BREAKING NEWS!",
  keySuffix = "default",
): THREE.CanvasTexture | null {
  return makeCanvasTexture(`news_${keySuffix}`, 512, 1, 1, (ctx, s) => {
    ctx.fillStyle = "#f4ebd8";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#3f3a31";
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 16, s - 32, s - 32);

    ctx.fillStyle = "#1c1917";
    ctx.textAlign = "center";
    ctx.font = "bold 28px Georgia, serif";
    ctx.fillText(paperTitle, s / 2, 64);

    ctx.beginPath();
    ctx.moveTo(32, 82);
    ctx.lineTo(s - 32, 82);
    ctx.stroke();

    ctx.font = "900 34px Georgia, serif";
    ctx.fillText(headline, s / 2, 128);

    // Faux news columns & engraving box
    ctx.fillStyle = "#d6ccb8";
    ctx.fillRect(42, 154, s - 84, 145);
    ctx.strokeRect(42, 154, s - 84, 145);
    ctx.fillStyle = "#57534e";
    for (let col = 0; col < 3; col++) {
      const cx = 42 + col * 146;
      for (let line = 0; line < 8; line++) {
        ctx.fillRect(cx, 326 + line * 18, 126, 8);
      }
    }
  });
}

export function getDesertSandTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture("desert_sand_v3", 256, 18, 18, (ctx, s) => {
    ctx.fillStyle = "#d9823b";
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 6) {
      const wave = Math.sin(y * 0.12) * 12;
      ctx.fillStyle = `rgb(${Math.round(218 + wave)},${Math.round(130 + wave * 0.7)},${Math.round(62 + wave * 0.4)})`;
      ctx.fillRect(0, y, s, 6);
    }
    for (let i = 0; i < 1400; i++) {
      const px = Math.floor(hash2d(i, 1, 91) * s);
      const py = Math.floor(hash2d(i, 2, 97) * s);
      ctx.fillStyle = hash2d(i, 3, 101) > 0.5 ? "rgba(255,237,213,0.16)" : "rgba(124,45,18,0.18)";
      ctx.fillRect(px, py, 2, 2);
    }
  });
}

export function getMesaCliffTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture("mesa_cliff_v3", 512, 4, 2, (ctx, s) => {
    const bands = [
      "#9a3412",
      "#c2410c",
      "#ea580c",
      "#b45309",
      "#f97316",
      "#7c2d12",
      "#dc2626",
      "#d97706",
    ];
    let y = 0;
    let idx = 0;
    while (y < s) {
      const h = 22 + Math.floor(hash2d(idx, 1, 47) * 44);
      ctx.fillStyle = bands[idx % bands.length];
      ctx.fillRect(0, y, s, h);
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.fillRect(0, y + h - 3, s, 3);
      y += h;
      idx++;
    }
    for (let i = 0; i < 2000; i++) {
      const px = Math.floor(hash2d(i, 4, 107) * s);
      const py = Math.floor(hash2d(i, 5, 109) * s);
      ctx.fillStyle = hash2d(i, 6, 113) > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)";
      ctx.fillRect(px, py, 4, 2);
    }
  });
}

export function getDaySkyTexture(variant: "day" | "golden" = "golden"): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const key = `sky_dome_v3_${variant}`;
  const cached = TEXTURE_CACHE.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (variant === "golden") {
    grad.addColorStop(0.0, "#1d4ed8");
    grad.addColorStop(0.38, "#38bdf8");
    grad.addColorStop(0.72, "#bae6fd");
    grad.addColorStop(0.9, "#fde68a");
    grad.addColorStop(1.0, "#fb923c");
  } else {
    grad.addColorStop(0.0, "#0284c7");
    grad.addColorStop(0.55, "#38bdf8");
    grad.addColorStop(1.0, "#e0f2fe");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  TEXTURE_CACHE.set(key, tex);
  return tex;
}

