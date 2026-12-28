"use client";

import { LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import {
  computeContentRevealDelaySec,
  normalizeRoutePath,
  resolveCameraPanPlan,
} from "@/lib/sky-transitions";
import { useSky } from "./SkyContext";

export function MotionShell({ children }: { children: ReactNode }) {
  const pathname = normalizeRoutePath(usePathname() || "/");
  const {
    leavingPath,
    setLeavingPath,
    currentCamPosRef,
    paused,
    reducedMotion,
  } = useSky();

  const lastPathRef = useRef(pathname);
  const entryPlanRef = useRef<{
    dir: -1 | 0 | 1;
    distance: number;
    durationMs: number;
  }>({ dir: 0, distance: 0, durationMs: 0 });

  if (lastPathRef.current !== pathname) {
    const plan = resolveCameraPanPlan(
      lastPathRef.current,
      pathname,
      currentCamPosRef.current,
    );
    entryPlanRef.current = {
      dir: plan.direction,
      distance: plan.distance,
      durationMs: plan.durationMs,
    };
    lastPathRef.current = pathname;
  }

  useEffect(() => {
    setLeavingPath(null);
  }, [pathname, setLeavingPath]);

  const staticMode = paused || reducedMotion;
  const isLeavingThisRoute = leavingPath === pathname;
  const { dir, distance, durationMs } = entryPlanRef.current;

  const yOffset = staticMode
    ? 0
    : Math.round(14 + Math.min(distance, 1.5) * 18);

  const initial = staticMode
    ? { opacity: 1, y: 0 }
    : dir > 0
      ? { opacity: 0, y: -yOffset }
      : dir < 0
        ? { opacity: 0, y: yOffset }
        : { opacity: 0, y: 10 };

  const revealDelay = staticMode
    ? 0
    : dir === 0
      ? 0.06
      : computeContentRevealDelaySec(durationMs);

  const duration = staticMode
    ? 0.14
    : isLeavingThisRoute
      ? 0.22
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
          key={pathname}
          className="route-motion-frame"
          initial={initial}
          animate={animate}
          transition={{
            duration,
            delay: isLeavingThisRoute ? 0 : revealDelay,
            ease: [0.45, 0, 0.55, 1],
          }}
        >
          {children}
        </m.div>
      </MotionConfig>
    </LazyMotion>
  );
}
