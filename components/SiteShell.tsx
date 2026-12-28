"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { LAND_SEAMLESS_THRESHOLD, normalizeRoutePath } from "@/lib/sky-transitions";
import { MeadowContactCallout } from "./MeadowContactCallout";
import { useSky } from "./SkyContext";

const NAV_ITEMS = [
  { href: "/projects", label: "Projects" },
  { href: "/gallery", label: "Gallery" },
  { href: "/contact", label: "Let's Work Together" },
] as const;

export function SiteShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = normalizeRoutePath(usePathname() || "/");
  const {
    paused,
    reducedMotion,
    webglFailed,
    currentCamPosRef,
    togglePaused,
    setLeavingPath,
    setMeadowSunBloom,
  } = useSky();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAscend, setShowAscend] = useState(false);
  const leaveTimerRef = useRef<number | null>(null);

  const motionPaused = paused || reducedMotion;
  const isWanderRoute = pathname === "/gallery";
  const isSpaceRoute = pathname === "/projects";
  const isGroundRoute = pathname === "/contact";
  const isFullStageRoute = isWanderRoute || isSpaceRoute;

  useEffect(() => {
    setMenuOpen(false);
    setLeavingPath(null);
    setMeadowSunBloom(false);
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  }, [pathname, setLeavingPath, setMeadowSunBloom]);

  useEffect(() => {
    return () => {
      setMeadowSunBloom(false);
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
    };
  }, [setMeadowSunBloom]);

  useEffect(() => {
    if (isFullStageRoute || isGroundRoute) {
      setShowAscend(false);
      return;
    }
    const checkScroll = () => {
      const threshold = Math.max(460, window.innerHeight * 0.85);
      setShowAscend(window.scrollY > threshold);
    };
    checkScroll();
    window.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [isFullStageRoute, isGroundRoute, pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const handleSmoothNav = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, href: string) => {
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
      // Close any open non-top-layer project detail overlay whenever header nav is clicked.
      window.dispatchEvent(new Event("close-project-detail"));
      if (target === pathname) {
        setMenuOpen(false);
        return;
      }
      const isSeamlessGroundNav =
        target === "/contact" &&
        currentCamPosRef.current >= LAND_SEAMLESS_THRESHOLD;
      if (isSeamlessGroundNav) {
        setMenuOpen(false);
        setLeavingPath(null);
        if (leaveTimerRef.current !== null) {
          window.clearTimeout(leaveTimerRef.current);
          leaveTimerRef.current = null;
        }
        return;
      }
      if (motionPaused) return;
      event.preventDefault();
      setMenuOpen(false);
      setLeavingPath(pathname);
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
      leaveTimerRef.current = window.setTimeout(() => {
        leaveTimerRef.current = null;
        router.push(href);
      }, 210);
    },
    [currentCamPosRef, motionPaused, pathname, router, setLeavingPath],
  );

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "instant" : "smooth",
    });
  };

  const layerClassName = [
    "site-layer",
    motionPaused ? "motion-paused" : "",
    isWanderRoute ? "site-layer-wander" : "",
    isSpaceRoute ? "site-layer-space site-layer-wander" : "",
    isGroundRoute ? "site-layer-ground" : "",
    webglFailed ? "sky-webgl-fallback" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={layerClassName}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="site-header">
        <div className="header-inner">
          <Link
            className="beacon-link"
            href="/"
            aria-label="Home, return to Dashboard"
            onClick={(event) => handleSmoothNav(event, "/")}
          >
            <span className="beacon-wave" aria-hidden="true" />
            <span className="beacon-dot" aria-hidden="true" />
          </Link>

          <nav className="desktop-nav" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={active ? "nav-link nav-link-active" : "nav-link"}
                  aria-current={active ? "page" : undefined}
                  onClick={(event) => handleSmoothNav(event, item.href)}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="header-controls">
            <button
              type="button"
              className="sky-toggle"
              disabled={reducedMotion}
              title={
                reducedMotion
                  ? "Sky animation is paused by your reduced-motion setting"
                  : motionPaused
                    ? "Resume sky animation"
                    : "Pause sky animation"
              }
              onClick={togglePaused}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 14 14"
                fill="currentColor"
                aria-hidden="true"
              >
                {motionPaused ? (
                  <polygon points="3,2 12,7 3,12" />
                ) : (
                  <>
                    <rect x="3" y="2" width="3" height="10" />
                    <rect x="8" y="2" width="3" height="10" />
                  </>
                )}
              </svg>
              <span>
                {reducedMotion ? "Sky static" : motionPaused ? "Play sky" : "Pause sky"}
              </span>
            </button>

            <button
              type="button"
              className="menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                {menuOpen ? (
                  <>
                    <line x1="4" y1="4" x2="14" y2="14" />
                    <line x1="14" y1="4" x2="4" y2="14" />
                  </>
                ) : (
                  <>
                    <line x1="2" y1="5" x2="16" y2="5" />
                    <line x1="2" y1="9" x2="16" y2="9" />
                    <line x1="2" y1="13" x2="16" y2="13" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>

        {menuOpen ? (
          <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    active ? "mobile-nav-link nav-link-active" : "mobile-nav-link"
                  }
                  aria-current={active ? "page" : undefined}
                  onClick={(event) => handleSmoothNav(event, item.href)}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}
      </header>

      <main id="main-content" className="page-main">
        {children}
      </main>

      {!isFullStageRoute && !isGroundRoute ? (
        <button
          type="button"
          className={showAscend ? "floating-ascend is-visible" : "floating-ascend"}
          aria-label="Ascend to top of page"
          aria-hidden={!showAscend || undefined}
          tabIndex={showAscend ? 0 : -1}
          onClick={scrollToTop}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M8 13V3" />
            <path d="M3.5 7.5L8 3l4.5 4.5" />
          </svg>
          <span>Ascend</span>
        </button>
      ) : null}

      {!isFullStageRoute && !isGroundRoute ? (
        <footer id="lets-work-together" className="site-footer site-footer-land">
          <MeadowContactCallout />
        </footer>
      ) : null}
    </div>
  );
}
