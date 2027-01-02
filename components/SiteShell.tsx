"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  LAND_SEAMLESS_THRESHOLD,
  normalizeRoutePath,
  resolveRouteRealm,
  writePendingSkyPan,
} from "@/lib/sky-transitions";
import { MeadowContactCallout } from "./MeadowContactCallout";
import { NavCtaBrushCanvas } from "./NavCtaBrushCanvas";
import { ResumeGateDialog } from "./ResumeGateDialog";
import { useSky } from "./SkyContext";
import { MinimalStageFooter } from "./StoryOverlayFooter";

const CENTER_NAV_ITEMS = [
  { href: "/projects", label: "Projects" },
  { href: "/gallery", label: "Gallery" },
] as const;

const CONTACT_NAV_ITEM = {
  href: "/contact",
  label: "Let's Work Together",
} as const;

export function SiteShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const rawPathname = usePathname();
  const pathname = normalizeRoutePath(rawPathname || "/");
  const {
    paused,
    reducedMotion,
    webglFailed,
    auroraActive,
    notFoundActive,
    isNotFoundActiveFor,
    currentCamPosRef,
    currentCamPagesRef,
    currentSceneTimeRef,
    currentDashboardSpanRef,
    togglePaused,
    setLeavingPath,
    setMeadowSunBloom,
  } = useSky();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAscend, setShowAscend] = useState(false);
  const [ctaHovered, setCtaHovered] = useState(false);
  const leaveTimerRef = useRef<number | null>(null);
  const menuAnchorRef = useRef<HTMLDivElement | null>(null);

  const motionPaused = paused || reducedMotion;
  const isNotFoundPath = isNotFoundActiveFor(pathname);
  const effectivePath =
    isNotFoundPath && resolveRouteRealm(pathname) !== "atmosphere"
      ? "/__404__"
      : pathname;
  const isDashboardRoute = rawPathname === "/" && !notFoundActive;
  const isWanderRoute = pathname === "/gallery" && !notFoundActive;
  const isSpaceRoute = pathname === "/projects" && !notFoundActive;
  const isGroundRoute = pathname === "/contact" && !notFoundActive;
  const isFullStageRoute = isWanderRoute || isSpaceRoute;

  useEffect(() => {
    setMenuOpen(false);
    setLeavingPath(null);
    setMeadowSunBloom(false);
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  }, [effectivePath, setLeavingPath, setMeadowSunBloom]);

  useEffect(() => {
    return () => {
      setMeadowSunBloom(false);
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
    };
  }, [setMeadowSunBloom]);

  useEffect(() => {
    if (!isDashboardRoute) {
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
  }, [isDashboardRoute, isFullStageRoute, isGroundRoute, pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const anchor = menuAnchorRef.current;
      if (anchor && event.target instanceof Node && !anchor.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    let lastNoticeTs = 0;
    let wasDevToolsOpen = false;

    const printConsoleNotice = (force = false) => {
      const now = Date.now();
      if (!force && now - lastNoticeTs < 4000) return;
      lastNoticeTs = now;
      console.log(
        "%cHey! What are you looking for in here?\n%cFind something useful? Inform me at mail@sulaksana.dev if so.\nAnd no, the resume password is not here either :), please kindly email me.",
        "font-size: 16px; font-weight: 700; color: #fff1c9; background: #071434; padding: 6px 10px; border-radius: 6px;",
        "font-size: 13px; color: #cde2ff; line-height: 1.6;",
      );
    };

    const onContextMenu = (event: globalThis.MouseEvent) => {
      event.preventDefault();
    };

    const onInspectKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const mod = event.ctrlKey || event.metaKey;
      const isInspectShortcut =
        event.key === "F12" ||
        (mod && event.shiftKey && (key === "i" || key === "j" || key === "c")) ||
        (mod && key === "u");
      if (isInspectShortcut) {
        printConsoleNotice();
      }
    };

    const checkDevToolsDock = () => {
      const widthGap = window.outerWidth - window.innerWidth;
      const heightGap = window.outerHeight - window.innerHeight;
      const isOpen = widthGap > 160 || heightGap > 160;
      if (isOpen && !wasDevToolsOpen) {
        printConsoleNotice();
      }
      wasDevToolsOpen = isOpen;
    };

    printConsoleNotice(true);
    checkDevToolsDock();
    window.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onInspectKeyDown);
    window.addEventListener("resize", checkDevToolsDock, { passive: true });
    return () => {
      window.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onInspectKeyDown);
      window.removeEventListener("resize", checkDevToolsDock);
    };
  }, []);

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
      // Close any open non-top-layer detail overlay whenever header nav is clicked.
      window.dispatchEvent(new Event("close-project-detail"));
      window.dispatchEvent(new Event("close-gallery-album"));
      if (!isNotFoundPath && target === pathname) {
        setMenuOpen(false);
        return;
      }
      const isSeamlessGroundNav =
        !isNotFoundPath &&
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
      event.preventDefault();
      setMenuOpen(false);
      setLeavingPath(effectivePath);
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
      const exitDelayMs = motionPaused ? 220 : 210;
      leaveTimerRef.current = window.setTimeout(() => {
        leaveTimerRef.current = null;
        if (isNotFoundPath || notFoundActive) {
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
      isNotFoundPath,
      motionPaused,
      notFoundActive,
      pathname,
      router,
      setLeavingPath,
    ],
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
    isNotFoundPath ? "site-layer-not-found" : "",
    webglFailed ? "sky-webgl-fallback" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const fanLabel = reducedMotion
    ? "Sky animation is paused by your reduced-motion setting"
    : motionPaused
      ? "Resume sky animation"
      : "Pause sky animation";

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
            <div className="desktop-nav-center">
              {CENTER_NAV_ITEMS.map((item) => {
                const active = pathname === item.href && !notFoundActive;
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
            </div>

            <div className="header-right-cluster">
              <Link
                href={CONTACT_NAV_ITEM.href}
                className="nav-link nav-link-cta"
                aria-current={
                  pathname === CONTACT_NAV_ITEM.href && !notFoundActive
                    ? "page"
                    : undefined
                }
                aria-label={CONTACT_NAV_ITEM.label}
                onClick={(event) => handleSmoothNav(event, CONTACT_NAV_ITEM.href)}
                onPointerEnter={() => setCtaHovered(true)}
                onPointerLeave={() => setCtaHovered(false)}
                onFocus={() => setCtaHovered(true)}
                onBlur={() => setCtaHovered(false)}
              >
                <NavCtaBrushCanvas active={ctaHovered} />
                <span className="nav-cta-text">
                  <span className="nav-cta-line">Let&apos;s Work</span>
                  <span className="nav-cta-line">Together</span>
                </span>
              </Link>

              <div ref={menuAnchorRef} className="mobile-menu-anchor">
                <button
                  type="button"
                  className={menuOpen ? "menu-toggle is-open" : "menu-toggle"}
                  aria-expanded={menuOpen}
                  aria-controls="mobile-nav"
                  aria-label={
                    menuOpen ? "Close navigation menu" : "Open navigation menu"
                  }
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  <span className="menu-stair" aria-hidden="true">
                    <span className="menu-stair-bar is-top" />
                    <span className="menu-stair-bar is-mid" />
                    <span className="menu-stair-bar is-bot" />
                  </span>
                </button>

                <nav
                  id="mobile-nav"
                  className={menuOpen ? "mobile-nav is-open" : "mobile-nav"}
                  aria-label="Mobile navigation"
                  aria-hidden={!menuOpen || undefined}
                >
                  {CENTER_NAV_ITEMS.map((item, idx) => {
                    const active = pathname === item.href && !notFoundActive;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        tabIndex={menuOpen ? 0 : -1}
                        style={{ "--drop-idx": idx } as CSSProperties}
                        className={
                          active
                            ? "mobile-nav-link nav-link-active"
                            : "mobile-nav-link"
                        }
                        aria-current={active ? "page" : undefined}
                        onClick={(event) => handleSmoothNav(event, item.href)}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            </div>
          </nav>
        </div>
      </header>

      <main id="main-content" className="page-main">
        {children}
      </main>

      <div className="floating-corner-stack">
        <div className="floating-corner-inner">
          {isDashboardRoute ? (
            <div
              className={
                showAscend
                  ? "floating-ascend-slot is-visible"
                  : "floating-ascend-slot"
              }
            >
              <div className="floating-ascend-slot-inner">
                <button
                  type="button"
                  className={
                    showAscend
                      ? "breeze-link floating-ascend is-visible"
                      : "breeze-link floating-ascend"
                  }
                  aria-label="Ascend to top of page"
                  aria-hidden={!showAscend || undefined}
                  tabIndex={showAscend ? 0 : -1}
                  onClick={scrollToTop}
                >
                  <span className="breeze-link-text">Ascend</span>
                  <span className="breeze-link-arrow floating-ascend-arrow" aria-hidden="true">
                    &#8593;
                  </span>
                  <span className="breeze-sun-filament" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}

          <button
            type="button"
            className={motionPaused ? "sky-fan-btn is-paused" : "sky-fan-btn"}
            disabled={reducedMotion}
            aria-label={fanLabel}
            aria-pressed={motionPaused}
            title={fanLabel}
            onClick={togglePaused}
          >
            <svg
              className="sky-fan-icon"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="2.2" />
              <path d="M12 9.4C10.5 7.4 10.6 3.8 12.6 2.8C14.7 1.8 16.5 4.2 15.2 7.1C14.5 8.5 13.4 9.5 12 9.4Z" />
              <path
                d="M12 9.4C10.5 7.4 10.6 3.8 12.6 2.8C14.7 1.8 16.5 4.2 15.2 7.1C14.5 8.5 13.4 9.5 12 9.4Z"
                transform="rotate(120 12 12)"
              />
              <path
                d="M12 9.4C10.5 7.4 10.6 3.8 12.6 2.8C14.7 1.8 16.5 4.2 15.2 7.1C14.5 8.5 13.4 9.5 12 9.4Z"
                transform="rotate(240 12 12)"
              />
            </svg>
          </button>
        </div>
      </div>

      {isDashboardRoute ? (
        <>
          <section
            id="lets-work-together"
            className="site-footer site-footer-land"
            aria-label="Let's work together"
          >
            <MeadowContactCallout hideFooterBar />
          </section>
          <MinimalStageFooter variant="dashboard" />
        </>
      ) : isNotFoundPath ? (
        <MinimalStageFooter variant="stage" />
      ) : null}

      <ResumeGateDialog />
    </div>
  );
}
