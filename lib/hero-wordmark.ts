export const HERO_TAGLINE = "The sky isn't the limit, your imagination is.";
export const IMAGINATION_WORD = "imagination";
export const IMAGINATION_LETTER_COUNT = IMAGINATION_WORD.length;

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
  imaginationLetters: UvBounds[];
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
      top: Math.max(74, safeH * 0.35 - height * 0.5) - scrollY,
      width,
      height,
    };
  }
  const width = Math.min(safeW * 0.88, 1080);
  const height = Math.round(width * 0.34);
  return {
    left: (safeW - width) * 0.5,
    top: Math.max(76, safeH * 0.35 - height * 0.48) - scrollY,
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
  const padX = 0.006;
  const padY = 0.016;
  const inside =
    localX >= bounds.minX - padX &&
    localX <= bounds.maxX + padX &&
    localY >= bounds.minY - padY &&
    localY <= bounds.maxY + padY;
  return { inside, proximity: inside ? 1 : 0 };
}

export function buildDefaultLetterBounds(wordBounds: UvBounds): UvBounds[] {
  const span = Math.max(wordBounds.maxX - wordBounds.minX, 0.01);
  return Array.from({ length: IMAGINATION_LETTER_COUNT }, (_, idx) => ({
    minX: wordBounds.minX + (idx / IMAGINATION_LETTER_COUNT) * span,
    maxX: wordBounds.minX + ((idx + 1) / IMAGINATION_LETTER_COUNT) * span,
    minY: wordBounds.minY,
    maxY: wordBounds.maxY,
  }));
}

export function computeLetterHoverTargets(
  localX: number,
  localY: number,
  letters: readonly UvBounds[],
  wordBounds: UvBounds,
): { inside: boolean; targets: number[]; activeIndex: number } {
  const count = letters.length || IMAGINATION_LETTER_COUNT;
  const targets = new Array<number>(count).fill(0);
  const padX = 0.012;
  const padY = 0.032;
  const inside =
    localX >= wordBounds.minX - padX &&
    localX <= wordBounds.maxX + padX &&
    localY >= wordBounds.minY - padY &&
    localY <= wordBounds.maxY + padY;

  if (!inside || letters.length === 0) {
    return { inside: false, targets, activeIndex: -1 };
  }

  let bestIdx = -1;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let i = 0; i < letters.length; i++) {
    const b = letters[i];
    const cx = 0.5 * (b.minX + b.maxX);
    const hw = Math.max(0.5 * (b.maxX - b.minX), 0.009);
    const dist = Math.abs(localX - cx);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
    // Directly hovered letter reaches 1.0; smooth narrow boundary feather blends seamlessly onto an adjacent letter only when straddling the gap.
    const norm = dist / (hw * 1.38);
    if (norm < 1) {
      const t = 1 - norm;
      const smooth = t * t * (3 - 2 * t);
      targets[i] = Math.max(targets[i], smooth);
    }
  }

  if (bestIdx >= 0) {
    targets[bestIdx] = 1;
  }

  return { inside: true, targets, activeIndex: bestIdx };
}

export const IMAGINATION_CYCLE_DURATION_SEC = 1.78;
export const IMAGINATION_RETRIGGER_MIN_SEC = 1.28;

export interface ImaginationLetterCycleState {
  dissolve: number;
  aurora: number;
  opacity: number;
  active: boolean;
}

function smooth01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Evaluates a self-completing 3-stage per-letter hover cycle:
 * 1) 0.00s - 0.44s: letter organically dissolves into an aurora plume.
 * 2) 0.44s - 1.18s: letter remains gone while the aurora peaks and fades out.
 * 3) 1.14s - 1.78s: crisp solid letter gently fades back in.
 */
export function evaluateImaginationLetterCycle(
  elapsedSec: number,
): ImaginationLetterCycleState {
  if (
    !Number.isFinite(elapsedSec) ||
    elapsedSec <= 0 ||
    elapsedSec >= IMAGINATION_CYCLE_DURATION_SEC
  ) {
    return { dissolve: 0, aurora: 0, opacity: 1, active: false };
  }

  // Stage 1: letter dissolves into aurora
  if (elapsedSec < 0.44) {
    const p = smooth01(elapsedSec / 0.44);
    const aur = smooth01(elapsedSec / 0.38);
    return { dissolve: p, aurora: aur, opacity: 1, active: true };
  }

  // Stage 2: aurora holds briefly then fades out while letter is absent
  if (elapsedSec < 1.16) {
    const fadeT = elapsedSec < 0.56 ? 0 : smooth01((elapsedSec - 0.56) / 0.6);
    const aur = Math.max(0, 1 - fadeT);
    const fadeIn =
      elapsedSec > 1.12 ? smooth01((elapsedSec - 1.12) / 0.66) : 0;
    return {
      dissolve: fadeIn > 0 ? 0 : 1,
      aurora: aur,
      opacity: fadeIn,
      active: true,
    };
  }

  // Stage 3: clean solid letter fades back in
  const fadeIn = smooth01((elapsedSec - 1.12) / 0.66);
  return { dissolve: 0, aurora: 0, opacity: fadeIn, active: true };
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
    return `italic 600 ${Math.round(baseSize * 1.28 * 10) / 10}px ${serifFont}`;
  }
  if (kind === "imagination") {
    return `italic 600 ${Math.round(baseSize * 1.36 * 10) / 10}px ${serifFont}`;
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

  let imagLetterSpans: Array<{ minX: number; maxX: number }> = [];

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
        imag.ctx.font = font;
        imagLetterSpans = Array.from({ length: seg.text.length }, (_, k) => {
          const x0 = cursorX + imag.ctx.measureText(seg.text.slice(0, k)).width;
          const x1 =
            cursorX + imag.ctx.measureText(seg.text.slice(0, k + 1)).width;
          return {
            minX: Math.max(0, Math.min(1, x0 / width)),
            maxX: Math.max(0, Math.min(1, x1 / width)),
          };
        });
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
  const imaginationLetters: UvBounds[] =
    imagLetterSpans.length === IMAGINATION_LETTER_COUNT
      ? imagLetterSpans.map((span) => ({
          minX: span.minX,
          maxX: span.maxX,
          minY: imaginationBounds.minY,
          maxY: imaginationBounds.maxY,
        }))
      : buildDefaultLetterBounds(imaginationBounds);
  const skyBounds = findAlphaBounds(skyImg, width, height, {
    minX: 0.22,
    minY: 0.56,
    maxX: 0.40,
    maxY: 0.84,
  });

  return {
    data,
    width,
    height,
    imaginationBounds,
    imaginationLetters,
    skyBounds,
  };
}
