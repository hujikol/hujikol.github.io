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
import type { SkyRouteRealm } from "@/lib/sky-transitions";

export interface SkyWanderBridge {
  active: boolean;
  camX: number;
  camY: number;
  cloudDensity: number;
  onManualMove: (() => void) | null;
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
  wanderStateRef: MutableRefObject<SkyWanderBridge>;
  togglePaused: () => void;
  setCue: (cue: string) => void;
  setWebglFailed: (failed: boolean) => void;
  setAtmosphere: (altitudeKm: number, layerName: string) => void;
  setAuroraActive: (active: boolean) => void;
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
  const [cue, setCue] = useState("Starfield & stratosphere limb");
  const [altitudeKm, setAltitudeKm] = useState(85.0);
  const [layerName, setLayerName] = useState("Outer Space");
  const [auroraActive, setAuroraActive] = useState(false);
  const [routeRealm, setRouteRealm] = useState<SkyRouteRealm>("dashboard");
  const [transitionDir, setTransitionDir] = useState<-1 | 0 | 1>(0);
  const [panDistance, setPanDistance] = useState(0);
  const [panDurationMs, setPanDurationMs] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const wanderStateRef = useRef<SkyWanderBridge>({
    active: false,
    camX: 0,
    camY: 0,
    cloudDensity: 0,
    onManualMove: null,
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

  const setAtmosphere = useCallback((nextAlt: number, nextLayer: string) => {
    setAltitudeKm((prev) => (prev === nextAlt ? prev : nextAlt));
    setLayerName((prev) => (prev === nextLayer ? prev : nextLayer));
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
      wanderStateRef,
      togglePaused,
      setCue,
      setWebglFailed,
      setAtmosphere,
      setAuroraActive,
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
      togglePaused,
      setAtmosphere,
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
