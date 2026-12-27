export type SkyRouteRealm = "dashboard" | "space" | "horizon" | "atmosphere";

export interface TransitionVector {
  fromRealm: SkyRouteRealm;
  toRealm: SkyRouteRealm;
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
  return "atmosphere";
}

export function getRealmAltitudeRank(realm: SkyRouteRealm): number {
  switch (realm) {
    case "space":
      return 2;
    case "dashboard":
      return 0;
    case "atmosphere":
      return -1;
    case "horizon":
      return -2;
  }
}

export function resolveTransitionVector(
  fromPath: string,
  toPath: string,
): TransitionVector {
  const fromNorm = normalizeRoutePath(fromPath);
  const toNorm = normalizeRoutePath(toPath);
  const fromRealm = resolveRouteRealm(fromNorm);
  const toRealm = resolveRouteRealm(toNorm);

  if (fromNorm === toNorm) {
    return {
      fromRealm,
      toRealm,
      direction: 0,
      durationMs: 0,
    };
  }

  const fromRank = getRealmAltitudeRank(fromRealm);
  const toRank = getRealmAltitudeRank(toRealm);
  const span = Math.abs(toRank - fromRank);
  const direction: -1 | 0 | 1 =
    toRank > fromRank ? 1 : toRank < fromRank ? -1 : 0;

  let durationMs = 740;
  if (span >= 3) {
    durationMs = 900;
  } else if (toRealm === "space" || toRealm === "horizon") {
    durationMs = 820;
  }

  return {
    fromRealm,
    toRealm,
    direction,
    durationMs,
  };
}

export function computeWhooshEnvelope(progress: number): {
  eased: number;
  intensity: number;
} {
  const p = Math.max(0, Math.min(1, progress));
  const eased =
    p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const intensity = Math.pow(Math.sin(p * Math.PI), 1.45);
  return { eased, intensity };
}
