"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface SkyState {
  paused: boolean;
  reducedMotion: boolean;
  webglFailed: boolean;
  cue: string;
  altitudeKm: number;
  layerName: string;
  togglePaused: () => void;
  setCue: (cue: string) => void;
  setWebglFailed: (failed: boolean) => void;
  setAtmosphere: (altitudeKm: number, layerName: string) => void;
}

const SkyContext = createContext<SkyState | null>(null);

export function SkyProvider({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [cue, setCue] = useState("Stratospheric cirrus");
  const [altitudeKm, setAltitudeKm] = useState(34.0);
  const [layerName, setLayerName] = useState("Stratosphere");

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
      togglePaused,
      setCue,
      setWebglFailed,
      setAtmosphere,
    }),
    [
      paused,
      reducedMotion,
      webglFailed,
      cue,
      altitudeKm,
      layerName,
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
