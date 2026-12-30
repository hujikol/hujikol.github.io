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

export const SKY_ALBUM_TILE = {
  width: 2600,
  height: 1560,
} as const;

export interface SkyAlbumCoordinate {
  x: number;
  y: number;
  depth: number;
  tiltDeg: number;
  altKm: number;
}

export const SKY_ALBUM_COORDS: Record<string, SkyAlbumCoordinate> = {
  "human-interest": { x: 0, y: 0, depth: 1.0, tiltDeg: -1.1, altKm: 10.6 },
  "landscape-nature": { x: 760, y: -320, depth: 0.96, tiltDeg: 1.3, altKm: 12.1 },
  building: { x: -780, y: -270, depth: 1.02, tiltDeg: -0.9, altKm: 11.7 },
  experimental: { x: 640, y: 420, depth: 0.98, tiltDeg: 1.0, altKm: 8.6 },
  "phone-photography": { x: -660, y: 410, depth: 0.95, tiltDeg: -1.2, altKm: 8.8 },
};

export function wrapDelta(delta: number, period: number): number {
  const half = period * 0.5;
  return ((((delta + half) % period) + period) % period) - half;
}

export function getAlbumCoordinate(
  id: string,
  index: number,
): SkyAlbumCoordinate {
  const mapped = SKY_ALBUM_COORDS[id];
  if (mapped) {
    return mapped;
  }
  const angle = index * 1.2566370614359172;
  const rx = Math.round(Math.cos(angle) * 720);
  const ry = Math.round(Math.sin(angle) * 380);
  return {
    x: rx,
    y: ry,
    depth: 0.96 + (index % 3) * 0.03,
    tiltDeg: (index % 2 === 0 ? -1 : 1) * 1.0,
    altKm: computeCloudAltitudeKm(ry),
  };
}

export function wrapSkyOffset(
  worldX: number,
  worldY: number,
  camX: number,
  camY: number,
): { dx: number; dy: number } {
  return {
    dx: wrapDelta(worldX - camX, SKY_ALBUM_TILE.width),
    dy: wrapDelta(worldY - camY, SKY_ALBUM_TILE.height),
  };
}

export function findNearestAlbumIndex(
  albums: readonly { id: string }[],
  camX: number,
  camY: number,
): number {
  if (albums.length === 0) {
    return -1;
  }
  let bestIdx = 0;
  let bestDistSq = Number.POSITIVE_INFINITY;
  for (let i = 0; i < albums.length; i++) {
    const coord = getAlbumCoordinate(albums[i].id, i);
    const { dx, dy } = wrapSkyOffset(coord.x, coord.y, camX, camY);
    const distSq = dx * dx + dy * dy;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function computeInfiniteCloudAltitudeKm(camY: number): number {
  const wrappedY = wrapDelta(camY, SKY_ALBUM_TILE.height);
  const t = (wrappedY + SKY_ALBUM_TILE.height * 0.5) / SKY_ALBUM_TILE.height;
  const alt = 13.8 - t * 6.4;
  return Number(alt.toFixed(1));
}

export interface SpaceStarCoordinate {
  x: number;
  y: number;
  depth: number;
  ringRadius: number;
}

export const SPACE_WORLD_BOUNDS = {
  minX: -940,
  maxX: 960,
  minY: -440,
  maxY: 500,
} as const;

export const SPACE_PROJECT_COORDS: Record<string, SpaceStarCoordinate> = {
  "project-01": { x: -20, y: -120, depth: 1.03, ringRadius: 44 },
  "project-02": { x: 430, y: -230, depth: 0.97, ringRadius: 40 },
  "project-03": { x: 390, y: 110, depth: 1.01, ringRadius: 42 },
  "project-04": { x: -430, y: 115, depth: 0.98, ringRadius: 42 },
  "project-05": { x: -840, y: -70, depth: 0.96, ringRadius: 44 },
  "project-06": { x: 860, y: -50, depth: 0.96, ringRadius: 44 },
  "project-07": { x: -10, y: 270, depth: 1.02, ringRadius: 44 },
  "project-08": { x: -450, y: -250, depth: 0.99, ringRadius: 42 },
  "project-09": { x: 460, y: 420, depth: 0.97, ringRadius: 40 },
  "project-10": { x: -450, y: 425, depth: 0.99, ringRadius: 42 },
};

export function clampSpaceCamera(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.max(SPACE_WORLD_BOUNDS.minX, Math.min(SPACE_WORLD_BOUNDS.maxX, x)),
    y: Math.max(SPACE_WORLD_BOUNDS.minY, Math.min(SPACE_WORLD_BOUNDS.maxY, y)),
  };
}

/**
 * Clamps the deep-space camera to the active project constellation so
 * scrolling or dragging always leaves at least one project exposed in view.
 */
export function clampSpaceCameraToProjects(
  x: number,
  y: number,
  projects: readonly { id: string }[],
  viewportW = 1280,
  viewportH = 800,
): { x: number; y: number } {
  if (projects.length === 0) {
    return clampSpaceCamera(x, y);
  }
  const coords = projects.map((p, idx) => getProjectStarCoordinate(p.id, idx));
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const c of coords) {
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
  }

  // Allow slight breathing margin around the outermost project while ensuring it stays well inside the screen.
  const marginX = Math.max(80, Math.min(200, viewportW * 0.16));
  const marginY = Math.max(60, Math.min(140, viewportH * 0.15));
  let cx = Math.max(minX - marginX, Math.min(maxX + marginX, x));
  let cy = Math.max(minY - marginY, Math.min(maxY + marginY, y));

  // Verify the nearest project remains clearly visible inside the viewport.
  let bestCoord = coords[0];
  let bestDistSq = Number.POSITIVE_INFINITY;
  for (const c of coords) {
    const dx = c.x - cx;
    const dy = c.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestCoord = c;
    }
  }
  const maxOffsetX = Math.max(120, viewportW * 0.34);
  const maxOffsetY = Math.max(90, viewportH * 0.3);
  const dx = cx - bestCoord.x;
  const dy = cy - bestCoord.y;
  if (Math.abs(dx) > maxOffsetX) {
    cx = bestCoord.x + Math.sign(dx) * maxOffsetX;
  }
  if (Math.abs(dy) > maxOffsetY) {
    cy = bestCoord.y + Math.sign(dy) * maxOffsetY;
  }
  return { x: cx, y: cy };
}

export function getProjectStarCoordinate(
  id: string,
  index: number,
): SpaceStarCoordinate {
  const mapped = SPACE_PROJECT_COORDS[id];
  if (mapped) {
    return mapped;
  }
  const angle = index * 1.0471975511965976 + 0.4;
  return {
    x: Math.round(Math.cos(angle) * 420),
    y: Math.round(Math.sin(angle) * 250),
    depth: 0.98,
    ringRadius: 40,
  };
}

export function findNearestProjectIndex(
  projects: readonly { id: string }[],
  camX: number,
  camY: number,
): number {
  if (projects.length === 0) {
    return -1;
  }
  let bestIdx = 0;
  let bestDistSq = Number.POSITIVE_INFINITY;
  for (let i = 0; i < projects.length; i++) {
    const coord = getProjectStarCoordinate(projects[i].id, i);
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

export function formatSpaceCoordinates(x: number, y: number): string {
  const rx = Math.round(x);
  const ry = Math.round(-y);
  if (Math.abs(rx) < 8 && Math.abs(ry) < 8) {
    return "CENTER / 0, 0";
  }
  const sx = rx >= 0 ? `+${rx}` : `${rx}`;
  const sy = ry >= 0 ? `+${ry}` : `${ry}`;
  return `DRIFT ${sx}, ${sy}`;
}
