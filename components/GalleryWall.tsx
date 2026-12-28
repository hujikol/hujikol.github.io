"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GALLERY_ALBUMS } from "@/lib/portfolio-data";
import {
  SKY_ALBUM_TILE,
  computeInfiniteCloudAltitudeKm,
  findNearestAlbumIndex,
  formatSkyCoordinates,
  getAlbumCoordinate,
  wrapDelta,
  wrapSkyOffset,
} from "@/lib/sky-wander";
import { useSky } from "./SkyContext";

const DRAG_THRESHOLD_PX = 6;

function radarPercentX(x: number): number {
  const wrapped = wrapDelta(x, SKY_ALBUM_TILE.width);
  return 10 + ((wrapped + SKY_ALBUM_TILE.width * 0.5) / SKY_ALBUM_TILE.width) * 80;
}

function radarPercentY(y: number): number {
  const wrapped = wrapDelta(y, SKY_ALBUM_TILE.height);
  return 16 + ((wrapped + SKY_ALBUM_TILE.height * 0.5) / SKY_ALBUM_TILE.height) * 68;
}

export function GalleryWall() {
  const {
    paused,
    reducedMotion,
    wanderStateRef,
    setAtmosphere,
    setCue,
  } = useSky();

  const [activeAlbumIdx, setActiveAlbumIdx] = useState<number | null>(null);
  const [nearestIndex, setNearestIndex] = useState(0);
  const [coordLabel, setCoordLabel] = useState("ORIGIN / 000");

  const stageRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const radarDotRef = useRef<HTMLSpanElement>(null);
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
  const lastHudMsRef = useRef(0);
  const lastAtmoMsRef = useRef(0);
  const lastCoordRef = useRef("ORIGIN / 000");
  const lastNearestRef = useRef(0);

  const activeAlbumIdxRef = useRef(activeAlbumIdx);
  const pausedRef = useRef(paused);
  const reducedMotionRef = useRef(reducedMotion);

  useEffect(() => {
    activeAlbumIdxRef.current = activeAlbumIdx;
  }, [activeAlbumIdx]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  const activeAlbum =
    activeAlbumIdx !== null ? GALLERY_ALBUMS[activeAlbumIdx] ?? null : null;

  const applyWorldTransforms = useCallback(
    (syncSky: boolean) => {
      const cam = camRef.current;
      const staticMode = pausedRef.current || reducedMotionRef.current;
      const phase = idlePhaseRef.current;
      const halfW = SKY_ALBUM_TILE.width * 0.5;
      const halfH = SKY_ALBUM_TILE.height * 0.5;

      for (let i = 0; i < GALLERY_ALBUMS.length; i++) {
        const album = GALLERY_ALBUMS[i];
        const el = albumElsRef.current.get(album.id);
        if (!el) continue;
        const coord = getAlbumCoordinate(album.id, i);
        const { dx, dy } = wrapSkyOffset(coord.x, coord.y, cam.x, cam.y);
        const bobY = staticMode ? 0 : Math.sin(phase * 0.85 + i * 1.55) * 6;
        const sx = dx * coord.depth;
        const sy = dy * coord.depth + bobY;
        const edgeFadeX = Math.max(0, Math.min(1, (halfW - Math.abs(dx)) / 180));
        const edgeFadeY = Math.max(0, Math.min(1, (halfH - Math.abs(dy)) / 140));
        const opacity = edgeFadeX * edgeFadeY;
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) rotate(${coord.tiltDeg}deg)`;
        el.style.opacity = opacity.toFixed(3);
      }

      if (radarDotRef.current) {
        radarDotRef.current.style.left = `${radarPercentX(cam.x).toFixed(2)}%`;
        radarDotRef.current.style.top = `${radarPercentY(cam.y).toFixed(2)}%`;
      }

      wanderStateRef.current.camX = cam.x;
      wanderStateRef.current.camY = cam.y;
      if (syncSky) {
        wanderStateRef.current.onManualMove?.();
      }
    },
    [wanderStateRef],
  );

  const syncHud = useCallback(
    (force = false) => {
      const now = performance.now();
      const cam = camRef.current;
      const nearest = findNearestAlbumIndex(GALLERY_ALBUMS, cam.x, cam.y);
      const clampedNearest = nearest >= 0 ? nearest : 0;

      if (clampedNearest !== lastNearestRef.current) {
        lastNearestRef.current = clampedNearest;
        setNearestIndex(clampedNearest);
      }

      if (force || now - lastHudMsRef.current >= 140) {
        lastHudMsRef.current = now;
        const label = formatSkyCoordinates(cam.x, cam.y);
        if (label !== lastCoordRef.current) {
          lastCoordRef.current = label;
          setCoordLabel(label);
        }
      }

      if (force || now - lastAtmoMsRef.current >= 220) {
        lastAtmoMsRef.current = now;
        setAtmosphere(computeInfiniteCloudAltitudeKm(cam.y), "Cumulus Horizon");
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

  const openAlbum = useCallback((index: number) => {
    setActiveAlbumIdx(index);
    const dialog = dialogRef.current;
    if (dialog) {
      if (!dialog.open) {
        dialog.showModal();
      }
      dialog.scrollTop = 0;
    }
  }, []);

  const closeAlbum = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
  }, []);

  const traverseRelative = useCallback(
    (delta: number) => {
      if (GALLERY_ALBUMS.length === 0) return;
      const next =
        (lastNearestRef.current + delta + GALLERY_ALBUMS.length) %
        GALLERY_ALBUMS.length;
      lastNearestRef.current = next;
      setNearestIndex(next);
      flyToAlbum(next);
    },
    [flyToAlbum],
  );

  const showRelativeAlbum = useCallback(
    (delta: number) => {
      if (GALLERY_ALBUMS.length === 0) return;
      const base = activeAlbumIdxRef.current ?? lastNearestRef.current;
      const next =
        (base + delta + GALLERY_ALBUMS.length) % GALLERY_ALBUMS.length;
      setActiveAlbumIdx(next);
      flyToAlbum(next);
      if (dialogRef.current) {
        dialogRef.current.scrollTop = 0;
      }
    },
    [flyToAlbum],
  );

  useEffect(() => {
    const bridge = wanderStateRef.current;
    bridge.active = true;
    bridge.mode = "gallery";
    bridge.cloudDensity = 1;
    bridge.camX = 0;
    bridge.camY = 0;
    bridge.onManualMove?.();
    setAtmosphere(computeInfiniteCloudAltitudeKm(0), "Cumulus Horizon");
    setCue("Endless cumulus cloud sea");

    applyWorldTransforms(false);
    syncHud(true);

    return () => {
      bridge.active = false;
      bridge.mode = "none";
      bridge.cloudDensity = 0;
      bridge.camX = 0;
      bridge.camY = 0;
      bridge.onManualMove?.();
    };
  }, [applyWorldTransforms, setAtmosphere, setCue, syncHud, wanderStateRef]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = 0;

    const tick = (ts: number) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      const staticMode = pausedRef.current || reducedMotionRef.current;
      if (!staticMode) {
        idlePhaseRef.current += dt;
      }

      const cam = camRef.current;
      const vel = velRef.current;
      const prevX = cam.x;
      const prevY = cam.y;

      if (!dragRef.current.active) {
        const keys = keysRef.current;
        const speed = 580 * dt;
        let moveX = 0;
        let moveY = 0;
        if (keys.has("ArrowLeft") || keys.has("a") || keys.has("A")) moveX -= speed;
        if (keys.has("ArrowRight") || keys.has("d") || keys.has("D")) moveX += speed;
        if (keys.has("ArrowUp") || keys.has("w") || keys.has("W")) moveY -= speed;
        if (keys.has("ArrowDown") || keys.has("s") || keys.has("S")) moveY += speed;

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
          if (Math.hypot(dx, dy) < 0.6 || reducedMotionRef.current) {
            cam.x = target.x;
            cam.y = target.y;
            autopilotRef.current = null;
          } else {
            const step = 1 - Math.pow(1 - 0.11, dt * 60);
            cam.x += dx * step;
            cam.y += dy * step;
          }
        } else if (
          !reducedMotionRef.current &&
          (Math.abs(vel.x) > 0.08 || Math.abs(vel.y) > 0.08)
        ) {
          cam.x += vel.x;
          cam.y += vel.y;
          const damp = Math.pow(0.92, dt * 60);
          vel.x *= damp;
          vel.y *= damp;
          if (Math.abs(vel.x) <= 0.08) vel.x = 0;
          if (Math.abs(vel.y) <= 0.08) vel.y = 0;
        }
      }

      const moved =
        Math.abs(cam.x - prevX) > 0.01 || Math.abs(cam.y - prevY) > 0.01;
      if (moved || !staticMode) {
        applyWorldTransforms(staticMode && moved);
        if (moved) {
          syncHud(false);
        }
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
      if (dialogRef.current?.open) return;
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

    const onKeyDown = (event: KeyboardEvent) => {
      if (activeAlbumIdxRef.current !== null) {
        if (event.key === "ArrowRight") {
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

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [flyToAlbum, showRelativeAlbum]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onClose = () => {
      setActiveAlbumIdx(null);
      dialog.returnValue = "";
    };
    dialog.addEventListener("close", onClose);

    const supportsClosedBy = "closedBy" in HTMLDialogElement.prototype;
    let pressedOutside = false;

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const onPointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    if (!supportsClosedBy) {
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
    }

    return () => {
      dialog.removeEventListener("close", onClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      }
    };
  }, []);

  const handleStagePointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (event.button !== 0) return;
    if (dialogRef.current?.open) return;
    if ((event.target as Element)?.closest(".wander-hud")) return;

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

  const nearestAlbum = GALLERY_ALBUMS[nearestIndex] ?? GALLERY_ALBUMS[0] ?? null;
  const stationNumber = String(nearestIndex + 1).padStart(2, "0");
  const stationTotal = String(GALLERY_ALBUMS.length).padStart(2, "0");

  return (
    <div
      ref={stageRef}
      className="sky-wander-stage"
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={finishStageDrag}
      onPointerCancel={finishStageDrag}
    >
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
                <span className="sky-photo-meta-row">
                  <span className="gallery-slot">{album.indexLabel}</span>
                  <span className="sky-photo-coord">
                    {album.photos.length} frames
                  </span>
                </span>
                <span className="gallery-title">{album.title}</span>
                <span className="gallery-meta">{album.subtitle}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>

      {/* Minimal airy top-left header with no category filter */}
      <div className="wander-hud wander-hud-top wander-hud-minimal">
        <p className="eyebrow">Photo Galleries / Endless Sky</p>
        <h1 className="wander-title">Drift through the albums</h1>
        <p className="wander-hint">
          Drag, scroll, or use arrow keys endlessly across the clouds. Select any album stack to browse every photograph.
        </p>
      </div>

      {/* Wrapped infinite torus radar */}
      <div className="wander-hud wander-radar">
        <div className="radar-map" aria-label="Infinite sky album radar">
          {GALLERY_ALBUMS.map((album, idx) => {
            const coord = getAlbumCoordinate(album.id, idx);
            const active = idx === nearestIndex;
            return (
              <button
                key={album.id}
                type="button"
                className={
                  active
                    ? "radar-waypoint radar-waypoint-active"
                    : "radar-waypoint"
                }
                aria-label={`Glide to ${album.title} album`}
                aria-current={active ? "location" : undefined}
                style={{
                  left: `${radarPercentX(coord.x).toFixed(2)}%`,
                  top: `${radarPercentY(coord.y).toFixed(2)}%`,
                }}
                onClick={() => flyToAlbum(idx)}
              >
                <span className="radar-waypoint-dot" aria-hidden="true" />
              </button>
            );
          })}
          <span
            ref={radarDotRef}
            className="radar-camera"
            aria-hidden="true"
            style={{
              left: `${radarPercentX(0).toFixed(2)}%`,
              top: `${radarPercentY(0).toFixed(2)}%`,
            }}
          />
        </div>
        <div className="radar-footer">
          <div className="radar-readout">
            <span className="radar-coord">{coordLabel}</span>
            <span className="radar-slot">
              {nearestAlbum ? nearestAlbum.title : "Infinite sky"}
            </span>
          </div>
          <button
            type="button"
            className="btn-inline"
            onClick={() => flyToAlbum(0)}
          >
            Center sky
          </button>
        </div>
      </div>

      {/* Bottom album switcher dock */}
      <div className="wander-hud wander-dock">
        <button
          type="button"
          className="btn-inline"
          onClick={() => traverseRelative(-1)}
        >
          Previous
        </button>
        <div className="wander-station">
          <span className="wander-station-count">
            {stationNumber} / {stationTotal}
          </span>
          <span className="wander-station-title">
            {nearestAlbum ? nearestAlbum.title : "Album"}
          </span>
        </div>
        <button
          type="button"
          className="btn-inline"
          onClick={() => traverseRelative(1)}
        >
          Next
        </button>
        <button
          type="button"
          className="btn btn-primary wander-inspect-btn"
          disabled={!nearestAlbum}
          onClick={() => openAlbum(nearestIndex)}
        >
          Open album
        </button>
      </div>

      {/* Scrollable full-album sheet dialog */}
      <dialog
        ref={dialogRef}
        className="album-dialog"
        aria-labelledby="album-dialog-title"
        {...({ closedby: "any" } as Record<string, string>)}
      >
        {activeAlbum ? (
          <div className="album-dialog-shell">
            <header className="album-dialog-header">
              <div className="album-dialog-header-inner">
                <div>
                  <p className="lightbox-kicker">
                    {activeAlbum.indexLabel} · {activeAlbum.photos.length} Photographs
                  </p>
                  <h2 id="album-dialog-title" className="album-dialog-title">
                    {activeAlbum.title}
                  </h2>
                </div>
                <div className="album-dialog-actions">
                  <button
                    type="button"
                    className="btn-inline"
                    onClick={() => showRelativeAlbum(-1)}
                  >
                    Previous album
                  </button>
                  <button
                    type="button"
                    className="btn-inline"
                    onClick={() => showRelativeAlbum(1)}
                  >
                    Next album
                  </button>
                  <button
                    type="button"
                    className="btn-inline"
                    autoFocus
                    onClick={closeAlbum}
                  >
                    Close
                  </button>
                </div>
              </div>
            </header>

            <div className="album-dialog-body">
              <p className="album-dialog-intro">{activeAlbum.subtitle}</p>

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
                <span>
                  Album {(activeAlbumIdx ?? 0) + 1} of {GALLERY_ALBUMS.length}
                </span>
                <div className="album-dialog-actions">
                  <button
                    type="button"
                    className="btn-inline"
                    onClick={() => showRelativeAlbum(-1)}
                  >
                    Previous album
                  </button>
                  <button
                    type="button"
                    className="btn-inline"
                    onClick={() => showRelativeAlbum(1)}
                  >
                    Next album
                  </button>
                  <button
                    type="button"
                    className="btn-inline"
                    onClick={closeAlbum}
                  >
                    Back to clouds
                  </button>
                </div>
              </footer>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
