"use client";

import { LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { computeContentRevealDelaySec } from "@/lib/sky-transitions";
import { useSky } from "./SkyContext";

export function MotionShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const {
    transitionDir,
    panDistance,
    panDurationMs,
    navLeaving,
    setNavLeaving,
    paused,
    reducedMotion,
  } = useSky();

  useEffect(() => {
    setNavLeaving(false);
  }, [pathname, setNavLeaving]);

  const staticMode = paused || reducedMotion;
  const yOffset = staticMode
    ? 0
    : Math.round(14 + Math.min(panDistance, 1.5) * 20);

  const initial = staticMode
    ? { opacity: 1, y: 0 }
    : transitionDir > 0
      ? { opacity: 0, y: -yOffset }
      : transitionDir < 0
        ? { opacity: 0, y: yOffset }
        : { opacity: 0, y: 10 };

  const revealDelay = staticMode
    ? 0
    : transitionDir === 0
      ? 0.08
      : computeContentRevealDelaySec(panDurationMs);

  const duration = staticMode
    ? 0.14
    : navLeaving
      ? 0.24
      : transitionDir === 0
        ? 0.48
        : 0.68;

  const animate = navLeaving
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
            delay: navLeaving ? 0 : revealDelay,
            ease: [0.45, 0, 0.55, 1],
          }}
        >
          {children}
        </m.div>
      </MotionConfig>
    </LazyMotion>
  );
}
