"use client";

import { LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useSky } from "./SkyContext";

export function MotionShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { transitionDir } = useSky();

  const initial =
    transitionDir > 0
      ? { opacity: 0, y: 34, scale: 0.96 }
      : transitionDir < 0
        ? { opacity: 0, y: -32, scale: 1.02 }
        : { opacity: 0.94, y: 8, scale: 1 };

  const duration = transitionDir === 0 ? 0.32 : 0.62;

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <m.div
          key={pathname}
          initial={initial}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </m.div>
      </MotionConfig>
    </LazyMotion>
  );
}
