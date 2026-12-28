import type { GalleryItem } from "./portfolio-data.ts";

export interface SkyPhotoCoordinate {
  x: number;
  y: number;
  depth: number;
  tiltDeg: number;
  altKm: number;
}

export const SKY_WORLD_BOUNDS = {
  minX: -1240,
  maxX: 1640,
  minY: -720,
  maxY: 780,
} as const;

export const SKY_PHOTO_COORDS: Record<string, SkyPhotoCoordinate> = {
  "hi-01": { x: 0, y: 0, depth: 1.0, tiltDeg: -0.6, altKm: 10.6 },
  "hi-02": { x: 480, y: -220, depth: 0.96, tiltDeg: 1.1, altKm: 11.8 },
  "hi-03": { x: -490, y: -170, depth: 1.03, tiltDeg: -1.0, altKm: 11.4 },
  "hi-04": { x: 410, y: 310, depth: 1.02, tiltDeg: 0.8, altKm: 8.9 },
  "hi-05": { x: -460, y: 300, depth: 0.95, tiltDeg: 1.2, altKm: 9.0 },
  "ln-01": { x: 930, y: -60, depth: 0.98, tiltDeg: -0.9, altKm: 10.9 },
  "ln-02": { x: 1380, y: -280, depth: 0.94, tiltDeg: 1.0, altKm: 12.1 },
  "ln-03": { x: 980, y: 380, depth: 1.01, tiltDeg: -0.7, altKm: 8.5 },
  "ln-04": { x: 1420, y: 210, depth: 0.96, tiltDeg: 0.9, altKm: 9.4 },
  "bd-01": { x: -930, y: -80, depth: 0.97, tiltDeg: -0.8, altKm: 11.0 },
  "bd-02": { x: -980, y: -470, depth: 1.02, tiltDeg: 1.1, altKm: 13.1 },
  "bd-03": { x: -1020, y: 410, depth: 0.95, tiltDeg: -1.1, altKm: 8.3 },
  "bd-04": { x: -120, y: -510, depth: 1.01, tiltDeg: 0.7, altKm: 13.3 },
  "ex-01": { x: 360, y: -560, depth: 0.95, tiltDeg: -0.9, altKm: 13.6 },
  "ex-02": { x: 890, y: -520, depth: 1.0, tiltDeg: 1.0, altKm: 13.4 },
  "ex-03": { x: -140, y: 540, depth: 0.96, tiltDeg: 0.8, altKm: 7.6 },
  "ph-01": { x: 340, y: 630, depth: 1.02, tiltDeg: -0.7, altKm: 7.1 },
  "ph-02": { x: 860, y: 660, depth: 0.97, tiltDeg: 0.9, altKm: 6.9 },
  "ph-03": { x: -640, y: 620, depth: 1.0, tiltDeg: -1.0, altKm: 7.2 },
  "ph-04": { x: 1390, y: 600, depth: 0.95, tiltDeg: 1.1, altKm: 7.3 },
};

export function getPhotoCoordinate(
  id: string,
  index: number,
): SkyPhotoCoordinate {
  const mapped = SKY_PHOTO_COORDS[id];
  if (mapped) {
    return mapped;
  }
  const angle = index * 2.399963229728653;
  const radius = 320 + index * 145;
  const rawX = Math.cos(angle) * radius;
  const rawY = Math.sin(angle) * radius * 0.62;
  const clamped = clampSkyCamera(rawX, rawY);
  return {
    x: Math.round(clamped.x),
    y: Math.round(clamped.y),
    depth: 0.95 + (index % 3) * 0.04,
    tiltDeg: (index % 2 === 0 ? -1 : 1) * 0.8,
    altKm: computeCloudAltitudeKm(clamped.y),
  };
}

export function clampSkyCamera(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.max(SKY_WORLD_BOUNDS.minX, Math.min(SKY_WORLD_BOUNDS.maxX, x)),
    y: Math.max(SKY_WORLD_BOUNDS.minY, Math.min(SKY_WORLD_BOUNDS.maxY, y)),
  };
}

export function findNearestPhotoIndex(
  items: readonly GalleryItem[],
  camX: number,
  camY: number,
): number {
  if (items.length === 0) {
    return -1;
  }
  let bestIdx = 0;
  let bestDistSq = Number.POSITIVE_INFINITY;
  for (let i = 0; i < items.length; i++) {
    const coord = getPhotoCoordinate(items[i].id, i);
    const dx = coord.x - camX;
    const dy = coord.y - camY;
    const distSq = dx * dx + dy * dy;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function formatSkyCoordinates(x: number, y: number): string {
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (Math.abs(rx) < 8 && Math.abs(ry) < 8) {
    return "ORIGIN / 000";
  }
  const horiz = `${rx >= 0 ? "E" : "W"} ${Math.abs(rx)}`;
  const vert = `${ry <= 0 ? "N" : "S"} ${Math.abs(ry)}`;
  return `${horiz} / ${vert}`;
}

export function computeCloudAltitudeKm(camY: number): number {
  const span = SKY_WORLD_BOUNDS.maxY - SKY_WORLD_BOUNDS.minY;
  const t = Math.max(0, Math.min(1, (camY - SKY_WORLD_BOUNDS.minY) / span));
  const alt = 14.5 + (6.2 - 14.5) * t;
  return Number(alt.toFixed(1));
}
