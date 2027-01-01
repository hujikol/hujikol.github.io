"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { LAND_SEAMLESS_THRESHOLD, normalizeRoutePath, resolveRouteRealm } from "@/lib/sky-transitions";
import { useSky } from "./SkyContext";

interface SmoothNavLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
}

export function SmoothNavLink({ href, className, children }: SmoothNavLinkProps) {
  const router = useRouter();
  const pathname = normalizeRoutePath(usePathname() || "/");
  const { paused, reducedMotion, notFoundActive, currentCamPosRef, setLeavingPath } = useSky();
  const effectivePath =
    notFoundActive && resolveRouteRealm(pathname) !== "atmosphere"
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
      if (!notFoundActive && target === pathname) return;

      const isSeamlessGroundNav =
        !notFoundActive &&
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
        router.push(href);
      }, exitDelayMs);
    },
    [currentCamPosRef, effectivePath, href, notFoundActive, pathname, paused, reducedMotion, router, setLeavingPath],
  );

  return (
    <Link href={href} className={className} onClick={handleClick}>
      {children}
    </Link>
  );
}
