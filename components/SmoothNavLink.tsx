"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import {
  LAND_SEAMLESS_THRESHOLD,
  normalizeRoutePath,
  resolveRouteRealm,
  writePendingSkyPan,
} from "@/lib/sky-transitions";
import { useSky } from "./SkyContext";

interface SmoothNavLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
}

export function SmoothNavLink({ href, className, children }: SmoothNavLinkProps) {
  const router = useRouter();
  const pathname = normalizeRoutePath(usePathname() || "/");
  const {
    paused,
    reducedMotion,
    auroraActive,
    notFoundActive,
    isNotFoundActiveFor,
    currentCamPosRef,
    currentCamPagesRef,
    currentSceneTimeRef,
    currentDashboardSpanRef,
    setLeavingPath,
  } = useSky();
  const isNotFoundHere = isNotFoundActiveFor(pathname);
  const effectivePath =
    isNotFoundHere && resolveRouteRealm(pathname) !== "atmosphere"
      ? "/__404__"
      : pathname;
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = normalizeRoutePath(href);
      if (!isNotFoundHere && target === pathname) return;

      const isSeamlessGroundNav =
        !isNotFoundHere &&
        target === "/contact" &&
        currentCamPosRef.current >= LAND_SEAMLESS_THRESHOLD;
      if (isSeamlessGroundNav) {
        setLeavingPath(null);
        return;
      }

      event.preventDefault();
      setLeavingPath(effectivePath);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      const exitDelayMs = paused || reducedMotion ? 220 : 210;
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (isNotFoundHere || notFoundActive) {
          writePendingSkyPan({
            fromPath: "/__404__",
            toPath: target,
            fromCamPos: currentCamPosRef.current,
            fromCamPages: currentCamPagesRef.current,
            dashboardSpanPages: currentDashboardSpanRef.current,
            sceneTime: currentSceneTimeRef.current,
            auroraActive,
            ts: Date.now(),
          });
        }
        router.push(href);
      }, exitDelayMs);
    },
    [
      auroraActive,
      currentCamPagesRef,
      currentCamPosRef,
      currentDashboardSpanRef,
      currentSceneTimeRef,
      effectivePath,
      href,
      isNotFoundHere,
      notFoundActive,
      pathname,
      paused,
      reducedMotion,
      router,
      setLeavingPath,
    ],
  );

  return (
    <Link href={href} className={className} onClick={handleClick}>
      {children}
    </Link>
  );
}
