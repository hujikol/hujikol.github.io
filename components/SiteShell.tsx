"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { SITE_PROFILE } from "@/lib/portfolio-data";
import { LAND_SEAMLESS_THRESHOLD, normalizeRoutePath } from "@/lib/sky-transitions";
import { useSky } from "./SkyContext";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard" },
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
    cue,
    altitudeKm,
    layerName,
    currentCamPosRef,
    togglePaused,
    setLeavingPath,
    setMeadowSunBloom,
    pulseMeadowSeeds,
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
    if (isFullStageRoute) {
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
  }, [isFullStageRoute, pathname]);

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
      if (target === pathname) return;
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

  const handleMeadowEnter = () => {
    setMeadowSunBloom(true);
    pulseMeadowSeeds();
  };

  const handleMeadowLeave = () => {
    setMeadowSunBloom(false);
  };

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
            <div
              className="header-telemetry"
              title={`${layerName}, ${altitudeKm.toFixed(1)} kilometers altitude, ${cue}`}
            >
              <span
                className={
                  motionPaused ? "status-dot status-dot-idle" : "status-dot"
                }
                aria-hidden="true"
              />
              <span className="header-telemetry-zone">{layerName}</span>
              <span className="header-telemetry-sep" aria-hidden="true">
                ·
              </span>
              <span className="header-telemetry-alt">
                {Math.round(altitudeKm)} kilometers
              </span>
            </div>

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

      {!isFullStageRoute ? (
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

      {!isFullStageRoute ? (
        isGroundRoute ? (
          <footer className="site-footer site-footer-ground">
            <div className="footer-inner footer-minimal">
              <div className="footer-minimal-left">
                <span className="footer-name">{SITE_PROFILE.name}</span>
                <span className="footer-meta">
                  {SITE_PROFILE.role} / {SITE_PROFILE.location} / &copy; 2026
                </span>
              </div>
            </div>
          </footer>
        ) : (
          <footer className="site-footer site-footer-land">
            <div className="land-footer-main">
              <p className="eyebrow contact-eyebrow">
                Open Meadow · Back on solid ground
              </p>
              <h2 className="land-footer-heading">Let&apos;s work together</h2>
              <p className="land-footer-lead">
                Available for Business Analyst, Systems Analyst, and Technical
                Analyst roles in Jakarta or remote.
              </p>

              <div className="land-footer-actions">
                <Link
                  href="/contact"
                  className="btn-meadow-primary"
                  onPointerEnter={handleMeadowEnter}
                  onPointerLeave={handleMeadowLeave}
                  onFocus={handleMeadowEnter}
                  onBlur={handleMeadowLeave}
                  onClick={(event) => handleSmoothNav(event, "/contact")}
                >
                  Start a conversation
                  <span aria-hidden="true">&#8599;</span>
                </Link>
              </div>

              <nav
                className="land-footer-channels"
                aria-label="Direct contact channels"
              >
                <a
                  href={`mailto:${SITE_PROFILE.email}`}
                  className="breeze-link land-breeze-link"
                  onPointerEnter={handleMeadowEnter}
                  onPointerLeave={handleMeadowLeave}
                  onFocus={handleMeadowEnter}
                  onBlur={handleMeadowLeave}
                >
                  <span className="breeze-link-text">Email</span>
                  <span className="breeze-link-arrow" aria-hidden="true">
                    &#8599;
                  </span>
                  <span className="breeze-sun-filament" aria-hidden="true" />
                </a>
                <a
                  href={SITE_PROFILE.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="breeze-link land-breeze-link"
                  onPointerEnter={handleMeadowEnter}
                  onPointerLeave={handleMeadowLeave}
                  onFocus={handleMeadowEnter}
                  onBlur={handleMeadowLeave}
                >
                  <span className="breeze-link-text">LinkedIn</span>
                  <span className="breeze-link-arrow" aria-hidden="true">
                    &#8599;
                  </span>
                  <span className="breeze-sun-filament" aria-hidden="true" />
                </a>
                <a
                  href={SITE_PROFILE.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="breeze-link land-breeze-link"
                  onPointerEnter={handleMeadowEnter}
                  onPointerLeave={handleMeadowLeave}
                  onFocus={handleMeadowEnter}
                  onBlur={handleMeadowLeave}
                >
                  <span className="breeze-link-text">GitHub</span>
                  <span className="breeze-link-arrow" aria-hidden="true">
                    &#8599;
                  </span>
                  <span className="breeze-sun-filament" aria-hidden="true" />
                </a>
                <a
                  href={SITE_PROFILE.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="breeze-link land-breeze-link"
                  onPointerEnter={handleMeadowEnter}
                  onPointerLeave={handleMeadowLeave}
                  onFocus={handleMeadowEnter}
                  onBlur={handleMeadowLeave}
                >
                  <span className="breeze-link-text">Instagram</span>
                  <span className="breeze-link-arrow" aria-hidden="true">
                    &#8599;
                  </span>
                  <span className="breeze-sun-filament" aria-hidden="true" />
                </a>
              </nav>
            </div>

            <div className="land-footer-bar">
              <div className="footer-inner footer-minimal">
                <div className="footer-minimal-left">
                  <span className="footer-name">{SITE_PROFILE.name}</span>
                  <span className="footer-meta">
                    {SITE_PROFILE.role} / {SITE_PROFILE.location} / &copy; 2026
                  </span>
                </div>
              </div>
            </div>
          </footer>
        )
      ) : null}
    </div>
  );
}
