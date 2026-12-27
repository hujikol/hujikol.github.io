"use client";

import { LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useSky } from "./SkyContext";

export function MotionShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { transitionDir, panDistance, panDurationMs } = useSky();

  const yOffset = Math.round(16 + Math.min(panDistance, 1.4) * 28);
  // Camera panning UP (transitionDir > 0) shifts incoming content DOWN into view from above (-yOffset),
  // and camera panning DOWN (transitionDir < 0) shifts incoming content UP into view from below (+yOffset).
  const initial =
    transitionDir > 0
      ? { opacity: 0, y: -yOffset }
      : transitionDir < 0
        ? { opacity: 0, y: yOffset }
        : { opacity: 0.94, y: 8 };

  const duration =
    transitionDir === 0
      ? 0.32
      : Math.max(0.42, Math.min(1.05, (panDurationMs || 620) / 1000 * 0.82));

  const ease =
    transitionDir === 0
      ? ([0.22, 1, 0.36, 1] as const)
      : ([0.65, 0, 0.35, 1] as const);

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <m.div
          key={pathname}
          initial={initial}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration, ease }}
        >
          {children}
        </m.div>
      </MotionConfig>
    </LazyMotion>
  );
}
