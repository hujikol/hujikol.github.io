"use client";

import { LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import {
  LAND_SEAMLESS_THRESHOLD,
  computeContentRevealDelaySec,
  normalizeRoutePath,
  resolveCameraPanPlan,
  resolveRouteRealm,
} from "@/lib/sky-transitions";
import { useSky } from "./SkyContext";

export function MotionShell({ children }: { children: ReactNode }) {
  const pathname = normalizeRoutePath(usePathname() || "/");
  const {
    leavingPath,
    setLeavingPath,
    notFoundActive,
    currentCamPosRef,
    paused,
    reducedMotion,
  } = useSky();
  const effectivePath =
    notFoundActive && resolveRouteRealm(pathname) !== "atmosphere"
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

  useEffect(() => {
    setLeavingPath(null);
  }, [effectivePath, setLeavingPath]);

  const staticMode = paused || reducedMotion;
  const isLeavingThisRoute =
    leavingPath === effectivePath || leavingPath === pathname;
  const { dir, distance, durationMs, seamlessGround } = entryPlanRef.current;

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

  const revealDelay = staticMode || seamlessGround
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
      : seamlessGround
        ? 0.26
        : dir === 0
          ? 0.44
          : 0.56;

  const animate = isLeavingThisRoute
    ? { opacity: 0, y: staticMode ? 0 : -8 }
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
