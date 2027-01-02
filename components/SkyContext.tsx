"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from "react";
import {
  DEFAULT_DASHBOARD_PAGES,
  normalizeRoutePath,
  readAndConsumePendingSkyPan,
  resolveRouteRealm,
  type PendingSkyPanPayload,
  type SkyRouteRealm,
} from "@/lib/sky-transitions";

export type WanderMode = "none" | "gallery" | "space";

export interface SkyWanderBridge {
  active: boolean;
  mode: WanderMode;
  camX: number;
  camY: number;
  cloudDensity: number;
  onManualMove: (() => void) | null;
}

export interface MeadowEffectBridge {
  sunBloomTarget: number;
  sunBloom: number;
  seedPulseSeq: number;
  sendBurst: number;
  planeActive: boolean;
  planeProgress: number;
}

export interface SkyState {
  paused: boolean;
  reducedMotion: boolean;
  webglFailed: boolean;
  cue: string;
  altitudeKm: number;
  layerName: string;
  auroraActive: boolean;
  routeRealm: SkyRouteRealm;
  transitionDir: -1 | 0 | 1;
  panDistance: number;
  panDurationMs: number;
  isTransitioning: boolean;
  leavingPath: string | null;
  notFoundActive: boolean;
  notFoundPath: string | null;
  currentCamPosRef: MutableRefObject<number>;
  currentCamPagesRef: MutableRefObject<number>;
  currentSceneTimeRef: MutableRefObject<number>;
  currentDashboardSpanRef: MutableRefObject<number>;
  wanderStateRef: MutableRefObject<SkyWanderBridge>;
  meadowEffectRef: MutableRefObject<MeadowEffectBridge>;
  togglePaused: () => void;
  toggleAurora: () => void;
  setCue: (cue: string) => void;
  setWebglFailed: (failed: boolean) => void;
  setAtmosphere: (altitudeKm: number, layerName: string) => void;
  setAuroraActive: (active: boolean) => void;
  setLeavingPath: (path: string | null) => void;
  setNotFoundActive: (active: boolean) => void;
  isNotFoundActiveFor: (pathname: string) => boolean;
  consumeInitialSkyPan: (expectedPath: string) => PendingSkyPanPayload | null;
  setMeadowSunBloom: (active: boolean) => void;
  pulseMeadowSeeds: () => void;
  triggerContactSend: () => void;
  setTransitionState: (
    realm: SkyRouteRealm,
    dir: -1 | 0 | 1,
    active: boolean,
    panDistance?: number,
    panDurationMs?: number,
  ) => void;
}

const SkyContext = createContext<SkyState | null>(null);

export function SkyProvider({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [cue, setCue] = useState("Starfield and stratosphere limb");
  const [altitudeKm, setAltitudeKm] = useState(85.0);
  const [layerName, setLayerName] = useState("Outer Space");
  const [auroraActive, setAuroraActive] = useState(false);
  const [routeRealm, setRouteRealm] = useState<SkyRouteRealm>("dashboard");
  const [transitionDir, setTransitionDir] = useState<-1 | 0 | 1>(0);
  const [panDistance, setPanDistance] = useState(0);
  const [panDurationMs, setPanDurationMs] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [leavingPath, setLeavingPath] = useState<string | null>(null);
  const [notFoundActive, setNotFoundActiveState] = useState(false);
  const [notFoundPath, setNotFoundPath] = useState<string | null>(null);

  const currentCamPosRef = useRef<number>(0);
  const currentCamPagesRef = useRef<number>(0);
  const currentSceneTimeRef = useRef<number>(4.2);
  const currentDashboardSpanRef = useRef<number>(DEFAULT_DASHBOARD_PAGES);
  const handoffLoadedRef = useRef<boolean>(false);
  const handoffPanRef = useRef<PendingSkyPanPayload | null>(null);
  const lastSeedPulseMsRef = useRef<number>(0);

  const wanderStateRef = useRef<SkyWanderBridge>({
    active: false,
    mode: "none",
    camX: 0,
    camY: 0,
    cloudDensity: 0,
    onManualMove: null,
  });

  const meadowEffectRef = useRef<MeadowEffectBridge>({
    sunBloomTarget: 0,
    sunBloom: 0,
    seedPulseSeq: 0,
    sendBurst: 0,
    planeActive: false,
    planeProgress: 0,
  });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const togglePaused = useCallback(() => {
    setPaused((current) => !current);
  }, []);

  const toggleAurora = useCallback(() => {
    setAuroraActive((current) => !current);
  }, []);

  const setAtmosphere = useCallback((nextAlt: number, nextLayer: string) => {
    setAltitudeKm((prev) => (prev === nextAlt ? prev : nextAlt));
    setLayerName((prev) => (prev === nextLayer ? prev : nextLayer));
  }, []);

  const setNotFoundActive = useCallback((active: boolean) => {
    setNotFoundActiveState(active);
    if (active && typeof window !== "undefined") {
      setNotFoundPath(normalizeRoutePath(window.location.pathname || "/"));
    } else if (!active) {
      setNotFoundPath(null);
    }
  }, []);

  const isNotFoundActiveFor = useCallback(
    (pathname: string) => {
      const clean = normalizeRoutePath(pathname);
      if (resolveRouteRealm(clean) === "atmosphere") return true;
      return notFoundActive && notFoundPath !== null && notFoundPath === clean;
    },
    [notFoundActive, notFoundPath],
  );

  const consumeInitialSkyPan = useCallback((expectedPath: string) => {
    if (!handoffLoadedRef.current) {
      handoffLoadedRef.current = true;
      handoffPanRef.current = readAndConsumePendingSkyPan(expectedPath);
    }
    const cached = handoffPanRef.current;
    if (!cached) return null;
    return normalizeRoutePath(cached.toPath) === normalizeRoutePath(expectedPath)
      ? cached
      : null;
  }, []);

  const setMeadowSunBloom = useCallback((active: boolean) => {
    meadowEffectRef.current.sunBloomTarget = active ? 1 : 0;
  }, []);

  const pulseMeadowSeeds = useCallback(() => {
    const now = performance.now();
    if (now - lastSeedPulseMsRef.current < 420) return;
    lastSeedPulseMsRef.current = now;
    meadowEffectRef.current.seedPulseSeq += 1;
  }, []);

  const triggerContactSend = useCallback(() => {
    meadowEffectRef.current.sendBurst = 1.0;
    meadowEffectRef.current.sunBloom = Math.max(meadowEffectRef.current.sunBloom, 0.85);
    meadowEffectRef.current.seedPulseSeq += 1;
    meadowEffectRef.current.planeActive = true;
    meadowEffectRef.current.planeProgress = 0;
  }, []);

  const setTransitionState = useCallback(
    (
      realm: SkyRouteRealm,
      dir: -1 | 0 | 1,
      active: boolean,
      distance = 0,
      durationMs = 0,
    ) => {
      setRouteRealm((prev) => (prev === realm ? prev : realm));
      setTransitionDir((prev) => (prev === dir ? prev : dir));
      setPanDistance((prev) => (prev === distance ? prev : distance));
      setPanDurationMs((prev) => (prev === durationMs ? prev : durationMs));
      setIsTransitioning((prev) => (prev === active ? prev : active));
    },
    [],
  );

  const value = useMemo<SkyState>(
    () => ({
      paused,
      reducedMotion,
      webglFailed,
      cue,
      altitudeKm,
      layerName,
      auroraActive,
      routeRealm,
      transitionDir,
      panDistance,
      panDurationMs,
      isTransitioning,
      leavingPath,
      notFoundActive,
      notFoundPath,
      currentCamPosRef,
      currentCamPagesRef,
      currentSceneTimeRef,
      currentDashboardSpanRef,
      wanderStateRef,
      meadowEffectRef,
      togglePaused,
      toggleAurora,
      setCue,
      setWebglFailed,
      setAtmosphere,
      setAuroraActive,
      setLeavingPath,
      setNotFoundActive,
      isNotFoundActiveFor,
      consumeInitialSkyPan,
      setMeadowSunBloom,
      pulseMeadowSeeds,
      triggerContactSend,
      setTransitionState,
    }),
    [
      paused,
      reducedMotion,
      webglFailed,
      cue,
      altitudeKm,
      layerName,
      auroraActive,
      routeRealm,
      transitionDir,
      panDistance,
      panDurationMs,
      isTransitioning,
      leavingPath,
      notFoundActive,
      notFoundPath,
      togglePaused,
      toggleAurora,
      setAtmosphere,
      setNotFoundActive,
      isNotFoundActiveFor,
      consumeInitialSkyPan,
      setMeadowSunBloom,
      pulseMeadowSeeds,
      triggerContactSend,
      setTransitionState,
    ],
  );

  return <SkyContext.Provider value={value}>{children}</SkyContext.Provider>;
}

export function useSky(): SkyState {
  const ctx = useContext(SkyContext);
  if (!ctx) {
    throw new Error("useSky must be used within SkyProvider");
  }
  return ctx;
}
