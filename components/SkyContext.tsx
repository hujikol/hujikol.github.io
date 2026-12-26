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
  wanderStateRef: MutableRefObject<SkyWanderBridge>;
  togglePaused: () => void;
  setCue: (cue: string) => void;
  setWebglFailed: (failed: boolean) => void;
  setAtmosphere: (altitudeKm: number, layerName: string) => void;
  setAuroraActive: (active: boolean) => void;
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

  const value = useMemo<SkyState>(
    () => ({
      paused,
      reducedMotion,
      webglFailed,
      cue,
      altitudeKm,
      layerName,
      auroraActive,
      wanderStateRef,
      togglePaused,
      setCue,
      setWebglFailed,
      setAtmosphere,
      setAuroraActive,
    }),
    [
      paused,
      reducedMotion,
      webglFailed,
      cue,
      altitudeKm,
      layerName,
      auroraActive,
      togglePaused,
      setAtmosphere,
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
