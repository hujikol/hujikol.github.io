"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GALLERY_ALBUMS } from "@/lib/portfolio-data";
import {
  SKY_ALBUM_TILE,
  computeInfiniteCloudAltitudeKm,
  findNearestAlbumIndex,
  getAlbumCoordinate,
  wrapSkyOffset,
} from "@/lib/sky-wander";
import { useSky } from "./SkyContext";

const DRAG_THRESHOLD_PX = 8;

export function GalleryWall() {
  const { paused, reducedMotion, wanderStateRef, setAtmosphere, setCue } =
    useSky();
  const [activeAlbumIdx, setActiveAlbumIdx] = useState<number | null>(null);
  const [selectedFilterId, setSelectedFilterId] = useState<string>("all");
  const [nearestIndex, setNearestIndex] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const albumElsRef = useRef<Map<string, HTMLElement>>(new Map());

  const camRef = useRef({ x: 0, y: 0 });
  const velRef = useRef({ x: 0, y: 0 });
  const autopilotRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const dragRef = useRef({
    active: false,
    captured: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
  });
  const suppressClickUntilRef = useRef(0);
  const idlePhaseRef = useRef(0);
  const nearestRef = useRef(0);
  const lastAltSyncRef = useRef(0);
  const activeAlbumIdxRef = useRef<number | null>(null);
  const selectedFilterRef = useRef<string>("all");
  const pausedRef = useRef(paused);
  const reducedMotionRef = useRef(reducedMotion);

  pausedRef.current = paused;
  reducedMotionRef.current = reducedMotion;
  activeAlbumIdxRef.current = activeAlbumIdx;
  selectedFilterRef.current = selectedFilterId;

  const activeAlbum =
    activeAlbumIdx !== null ? GALLERY_ALBUMS[activeAlbumIdx] ?? null : null;

  const applyWorldTransforms = useCallback(
    (syncCanvas: boolean) => {
      const cam = camRef.current;
      const staticMode = pausedRef.current || reducedMotionRef.current;
      const phase = idlePhaseRef.current;
      const halfW = SKY_ALBUM_TILE.width * 0.5;
      const halfH = SKY_ALBUM_TILE.height * 0.5;
      const filterId = selectedFilterRef.current;

      GALLERY_ALBUMS.forEach((album, idx) => {
        const el = albumElsRef.current.get(album.id);
        if (!el) return;
        const coord = getAlbumCoordinate(album.id, idx);
        const { dx, dy } = wrapSkyOffset(coord.x, coord.y, cam.x, cam.y);
        const screenX = dx * coord.depth;
        const screenY = dy * coord.depth;
        const bobY = staticMode ? 0 : Math.sin(phase * 0.85 + idx * 1.55) * 6;
        const edgeFadeX = Math.max(0, Math.min(1, (halfW - Math.abs(dx)) / 180));
        const edgeFadeY = Math.max(0, Math.min(1, (halfH - Math.abs(dy)) / 140));
        const matchesFilter = filterId === "all" || album.id === filterId;
        const alpha = edgeFadeX * edgeFadeY * (matchesFilter ? 1 : 0.25);

        el.style.transform = `translate3d(${screenX.toFixed(1)}px, ${(screenY + bobY).toFixed(1)}px, 0) rotate(${coord.tiltDeg}deg)`;
        el.style.opacity = alpha.toFixed(3);
      });

      const bridge = wanderStateRef.current;
      bridge.camX = cam.x;
      bridge.camY = cam.y;
      if (syncCanvas) {
        bridge.onManualMove?.();
      }
    },
    [wanderStateRef],
  );

  const syncHud = useCallback(
    (force = false) => {
      const cam = camRef.current;
      const nextNearest = findNearestAlbumIndex(GALLERY_ALBUMS, cam.x, cam.y);
      if (nextNearest >= 0 && nextNearest !== nearestRef.current) {
        nearestRef.current = nextNearest;
        setNearestIndex(nextNearest);
      }

      const now = performance.now();
      if (force || now - lastAltSyncRef.current >= 220) {
        lastAltSyncRef.current = now;
        setAtmosphere(
          computeInfiniteCloudAltitudeKm(cam.y),
          "Cumulus Horizon",
        );
      }
    },
    [setAtmosphere],
  );

  const flyToAlbum = useCallback(
    (index: number) => {
      const album = GALLERY_ALBUMS[index];
      if (!album) return;
      const coord = getAlbumCoordinate(album.id, index);
      const cam = camRef.current;
      const { dx, dy } = wrapSkyOffset(coord.x, coord.y, cam.x, cam.y);
      const targetX = cam.x + dx;
      const targetY = cam.y + dy;

      velRef.current.x = 0;
      velRef.current.y = 0;
      nearestRef.current = index;
      setNearestIndex(index);

      if (reducedMotionRef.current) {
        cam.x = targetX;
        cam.y = targetY;
        autopilotRef.current = null;
        applyWorldTransforms(true);
        syncHud(true);
        return;
      }

      autopilotRef.current = { x: targetX, y: targetY };
    },
    [applyWorldTransforms, syncHud],
  );

  const resetOverlayScroll = useCallback(() => {
    const el = overlayRef.current;
    if (!el) return;
    el.scrollTop = 0;
    el.style.setProperty("--overlay-scroll", "0");
    el.dataset.scrollContrast = "0.00";
  }, []);

  const openAlbum = useCallback(
    (index: number) => {
      if (document.activeElement instanceof HTMLElement) {
        lastTriggerRef.current = document.activeElement;
      }
      setActiveAlbumIdx(index);
      requestAnimationFrame(() => {
        resetOverlayScroll();
        closeBtnRef.current?.focus({ preventScroll: true });
      });
    },
    [resetOverlayScroll],
  );

  const closeAlbum = useCallback(() => {
    setActiveAlbumIdx(null);
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const showRelativeAlbum = useCallback(
    (delta: number) => {
      const cur = activeAlbumIdxRef.current ?? nearestRef.current;
      const next = (cur + delta + GALLERY_ALBUMS.length) % GALLERY_ALBUMS.length;
      flyToAlbum(next);
      setActiveAlbumIdx(next);
      requestAnimationFrame(() => {
        resetOverlayScroll();
      });
    },
    [flyToAlbum, resetOverlayScroll],
  );

  const handleOverlayScroll = useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      const el = event.currentTarget;
      const maxScroll = Math.max(el.scrollHeight - el.clientHeight, 1);
      const ratio = Math.max(0, Math.min(1, el.scrollTop / maxScroll));
      el.style.setProperty("--overlay-scroll", ratio.toFixed(3));
      el.dataset.scrollContrast = ratio.toFixed(2);
    },
    [],
  );

  const handleSelectFilter = useCallback(
    (albumId: string) => {
      if (albumId === "all") {
        selectedFilterRef.current = "all";
        setSelectedFilterId("all");
        applyWorldTransforms(false);
        return;
      }
      const idx = GALLERY_ALBUMS.findIndex((a) => a.id === albumId);
      if (idx < 0) return;
      if (selectedFilterRef.current === albumId && nearestRef.current === idx) {
        openAlbum(idx);
        return;
      }
      selectedFilterRef.current = albumId;
      setSelectedFilterId(albumId);
      flyToAlbum(idx);
      applyWorldTransforms(false);
    },
    [applyWorldTransforms, flyToAlbum, openAlbum],
  );

  useEffect(() => {
    const bridge = wanderStateRef.current;
    bridge.active = true;
    bridge.mode = "gallery";
    bridge.camX = camRef.current.x;
    bridge.camY = camRef.current.y;
    bridge.cloudDensity = 1.0;
    setCue("Endless cumulus cloud sea");
    applyWorldTransforms(true);
    syncHud(true);

    return () => {
      bridge.active = false;
      bridge.mode = "none";
      bridge.camX = 0;
      bridge.camY = 0;
      bridge.cloudDensity = 0;
      bridge.onManualMove?.();
    };
  }, [applyWorldTransforms, setCue, syncHud, wanderStateRef]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (ts: number) => {
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      const staticMode = pausedRef.current || reducedMotionRef.current;
      const cam = camRef.current;
      const vel = velRef.current;
      const prevX = cam.x;
      const prevY = cam.y;

      if (!staticMode) {
        idlePhaseRef.current += dt;
      }

      if (activeAlbumIdxRef.current === null && !dragRef.current.active) {
        const keySpeed = 580 * dt;
        let moveX = 0;
        let moveY = 0;
        const keys = keysRef.current;
        if (keys.has("ArrowLeft") || keys.has("a") || keys.has("A"))
          moveX -= keySpeed;
        if (keys.has("ArrowRight") || keys.has("d") || keys.has("D"))
          moveX += keySpeed;
        if (keys.has("ArrowUp") || keys.has("w") || keys.has("W"))
          moveY -= keySpeed;
        if (keys.has("ArrowDown") || keys.has("s") || keys.has("S"))
          moveY += keySpeed;

        if (moveX !== 0 || moveY !== 0) {
          autopilotRef.current = null;
          vel.x = 0;
          vel.y = 0;
          cam.x += moveX;
          cam.y += moveY;
        } else if (autopilotRef.current) {
          const target = autopilotRef.current;
          const dx = target.x - cam.x;
          const dy = target.y - cam.y;
          if (Math.hypot(dx, dy) < 1.2) {
            cam.x = target.x;
            cam.y = target.y;
            autopilotRef.current = null;
          } else {
            const ease = 1 - Math.exp(-7.5 * dt);
            cam.x += dx * ease;
            cam.y += dy * ease;
          }
        } else if (!staticMode && (Math.abs(vel.x) > 0.08 || Math.abs(vel.y) > 0.08)) {
          const stepScale = dt * 60;
          cam.x += vel.x * stepScale;
          cam.y += vel.y * stepScale;
          const decay = Math.pow(0.92, stepScale);
          vel.x *= decay;
          vel.y *= decay;
          if (Math.abs(vel.x) < 0.08) vel.x = 0;
          if (Math.abs(vel.y) < 0.08) vel.y = 0;
        }
      }

      const moved = Math.abs(cam.x - prevX) > 0.02 || Math.abs(cam.y - prevY) > 0.02;
      if (!staticMode || moved) {
        applyWorldTransforms(staticMode && moved);
      }
      if (moved) {
        syncHud(false);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [applyWorldTransforms, syncHud]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onWheel = (event: WheelEvent) => {
      if (activeAlbumIdxRef.current !== null) return;
      event.preventDefault();
      autopilotRef.current = null;
      const mult = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? 400 : 1;
      const rawX = event.deltaX * mult;
      const rawY = event.deltaY * mult;
      const dx = event.shiftKey && Math.abs(rawX) < 1 ? rawY : rawX;
      const dy = event.shiftKey && Math.abs(rawX) < 1 ? 0 : rawY;

      const cam = camRef.current;
      cam.x += dx * 0.9;
      cam.y += dy * 0.9;

      if (!reducedMotionRef.current) {
        velRef.current.x = Math.max(-26, Math.min(26, dx * 0.14));
        velRef.current.y = Math.max(-26, Math.min(26, dy * 0.14));
      }

      applyWorldTransforms(pausedRef.current || reducedMotionRef.current);
      syncHud(false);
    };

    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      stage.removeEventListener("wheel", onWheel);
    };
  }, [applyWorldTransforms, syncHud]);

  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target.isContentEditable
      );
    };

    const onCloseEvent = () => {
      setActiveAlbumIdx(null);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (activeAlbumIdxRef.current !== null) {
        if (event.key === "Escape") {
          event.preventDefault();
          closeAlbum();
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          showRelativeAlbum(1);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          showRelativeAlbum(-1);
        }
        return;
      }

      if (isTypingTarget(event.target)) return;

      if (event.key === "Home" || event.key === "0") {
        event.preventDefault();
        flyToAlbum(0);
        return;
      }

      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "w",
          "W",
          "a",
          "A",
          "s",
          "S",
          "d",
          "D",
        ].includes(event.key)
      ) {
        event.preventDefault();
        keysRef.current.add(event.key);
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      keysRef.current.delete(event.key);
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener("close-gallery-album", onCloseEvent);
    window.addEventListener("close-project-detail", onCloseEvent);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("close-gallery-album", onCloseEvent);
      window.removeEventListener("close-project-detail", onCloseEvent);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [closeAlbum, flyToAlbum, showRelativeAlbum]);

  const handleStagePointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (event.button !== 0) return;
    if (activeAlbumIdxRef.current !== null) return;
    if ((event.target as Element)?.closest(".bottom-filter-shell, .album-story-overlay")) return;

    dragRef.current = {
      active: true,
      captured: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      lastTime: performance.now(),
    };
  };

  const handleStagePointerMove = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;

    const totalDist = Math.hypot(
      event.clientX - drag.startX,
      event.clientY - drag.startY,
    );
    if (!drag.captured && totalDist > DRAG_THRESHOLD_PX) {
      drag.captured = true;
      autopilotRef.current = null;
      velRef.current.x = 0;
      velRef.current.y = 0;
      stageRef.current?.setPointerCapture(event.pointerId);
      stageRef.current?.classList.add("is-dragging");
    }

    if (!drag.captured) return;

    const now = performance.now();
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    const dtMs = Math.max(now - drag.lastTime, 8);
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastTime = now;

    camRef.current.x -= dx;
    camRef.current.y -= dy;

    const scale = 16.67 / dtMs;
    velRef.current.x = Math.max(-34, Math.min(34, -dx * scale));
    velRef.current.y = Math.max(-34, Math.min(34, -dy * scale));

    applyWorldTransforms(pausedRef.current || reducedMotionRef.current);
    syncHud(false);
  };

  const finishStageDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;

    if (drag.captured) {
      stageRef.current?.classList.remove("is-dragging");
      if (stageRef.current?.hasPointerCapture(event.pointerId)) {
        stageRef.current.releasePointerCapture(event.pointerId);
      }
      suppressClickUntilRef.current = performance.now() + 180;
    }

    if (reducedMotionRef.current) {
      velRef.current.x = 0;
      velRef.current.y = 0;
    }

    drag.active = false;
    drag.captured = false;
    drag.pointerId = -1;
    syncHud(true);
  };

  return (
    <div
      ref={stageRef}
      className="sky-wander-stage"
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={finishStageDrag}
      onPointerCancel={finishStageDrag}
    >
      <h1 className="visually-hidden">Photo Galleries</h1>

      <div className="sky-world-origin">
        {GALLERY_ALBUMS.map((album, idx) => {
          const coord = getAlbumCoordinate(album.id, idx);
          const isNearest = idx === nearestIndex;
          const backTwo = album.photos[2] ?? album.photos[1] ?? album.cover;
          const backOne = album.photos[1] ?? album.cover;

          return (
            <figure
              key={album.id}
              ref={(node) => {
                if (node) {
                  albumElsRef.current.set(album.id, node);
                } else {
                  albumElsRef.current.delete(album.id);
                }
              }}
              className="sky-album-node"
              data-nearest={isNearest ? "true" : "false"}
              style={{
                transform: `translate3d(${coord.x * coord.depth}px, ${coord.y * coord.depth}px, 0) rotate(${coord.tiltDeg}deg)`,
              }}
            >
              <button
                type="button"
                className="sky-album-btn"
                aria-label={`Open ${album.title} album (${album.photos.length} photos)`}
                onFocus={() => flyToAlbum(idx)}
                onClick={() => {
                  if (performance.now() < suppressClickUntilRef.current) return;
                  flyToAlbum(idx);
                  openAlbum(idx);
                }}
              >
                <span className="sky-album-stack">
                  {album.photos.length > 2 ? (
                    <span
                      className="sky-album-backing sky-album-backing-far"
                      aria-hidden="true"
                    >
                      <img src={backTwo.src} alt="" draggable={false} />
                    </span>
                  ) : null}
                  {album.photos.length > 1 ? (
                    <span
                      className="sky-album-backing sky-album-backing-mid"
                      aria-hidden="true"
                    >
                      <img src={backOne.src} alt="" draggable={false} />
                    </span>
                  ) : null}
                  <span className="sky-album-cover">
                    <img
                      src={album.cover.src}
                      alt={album.cover.alt}
                      width={album.cover.width}
                      height={album.cover.height}
                      draggable={false}
                      fetchPriority={idx === 0 ? "high" : undefined}
                      className="gallery-img"
                    />
                    <span className="sky-album-badge">
                      {album.photos.length} photos
                    </span>
                  </span>
                </span>
              </button>

              <figcaption className="sky-photo-caption sky-album-caption">
                <span className="gallery-title">{album.title}</span>
                <span className="gallery-meta">{album.subtitle}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>

      {/* Bottom-middle horizontal-scroll album filter */}
      {!activeAlbum ? (
        <div className="bottom-filter-shell">
          <div
            className="bottom-filter-bar"
            role="group"
            aria-label="Filter gallery albums"
          >
            <button
              type="button"
              className={
                selectedFilterId === "all"
                  ? "bottom-filter-pill is-active"
                  : "bottom-filter-pill"
              }
              aria-pressed={selectedFilterId === "all"}
              onClick={() => handleSelectFilter("all")}
            >
              <span>All Albums</span>
              <span className="bottom-filter-count">({GALLERY_ALBUMS.length})</span>
            </button>
            {GALLERY_ALBUMS.map((album) => {
              const active = selectedFilterId === album.id;
              return (
                <button
                  key={album.id}
                  type="button"
                  className={
                    active ? "bottom-filter-pill is-active" : "bottom-filter-pill"
                  }
                  aria-pressed={active}
                  onClick={() => handleSelectFilter(album.id)}
                >
                  <span>{album.title}</span>
                  <span className="bottom-filter-count">
                    ({album.photos.length})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Transparent non-top-layer album overlay keeping sticky header and moving sky visible */}
      {activeAlbum ? (
        <div
          ref={overlayRef}
          className="album-story-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="album-dialog-title"
          data-scroll-contrast="0.00"
          onScroll={handleOverlayScroll}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeAlbum();
            }
          }}
        >
          <div className="story-close-dock">
            <button
              ref={closeBtnRef}
              type="button"
              className="story-close-btn"
              aria-label="Close album"
              onClick={closeAlbum}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <line x1="4" y1="4" x2="14" y2="14" />
                <line x1="14" y1="4" x2="4" y2="14" />
              </svg>
            </button>
          </div>

          <article className="album-story-article">
            <header className="album-story-header">
              <p className="album-story-kicker">
                {activeAlbum.photos.length} Photographs
              </p>
              <h2 id="album-dialog-title" className="album-dialog-title">
                {activeAlbum.title}
              </h2>
              <p className="album-dialog-intro">{activeAlbum.subtitle}</p>
            </header>

            <ol className="album-photo-stream">
              {activeAlbum.photos.map((photo, pIdx) => (
                <li key={photo.id} className="album-stream-item">
                  <figure className="album-stream-figure">
                    <div className="album-stream-frame">
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        width={photo.width}
                        height={photo.height}
                        loading={pIdx === 0 ? "eager" : "lazy"}
                        className="album-stream-img"
                      />
                    </div>
                    <figcaption className="album-stream-caption">
                      <div className="album-stream-meta-row">
                        <span className="album-stream-index">
                          {String(pIdx + 1).padStart(2, "0")} /{" "}
                          {String(activeAlbum.photos.length).padStart(2, "0")}
                        </span>
                        <span className="album-stream-title">{photo.title}</span>
                        <span className="album-stream-spec">{photo.meta}</span>
                      </div>
                      <p className="album-stream-note">{photo.caption}</p>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ol>

            <footer className="album-dialog-footer">
              <button
                type="button"
                className="story-next-card album-next-card"
                onClick={() => showRelativeAlbum(1)}
              >
                <span className="story-next-label">Explore next album</span>
                <span className="story-next-title-row">
                  <span className="story-next-title">
                    {
                      GALLERY_ALBUMS[
                        ((activeAlbumIdx ?? 0) + 1) % GALLERY_ALBUMS.length
                      ]?.title
                    }
                  </span>
                  <span className="story-next-arrow" aria-hidden="true">
                    &#8599;
                  </span>
                </span>
              </button>
            </footer>
          </article>
        </div>
      ) : null}
    </div>
  );
}
