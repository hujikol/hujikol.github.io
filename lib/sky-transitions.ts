export type SkyRouteRealm =
  | "dashboard"
  | "space"
  | "horizon"
  | "atmosphere"
  | "ground";

export const DEFAULT_DASHBOARD_PAGES = 2.6;
export const SPACE_CAM_POS = -0.38;
export const DASHBOARD_TOP_CAM_POS = 0.0;
export const ATMOSPHERE_CAM_POS = SPACE_CAM_POS;
export const HORIZON_CAM_POS = 1.0;
export const GROUND_CAM_POS = 1.62;
export const LAND_SEAMLESS_THRESHOLD = GROUND_CAM_POS - 0.16;
export const PAN_START_DELAY_MS = 120;

export interface CameraPanPlan {
  fromRealm: SkyRouteRealm;
  toRealm: SkyRouteRealm;
  fromCamPos: number;
  toCamPos: number;
  distance: number;
  direction: -1 | 0 | 1;
  durationMs: number;
}

export interface FooterLandingCamera {
  camPos: number;
  camPages: number;
  contentSpanPages: number;
  landProgress: number;
}

export function normalizeRoutePath(path: string): string {
  const clean = path.endsWith(".html") ? path.slice(0, -5) : path;
  if (clean.length > 1 && clean.endsWith("/")) {
    return clean.slice(0, -1);
  }
  return clean || "/";
}

export function resolveRouteRealm(pathname: string): SkyRouteRealm {
  const clean = normalizeRoutePath(pathname);
  if (clean === "/") return "dashboard";
  if (clean === "/projects") return "space";
  if (clean === "/gallery") return "horizon";
  if (clean === "/contact") return "ground";
  return "atmosphere";
}

export function getRealmCamPos(realm: SkyRouteRealm): number {
  switch (realm) {
    case "space":
      return SPACE_CAM_POS;
    case "dashboard":
      return DASHBOARD_TOP_CAM_POS;
    case "atmosphere":
      return ATMOSPHERE_CAM_POS;
    case "horizon":
      return HORIZON_CAM_POS;
    case "ground":
      return GROUND_CAM_POS;
  }
}

export function getRealmCamPages(
  realm: SkyRouteRealm,
  dashboardSpanPages = DEFAULT_DASHBOARD_PAGES,
): number {
  const span = Math.max(1.8, Math.min(4.2, dashboardSpanPages));
  switch (realm) {
    case "space":
      return -0.95;
    case "dashboard":
      return 0.0;
    case "atmosphere":
      return -0.95;
    case "horizon":
      return span;
    case "ground":
      return span + 1.55;
  }
}

export function computeFooterLandingCamera(
  scrollY: number,
  maxScrollPx: number,
  viewportPx: number,
  contentStartCamPos: number,
  contentEndCamPos: number,
  dashboardSpanPages = DEFAULT_DASHBOARD_PAGES,
): FooterLandingCamera {
  const vh = Math.max(viewportPx, 1);
  const clampedFallbackSpan = Math.max(1.8, Math.min(4.2, dashboardSpanPages));
  if (maxScrollPx <= 1) {
    return {
      camPos: contentStartCamPos,
      camPages: contentStartCamPos * clampedFallbackSpan,
      contentSpanPages: clampedFallbackSpan,
      landProgress: 0,
    };
  }
  const y = Math.max(0, Math.min(maxScrollPx, scrollY));
  const landScrollSpan = Math.min(maxScrollPx * 0.42, vh * 1.12);
  const contentScrollSpan = Math.max(maxScrollPx - landScrollSpan, 1);
  const contentSpanPages = Math.max(
    1.8,
    Math.min(4.2, contentScrollSpan / vh || clampedFallbackSpan),
  );

  if (y <= contentScrollSpan) {
    const t = y / contentScrollSpan;
    return {
      camPos: contentStartCamPos + (contentEndCamPos - contentStartCamPos) * t,
      camPages: y / vh,
      contentSpanPages,
      landProgress: 0,
    };
  }

  const rawLandT = Math.max(
    0,
    Math.min(1, (y - contentScrollSpan) / Math.max(landScrollSpan, 1)),
  );
  const settledT = Math.min(1, rawLandT / 0.82);
  const eased = settledT * settledT * (3 - 2 * settledT);
  const startPages = contentScrollSpan / vh;
  const endPages = getRealmCamPages("ground", contentSpanPages);

  return {
    camPos: contentEndCamPos + (GROUND_CAM_POS - contentEndCamPos) * eased,
    camPages: startPages + (endPages - startPages) * eased,
    contentSpanPages,
    landProgress: eased,
  };
}

export function resolveCameraPanPlan(
  fromPath: string,
  toPath: string,
  fromCamPosOverride?: number,
): CameraPanPlan {
  const fromNorm = normalizeRoutePath(fromPath);
  const toNorm = normalizeRoutePath(toPath);
  const fromRealm = resolveRouteRealm(fromNorm);
  const toRealm = resolveRouteRealm(toNorm);
  const fromCamPos =
    typeof fromCamPosOverride === "number" && Number.isFinite(fromCamPosOverride)
      ? Math.max(-0.5, Math.min(GROUND_CAM_POS, fromCamPosOverride))
      : getRealmCamPos(fromRealm);
  const toCamPos = getRealmCamPos(toRealm);

  if (fromNorm === toNorm) {
    return {
      fromRealm,
      toRealm,
      fromCamPos,
      toCamPos: fromCamPos,
      distance: 0,
      direction: 0,
      durationMs: 0,
    };
  }

  const delta = toCamPos - fromCamPos;
  const distance = Math.abs(delta);
  const isSeamlessGround =
    toRealm === "ground" && fromCamPos >= LAND_SEAMLESS_THRESHOLD;
  if (distance < 0.03 || isSeamlessGround) {
    return {
      fromRealm,
      toRealm,
      fromCamPos,
      toCamPos,
      distance: 0,
      direction: 0,
      durationMs: 0,
    };
  }

  // Smaller camPos = higher altitude (panning UP); larger camPos = lower altitude (panning DOWN).
  const direction: -1 | 1 = delta < 0 ? 1 : -1;
  const durationMs = Math.max(700, Math.min(1650, Math.round(620 + distance * 510)));

  return {
    fromRealm,
    toRealm,
    fromCamPos,
    toCamPos,
    distance,
    direction,
    durationMs,
  };
}

export function computeContentRevealDelaySec(panDurationMs: number): number {
  if (panDurationMs <= 0) return 0;
  return Number(((PAN_START_DELAY_MS + panDurationMs * 0.92) / 1000).toFixed(3));
}

export function computePanEnvelope(progress: number): {
  eased: number;
  velocity: number;
} {
  const p = Math.max(0, Math.min(1, progress));
  const eased = 0.5 - 0.5 * Math.cos(Math.PI * p);
  const velocity = Math.max(0, Math.min(1, Math.sin(Math.PI * p)));
  return { eased, velocity };
}

export const PENDING_SKY_PAN_STORAGE_KEY = "sky-pending-pan-v1";
export const PENDING_SKY_PAN_TTL_MS = 20000;
export const HANDOFF_PAN_START_DELAY_MS = 60;

export interface PendingSkyPanPayload {
  fromPath: string;
  toPath: string;
  fromCamPos: number;
  fromCamPages: number;
  dashboardSpanPages: number;
  sceneTime: number;
  auroraActive?: boolean;
  ts: number;
}

export function serializePendingSkyPan(payload: PendingSkyPanPayload): string {
  return JSON.stringify({
    fromPath: normalizeRoutePath(payload.fromPath),
    toPath: normalizeRoutePath(payload.toPath),
    fromCamPos: payload.fromCamPos,
    fromCamPages: payload.fromCamPages,
    dashboardSpanPages: payload.dashboardSpanPages,
    sceneTime: payload.sceneTime,
    auroraActive: payload.auroraActive === true,
    ts: payload.ts,
  });
}

export function parsePendingSkyPan(
  raw: string | null,
  expectedToPath: string,
  nowMs = Date.now(),
): PendingSkyPanPayload | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PendingSkyPanPayload> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (
      typeof parsed.fromPath !== "string" ||
      typeof parsed.toPath !== "string" ||
      typeof parsed.fromCamPos !== "number" ||
      typeof parsed.fromCamPages !== "number" ||
      typeof parsed.dashboardSpanPages !== "number" ||
      typeof parsed.sceneTime !== "number" ||
      typeof parsed.ts !== "number"
    ) {
      return null;
    }
    if (
      !Number.isFinite(parsed.fromCamPos) ||
      !Number.isFinite(parsed.fromCamPages) ||
      !Number.isFinite(parsed.dashboardSpanPages) ||
      !Number.isFinite(parsed.sceneTime) ||
      !Number.isFinite(parsed.ts)
    ) {
      return null;
    }
    const ageMs = nowMs - parsed.ts;
    if (ageMs < -1000 || ageMs > PENDING_SKY_PAN_TTL_MS) {
      return null;
    }
    const normExpected = normalizeRoutePath(expectedToPath);
    const normTo = normalizeRoutePath(parsed.toPath);
    if (normTo !== normExpected) {
      return null;
    }
    return {
      fromPath: normalizeRoutePath(parsed.fromPath),
      toPath: normTo,
      fromCamPos: Math.max(-0.5, Math.min(GROUND_CAM_POS, parsed.fromCamPos)),
      fromCamPages: parsed.fromCamPages,
      dashboardSpanPages: Math.max(1.8, Math.min(4.2, parsed.dashboardSpanPages)),
      sceneTime: Math.max(0, parsed.sceneTime),
      auroraActive: parsed.auroraActive === true,
      ts: parsed.ts,
    };
  } catch {
    return null;
  }
}

export function writePendingSkyPan(payload: PendingSkyPanPayload): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      PENDING_SKY_PAN_STORAGE_KEY,
      serializePendingSkyPan(payload),
    );
  } catch {
    // Ignore storage quota or privacy-mode restrictions.
  }
}

export function readAndConsumePendingSkyPan(
  expectedToPath: string,
): PendingSkyPanPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_SKY_PAN_STORAGE_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(PENDING_SKY_PAN_STORAGE_KEY);
    return parsePendingSkyPan(raw, expectedToPath, Date.now());
  } catch {
    return null;
  }
}
