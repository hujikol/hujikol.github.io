"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { SITE_PROFILE } from "@/lib/portfolio-data";
import { useSky } from "./SkyContext";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard" },
  { href: "/projects", label: "Projects" },
  { href: "/gallery", label: "Gallery" },
  { href: "/contact", label: "Let's Work Together" },
] as const;

function normalizePath(path: string): string {
  const clean = path.endsWith(".html") ? path.slice(0, -5) : path;
  if (clean.length > 1 && clean.endsWith("/")) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = normalizePath(usePathname() || "/");
  const { paused, reducedMotion, webglFailed, altitudeKm, layerName, togglePaused } =
    useSky();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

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

  const motionPaused = paused || reducedMotion;
  const isWanderRoute = pathname === "/gallery";
  const isSpaceRoute = pathname === "/projects";
  const isGroundRoute = pathname === "/contact";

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
    isSpaceRoute ? "site-layer-space" : "",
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
              aria-pressed={motionPaused}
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
                {reducedMotion
                  ? "Sky static"
                  : motionPaused
                    ? "Play sky"
                    : "Pause sky"}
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

      {!isWanderRoute ? (
        <footer className="site-footer">
          <div className="footer-inner">
            <div className="footer-top-bar">
              <p className="footer-telemetry">
                ALT {altitudeKm.toFixed(1)} KM / {layerName.toUpperCase()}
              </p>
              <button
                type="button"
                className="footer-ascend-btn"
                onClick={scrollToTop}
              >
                {isSpaceRoute ? "Back to Top" : "Back to Outer Space"}
              </button>
            </div>

            <div className="footer-stage">
              <h2 className="footer-headline">
                Ready when the brief is <em>messy.</em>
              </h2>
              <div className="footer-cta-group">
                <Link className="footer-cta" href="/contact">
                  Let&apos;s work together
                </Link>
                <a
                  className="footer-mail-link"
                  href={`mailto:${SITE_PROFILE.email}`}
                >
                  {SITE_PROFILE.email}
                </a>
              </div>
            </div>

            <div className="footer-colophon">
              <div className="footer-signature">
                <span className="footer-name">{SITE_PROFILE.name}</span>
                <span className="footer-meta">
                  {SITE_PROFILE.role} / {SITE_PROFILE.location} / &copy; 2026
                </span>
              </div>
              <div className="footer-links">
                <a href={`mailto:${SITE_PROFILE.email}`}>Email</a>
                <a href={SITE_PROFILE.github} target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
                <a
                  href={SITE_PROFILE.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Instagram
                </a>
                <span className="footer-branch">{SITE_PROFILE.branch}</span>
              </div>
            </div>
          </div>
        </footer>
      ) : null}
    </div>
  );
}
