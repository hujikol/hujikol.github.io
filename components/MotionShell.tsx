"use client";

import { LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  HANDOFF_PAN_START_DELAY_MS,
  LAND_SEAMLESS_THRESHOLD,
  computeContentRevealDelaySec,
  normalizeRoutePath,
  resolveCameraPanPlan,
  resolveRouteRealm,
} from "@/lib/sky-transitions";
import { useSky } from "./SkyContext";

interface HandoffEntryState {
  phase: "idle" | "waiting" | "revealing";
  dir: -1 | 0 | 1;
  distance: number;
  durationMs: number;
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function MotionShell({ children }: { children: ReactNode }) {
  const pathname = normalizeRoutePath(usePathname() || "/");
  const {
    leavingPath,
    setLeavingPath,
    isNotFoundActiveFor,
    consumeInitialSkyPan,
    currentCamPosRef,
    paused,
    reducedMotion,
  } = useSky();
  const isNotFoundHere = isNotFoundActiveFor(pathname);
  const effectivePath =
    isNotFoundHere && resolveRouteRealm(pathname) !== "atmosphere"
      ? "/__404__"
      : pathname;

  const lastPathRef = useRef(effectivePath);
  const hasNavigatedRef = useRef(false);
  const entryPlanRef = useRef<{
    dir: -1 | 0 | 1;
    distance: number;
    durationMs: number;
    seamlessGround: boolean;
  }>({ dir: 0, distance: 0, durationMs: 0, seamlessGround: false });

  const [handoffState, setHandoffState] = useState<HandoffEntryState>({
    phase: "idle",
    dir: 0,
    distance: 0,
    durationMs: 0,
  });

  if (lastPathRef.current !== effectivePath) {
    hasNavigatedRef.current = true;
    const fromCam = currentCamPosRef.current;
    const plan = resolveCameraPanPlan(
      lastPathRef.current,
      effectivePath,
      fromCam,
    );
    entryPlanRef.current = {
      dir: plan.direction,
      distance: plan.distance,
      durationMs: plan.durationMs,
      seamlessGround:
        plan.direction === 0 &&
        resolveRouteRealm(effectivePath) === "ground" &&
        fromCam >= LAND_SEAMLESS_THRESHOLD,
    };
    lastPathRef.current = effectivePath;
  }

  // Handle cross-document pan handoff once on initial mount (e.g. navigating from 404 deep space to / or /contact).
  useIsomorphicLayoutEffect(() => {
    if (hasNavigatedRef.current) return;
    const pending = consumeInitialSkyPan(effectivePath);
    if (!pending) return;
    const prefersReducedAtMount =
      paused ||
      reducedMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedAtMount) {
      document.documentElement.classList.remove("is-pan-handoff-space");
      return;
    }
    const plan = resolveCameraPanPlan(
      pending.fromPath,
      effectivePath,
      pending.fromCamPos,
    );
    if (plan.direction === 0) {
      return;
    }
    setHandoffState({
      phase: "waiting",
      dir: plan.direction,
      distance: plan.distance,
      durationMs: plan.durationMs,
    });

    let revealTimer: number | null = null;
    const scheduleReveal = (delayMs: number, durationMs: number) => {
      if (revealTimer !== null) window.clearTimeout(revealTimer);
      const revealAtMs = Math.max(120, Math.round(delayMs + durationMs * 0.9));
      revealTimer = window.setTimeout(() => {
        revealTimer = null;
        setHandoffState((prev) =>
          prev.phase === "waiting" ? { ...prev, phase: "revealing" } : prev,
        );
      }, revealAtMs);
    };

    const onPanStarted = (event: Event) => {
      const detail = (event as CustomEvent<{ durationMs?: number; delayMs?: number }>).detail;
      scheduleReveal(
        typeof detail?.delayMs === "number" ? detail.delayMs : HANDOFF_PAN_START_DELAY_MS,
        typeof detail?.durationMs === "number" ? detail.durationMs : plan.durationMs,
      );
    };

    // Fallback in case WebGL fails to initialize on a headless/unsupported device.
    const fallbackTimer = window.setTimeout(() => {
      setHandoffState((prev) =>
        prev.phase === "waiting" ? { ...prev, phase: "revealing" } : prev,
      );
    }, Math.max(4000, plan.durationMs + 3200));

    window.addEventListener("sky-handoff-pan-started", onPanStarted);
    return () => {
      window.removeEventListener("sky-handoff-pan-started", onPanStarted);
      if (revealTimer !== null) window.clearTimeout(revealTimer);
      window.clearTimeout(fallbackTimer);
    };
    // Intentionally scoped to initial mount/path before SPA navigation (hasNavigatedRef guards re-runs).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consumeInitialSkyPan, effectivePath]);

  useEffect(() => {
    if ((paused || reducedMotion) && handoffState.phase === "waiting") {
      document.documentElement.classList.remove("is-pan-handoff-space");
      setHandoffState({ phase: "idle", dir: 0, distance: 0, durationMs: 0 });
    }
  }, [paused, reducedMotion, handoffState.phase]);

  useEffect(() => {
    setLeavingPath(null);
    if (hasNavigatedRef.current) {
      setHandoffState((prev) =>
        prev.phase === "idle"
          ? prev
          : { phase: "idle", dir: 0, distance: 0, durationMs: 0 },
      );
    }
  }, [effectivePath, setLeavingPath]);

  const staticMode = paused || reducedMotion;
  const isLeavingThisRoute =
    leavingPath === effectivePath || leavingPath === pathname;
  const activeHandoff = !staticMode && handoffState.phase !== "idle";
  const dir = activeHandoff ? handoffState.dir : entryPlanRef.current.dir;
  const distance = activeHandoff
    ? handoffState.distance
    : entryPlanRef.current.distance;
  const durationMs = activeHandoff
    ? handoffState.durationMs
    : entryPlanRef.current.durationMs;
  const seamlessGround = activeHandoff
    ? false
    : entryPlanRef.current.seamlessGround;

  const yOffset = staticMode
    ? 0
    : Math.round(14 + Math.min(distance, 1.5) * 18);

  const initial = staticMode
    ? hasNavigatedRef.current
      ? { opacity: 0, y: 0 }
      : { opacity: 1, y: 0 }
    : seamlessGround
      ? { opacity: 0, y: 0 }
      : dir > 0
        ? { opacity: 0, y: -yOffset }
        : dir < 0
          ? { opacity: 0, y: yOffset }
          : { opacity: 0, y: 10 };

  const revealDelay =
    staticMode || seamlessGround || activeHandoff
      ? 0
      : dir === 0
        ? 0.06
        : computeContentRevealDelaySec(durationMs);

  const duration = staticMode
    ? isLeavingThisRoute
      ? 0.21
      : 0.34
    : isLeavingThisRoute
      ? 0.22
      : handoffState.phase === "waiting"
        ? 0.01
        : seamlessGround
          ? 0.26
          : dir === 0
            ? 0.44
            : 0.56;

  const animate = isLeavingThisRoute
    ? { opacity: 0, y: staticMode ? 0 : -8 }
    : handoffState.phase === "waiting"
      ? { opacity: 0, y: dir > 0 ? -yOffset : yOffset }
      : { opacity: 1, y: 0 };

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <m.div
          key={effectivePath}
          className={
            isLeavingThisRoute
              ? "route-motion-frame is-route-leaving"
              : "route-motion-frame"
          }
          initial={initial}
          animate={animate}
          transition={{
            duration,
            delay: isLeavingThisRoute ? 0 : revealDelay,
            ease: [0.42, 0, 0.58, 1],
          }}
        >
          {children}
        </m.div>
      </MotionConfig>
    </LazyMotion>
  );
}
