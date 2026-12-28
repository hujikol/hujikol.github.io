export type SkyRouteRealm =
  | "dashboard"
  | "space"
  | "horizon"
  | "atmosphere"
  | "ground";

export const DEFAULT_DASHBOARD_PAGES = 2.6;
export const SPACE_CAM_POS = -0.38;
export const DASHBOARD_TOP_CAM_POS = 0.0;
export const ATMOSPHERE_CAM_POS = 0.46;
export const HORIZON_CAM_POS = 1.0;
export const GROUND_CAM_POS = 1.62;

export interface CameraPanPlan {
  fromRealm: SkyRouteRealm;
  toRealm: SkyRouteRealm;
  fromCamPos: number;
  toCamPos: number;
  distance: number;
  direction: -1 | 0 | 1;
  durationMs: number;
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
      return span * ATMOSPHERE_CAM_POS;
    case "horizon":
      return span;
    case "ground":
      return span + 1.55;
  }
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
  if (distance < 0.03) {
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
  const durationMs = Math.max(380, Math.min(1680, Math.round(380 + distance * 720)));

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

export function computePanEnvelope(progress: number): {
  eased: number;
  velocity: number;
} {
  const p = Math.max(0, Math.min(1, progress));
  const eased =
    p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const rawDeriv = p < 0.5 ? 12 * p * p : 12 * (1 - p) * (1 - p);
  const velocity = Math.max(0, Math.min(1, rawDeriv / 3));
  return { eased, velocity };
}
