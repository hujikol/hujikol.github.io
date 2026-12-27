export const HERO_TAGLINE = "The sky isn't the limit, your imagination is.";

export interface HeroBoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface UvBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface HeroWordmarkAtlas {
  data: Uint8Array;
  width: number;
  height: number;
  imaginationBounds: UvBounds;
  skyBounds: UvBounds;
}

type SegmentKind = "base" | "sky" | "imagination";

interface TextSegment {
  text: string;
  kind: SegmentKind;
}

const DESKTOP_LINES: TextSegment[][] = [
  [
    { text: "The ", kind: "base" },
    { text: "sky", kind: "sky" },
    { text: " isn't the limit,", kind: "base" },
  ],
  [
    { text: "your ", kind: "base" },
    { text: "imagination", kind: "imagination" },
    { text: " is.", kind: "base" },
  ],
];

const MOBILE_LINES: TextSegment[][] = [
  [
    { text: "The ", kind: "base" },
    { text: "sky", kind: "sky" },
  ],
  [{ text: "isn't the limit,", kind: "base" }],
  [
    { text: "your ", kind: "base" },
    { text: "imagination", kind: "imagination" },
    { text: " is.", kind: "base" },
  ],
];

export function computeHeroBoxRect(
  viewportW: number,
  viewportH: number,
  scrollY: number,
): HeroBoxRect {
  const safeW = Math.max(viewportW, 1);
  const safeH = Math.max(viewportH, 1);
  if (safeW < 680) {
    const width = Math.round(safeW * 0.9);
    const height = Math.round(width * 0.72);
    return {
      left: (safeW - width) * 0.5,
      top: Math.max(88, safeH * 0.36 - height * 0.5) - scrollY,
      width,
      height,
    };
  }
  const width = Math.min(safeW * 0.88, 1080);
  const height = Math.round(width * 0.34);
  return {
    left: (safeW - width) * 0.5,
    top: Math.max(92, safeH * 0.38 - height * 0.5) - scrollY,
    width,
    height,
  };
}

export function clientToHeroLocalUv(
  clientX: number,
  clientY: number,
  rect: HeroBoxRect,
): { x: number; y: number } {
  return {
    x: (clientX - rect.left) / Math.max(rect.width, 1),
    y: 1 - (clientY - rect.top) / Math.max(rect.height, 1),
  };
}

export function computeWordHoverProximity(
  localX: number,
  localY: number,
  bounds: UvBounds,
): { inside: boolean; proximity: number } {
  const padX = 0.035;
  const padY = 0.075;
  const inside =
    localX >= bounds.minX - padX &&
    localX <= bounds.maxX + padX &&
    localY >= bounds.minY - padY &&
    localY <= bounds.maxY + padY;

  const clampedX = Math.max(bounds.minX, Math.min(bounds.maxX, localX));
  const clampedY = Math.max(bounds.minY, Math.min(bounds.maxY, localY));
  const dx = localX - clampedX;
  const dy = (localY - clampedY) * 1.15;
  const dist = Math.hypot(dx, dy);
  const radius = 0.18;
  const t = Math.max(0, Math.min(1, 1 - dist / radius));
  const proximity = t * t * (3 - 2 * t);
  return { inside, proximity };
}

export function uvBoundsToClientRect(
  bounds: UvBounds,
  rect: HeroBoxRect,
): HeroBoxRect {
  return {
    left: rect.left + bounds.minX * rect.width,
    top: rect.top + (1 - bounds.maxY) * rect.height,
    width: Math.max(0, (bounds.maxX - bounds.minX) * rect.width),
    height: Math.max(0, (bounds.maxY - bounds.minY) * rect.height),
  };
}

function getSegmentFont(
  kind: SegmentKind,
  baseSize: number,
  sansFont: string,
  serifFont: string,
): string {
  if (kind === "sky") {
    return `italic 500 ${Math.round(baseSize * 1.24 * 10) / 10}px ${serifFont}`;
  }
  if (kind === "imagination") {
    return `italic 500 ${Math.round(baseSize * 1.32 * 10) / 10}px ${serifFont}`;
  }
  return `400 ${Math.round(baseSize * 10) / 10}px ${sansFont}`;
}

function makeOffscreenCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("Could not initialize 2D context for hero wordmark atlas");
  }
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  return { canvas, ctx };
}

function findAlphaBounds(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  fallback: UvBounds,
): UvBounds {
  let minPx = width;
  let minPy = height;
  let maxPx = -1;
  let maxPy = -1;

  for (let py = 0; py < height; py++) {
    const rowOffset = py * width * 4;
    for (let px = 0; px < width; px++) {
      const a = data[rowOffset + px * 4 + 3];
      if (a > 24) {
        if (px < minPx) minPx = px;
        if (px > maxPx) maxPx = px;
        if (py < minPy) minPy = py;
        if (py > maxPy) maxPy = py;
      }
    }
  }

  if (maxPx < minPx || maxPy < minPy) {
    return fallback;
  }

  return {
    minX: minPx / width,
    maxX: (maxPx + 1) / width,
    minY: 1 - (maxPy + 1) / height,
    maxY: 1 - minPy / height,
  };
}

export function buildHeroWordmarkAtlas(
  boxW: number,
  boxH: number,
  isMobile: boolean,
  sansFont: string,
  serifFont: string,
): HeroWordmarkAtlas {
  const scale = Math.min(2, 2048 / Math.max(boxW, 1));
  const width = Math.max(256, Math.round(boxW * scale));
  const height = Math.max(128, Math.round(boxH * scale));
  const lines = isMobile ? MOBILE_LINES : DESKTOP_LINES;

  const all = makeOffscreenCanvas(width, height);
  const sky = makeOffscreenCanvas(width, height);
  const imag = makeOffscreenCanvas(width, height);
  const glow = makeOffscreenCanvas(width, height);

  let baseSize = isMobile ? width * 0.088 : width * 0.056;
  const measureLineWidth = (line: TextSegment[], size: number) => {
    let total = 0;
    for (const seg of line) {
      all.ctx.font = getSegmentFont(seg.kind, size, sansFont, serifFont);
      total += all.ctx.measureText(seg.text).width;
    }
    return total;
  };

  let maxLineW = 0;
  for (const line of lines) {
    maxLineW = Math.max(maxLineW, measureLineWidth(line, baseSize));
  }
  const targetMaxW = width * 0.88;
  if (maxLineW > targetMaxW && maxLineW > 0) {
    baseSize *= targetMaxW / maxLineW;
  }

  const lineGap = baseSize * (isMobile ? 1.44 : 1.52);
  const capOffset = baseSize * 0.36;
  const centerY = height * (isMobile ? 0.50 : 0.48);
  const firstBaselineY = centerY - ((lines.length - 1) * lineGap) * 0.5 + capOffset;

  const drawSegment = (
    ctx: CanvasRenderingContext2D,
    text: string,
    font: string,
    x: number,
    y: number,
  ) => {
    ctx.font = font;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, x, y);
  };

  glow.ctx.shadowColor = "#ffffff";
  glow.ctx.shadowBlur = Math.max(8, Math.round(baseSize * 0.34));
  glow.ctx.shadowOffsetX = 0;
  glow.ctx.shadowOffsetY = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineW = measureLineWidth(line, baseSize);
    let cursorX = (width - lineW) * 0.5;
    const baselineY = firstBaselineY + i * lineGap;

    for (const seg of line) {
      const font = getSegmentFont(seg.kind, baseSize, sansFont, serifFont);
      all.ctx.font = font;
      const segW = all.ctx.measureText(seg.text).width;
      drawSegment(all.ctx, seg.text, font, cursorX, baselineY);
      if (seg.kind === "sky") {
        drawSegment(sky.ctx, seg.text, font, cursorX, baselineY);
      } else if (seg.kind === "imagination") {
        drawSegment(imag.ctx, seg.text, font, cursorX, baselineY);
        drawSegment(glow.ctx, seg.text, font, cursorX, baselineY);
        drawSegment(glow.ctx, seg.text, font, cursorX, baselineY);
      }
      cursorX += segW;
    }
  }

  const allImg = all.ctx.getImageData(0, 0, width, height).data;
  const skyImg = sky.ctx.getImageData(0, 0, width, height).data;
  const imagImg = imag.ctx.getImageData(0, 0, width, height).data;
  const glowImg = glow.ctx.getImageData(0, 0, width, height).data;

  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4 + 3;
    data[i * 4] = allImg[idx];
    data[i * 4 + 1] = skyImg[idx];
    data[i * 4 + 2] = imagImg[idx];
    data[i * 4 + 3] = glowImg[idx];
  }

  const imaginationBounds = findAlphaBounds(imagImg, width, height, {
    minX: 0.25,
    minY: 0.16,
    maxX: 0.78,
    maxY: 0.45,
  });
  const skyBounds = findAlphaBounds(skyImg, width, height, {
    minX: 0.22,
    minY: 0.56,
    maxX: 0.40,
    maxY: 0.84,
  });

  return { data, width, height, imaginationBounds, skyBounds };
}
