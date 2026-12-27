"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { filterGallery } from "@/lib/filters";
import {
  GALLERY_CATEGORIES,
  GALLERY_ITEMS,
  type GalleryCategory,
} from "@/lib/portfolio-data";
import {
  SKY_WORLD_BOUNDS,
  clampSkyCamera,
  computeCloudAltitudeKm,
  findNearestPhotoIndex,
  formatSkyCoordinates,
  getPhotoCoordinate,
} from "@/lib/sky-wander";
import { useSky } from "./SkyContext";

const SVG_MIN_X = -1200;
const SVG_MIN_Y = -720;
const SVG_WIDTH = 2800;
const SVG_HEIGHT = 1560;
const DRAG_THRESHOLD_PX = 6;

function radarPercentX(x: number): number {
  const span = SKY_WORLD_BOUNDS.maxX - SKY_WORLD_BOUNDS.minX;
  return 10 + ((x - SKY_WORLD_BOUNDS.minX) / span) * 80;
}

function radarPercentY(y: number): number {
  const span = SKY_WORLD_BOUNDS.maxY - SKY_WORLD_BOUNDS.minY;
  return 16 + ((y - SKY_WORLD_BOUNDS.minY) / span) * 68;
}

export function GalleryWall() {
  const {
    paused,
    reducedMotion,
    wanderStateRef,
    setAtmosphere,
    setCue,
  } = useSky();

  const [category, setCategory] = useState<GalleryCategory>("All");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [nearestIndex, setNearestIndex] = useState(0);
  const [coordLabel, setCoordLabel] = useState("ORIGIN / 000");

  const stageRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const linesElRef = useRef<SVGSVGElement>(null);
  const radarDotRef = useRef<HTMLSpanElement>(null);
  const frameElsRef = useRef<Map<string, HTMLElement>>(new Map());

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

  const visibleItems = useMemo(
    () => filterGallery(GALLERY_ITEMS, category),
    [category],
  );
  const visibleItemsRef = useRef(visibleItems);
  const activeIndexRef = useRef(activeIndex);
  const pausedRef = useRef(paused);
  const reducedMotionRef = useRef(reducedMotion);

  useEffect(() => {
    visibleItemsRef.current = visibleItems;
  }, [visibleItems]);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  const activeItem =
    activeIndex !== null ? visibleItems[activeIndex] ?? null : null;

  const flightPoints = useMemo(
    () =>
      visibleItems
        .map((item, idx) => {
          const coord = getPhotoCoordinate(item.id, idx);
          return `${coord.x},${coord.y}`;
        })
        .join(" "),
    [visibleItems],
  );

  const applyWorldTransforms = useCallback((syncSky: boolean) => {
    const cam = camRef.current;
    const items = visibleItemsRef.current;
    const staticMode = pausedRef.current || reducedMotionRef.current;
    const phase = idlePhaseRef.current;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const el = frameElsRef.current.get(item.id);
      if (!el) continue;
      const coord = getPhotoCoordinate(item.id, i);
      const bobY = staticMode ? 0 : Math.sin(phase * 0.9 + i * 1.4) * 5;
      const sx = (coord.x - cam.x) * coord.depth;
      const sy = (coord.y - cam.y) * coord.depth + bobY;
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) rotate(${coord.tiltDeg}deg)`;
    }

    if (linesElRef.current) {
      linesElRef.current.style.transform = `translate3d(${(-cam.x).toFixed(1)}px, ${(-cam.y).toFixed(1)}px, 0)`;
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
  }, [wanderStateRef]);

  const syncHud = useCallback(
    (force = false) => {
      const now = performance.now();
      const cam = camRef.current;
      const items = visibleItemsRef.current;
      const nearest = findNearestPhotoIndex(items, cam.x, cam.y);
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
        setAtmosphere(computeCloudAltitudeKm(cam.y), "Cumulus Horizon");
      }
    },
    [setAtmosphere],
  );

  const flyToItem = useCallback(
    (index: number, itemsOverride = visibleItemsRef.current) => {
      const item = itemsOverride[index];
      if (!item) return;
      const coord = getPhotoCoordinate(item.id, index);
      velRef.current.x = 0;
      velRef.current.y = 0;

      if (reducedMotionRef.current) {
        const next = clampSkyCamera(coord.x, coord.y);
        camRef.current.x = next.x;
        camRef.current.y = next.y;
        autopilotRef.current = null;
        applyWorldTransforms(true);
        syncHud(true);
        return;
      }

      autopilotRef.current = { x: coord.x, y: coord.y };
    },
    [applyWorldTransforms, syncHud],
  );

  const openLightbox = useCallback((index: number) => {
    setActiveIndex(index);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  const closeLightbox = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
  }, []);

  const traverseRelative = useCallback(
    (delta: number) => {
      const items = visibleItemsRef.current;
      if (items.length === 0) return;
      const next = (lastNearestRef.current + delta + items.length) % items.length;
      lastNearestRef.current = next;
      setNearestIndex(next);
      flyToItem(next, items);
    },
    [flyToItem],
  );

  const showRelative = useCallback(
    (delta: number) => {
      const items = visibleItemsRef.current;
      if (items.length === 0) return;
      const base = activeIndexRef.current ?? lastNearestRef.current;
      const next = (base + delta + items.length) % items.length;
      setActiveIndex(next);
      flyToItem(next, items);
    },
    [flyToItem],
  );

  useEffect(() => {
    const bridge = wanderStateRef.current;
    bridge.active = true;
    bridge.cloudDensity = 1;
    bridge.camX = 0;
    bridge.camY = 0;
    bridge.onManualMove?.();
    setAtmosphere(computeCloudAltitudeKm(0), "Cumulus Horizon");
    setCue("Cumulus horizon clouds");

    applyWorldTransforms(false);
    syncHud(true);

    return () => {
      bridge.active = false;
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
        const speed = 540 * dt;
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
          const clamped = clampSkyCamera(cam.x + moveX, cam.y + moveY);
          cam.x = clamped.x;
          cam.y = clamped.y;
        } else if (autopilotRef.current) {
          const target = autopilotRef.current;
          const dx = target.x - cam.x;
          const dy = target.y - cam.y;
          if (Math.hypot(dx, dy) < 0.6 || reducedMotionRef.current) {
            const clamped = clampSkyCamera(target.x, target.y);
            cam.x = clamped.x;
            cam.y = clamped.y;
            autopilotRef.current = null;
          } else {
            const step = 1 - Math.pow(1 - 0.11, dt * 60);
            const clamped = clampSkyCamera(cam.x + dx * step, cam.y + dy * step);
            cam.x = clamped.x;
            cam.y = clamped.y;
          }
        } else if (!reducedMotionRef.current && (Math.abs(vel.x) > 0.08 || Math.abs(vel.y) > 0.08)) {
          const clamped = clampSkyCamera(cam.x + vel.x, cam.y + vel.y);
          cam.x = clamped.x;
          cam.y = clamped.y;
          const damp = Math.pow(0.91, dt * 60);
          vel.x *= damp;
          vel.y *= damp;
          if (Math.abs(vel.x) <= 0.08) vel.x = 0;
          if (Math.abs(vel.y) <= 0.08) vel.y = 0;
        }
      }

      const moved = Math.abs(cam.x - prevX) > 0.01 || Math.abs(cam.y - prevY) > 0.01;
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
      const clamped = clampSkyCamera(cam.x + dx * 0.9, cam.y + dy * 0.9);
      cam.x = clamped.x;
      cam.y = clamped.y;

      if (!reducedMotionRef.current) {
        velRef.current.x = Math.max(-24, Math.min(24, dx * 0.14));
        velRef.current.y = Math.max(-24, Math.min(24, dy * 0.14));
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
      if (activeIndexRef.current !== null) {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          showRelative(1);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          showRelative(-1);
        }
        return;
      }

      if (isTypingTarget(event.target)) return;

      if (event.key === "Home" || event.key === "0") {
        event.preventDefault();
        flyToItem(0);
        return;
      }

      if (
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight" ||
        event.key === "ArrowUp" ||
        event.key === "ArrowDown" ||
        event.key === "w" ||
        event.key === "W" ||
        event.key === "a" ||
        event.key === "A" ||
        event.key === "s" ||
        event.key === "S" ||
        event.key === "d" ||
        event.key === "D"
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
  }, [flyToItem, showRelative]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onClose = () => {
      setActiveIndex(null);
      dialog.returnValue = "";
    };
    dialog.addEventListener("close", onClose);

    // Fallback for browsers without <dialog closedby="any"> support (e.g. Safari).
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

  const handleStagePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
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

  const handleStagePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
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

    const clamped = clampSkyCamera(camRef.current.x - dx, camRef.current.y - dy);
    camRef.current.x = clamped.x;
    camRef.current.y = clamped.y;

    const scale = 16.67 / dtMs;
    velRef.current.x = Math.max(-32, Math.min(32, -dx * scale));
    velRef.current.y = Math.max(-32, Math.min(32, -dy * scale));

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

  const changeCategory = (next: GalleryCategory) => {
    setCategory(next);
    setActiveIndex(null);
    const nextItems = filterGallery(GALLERY_ITEMS, next);
    visibleItemsRef.current = nextItems;
    lastNearestRef.current = 0;
    setNearestIndex(0);
    if (nextItems.length > 0) {
      flyToItem(0, nextItems);
    }
  };

  const nearestItem = visibleItems[nearestIndex] ?? visibleItems[0] ?? null;
  const stationNumber = visibleItems.length
    ? String(nearestIndex + 1).padStart(2, "0")
    : "00";
  const stationTotal = String(visibleItems.length).padStart(2, "0");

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
        {visibleItems.length > 1 ? (
          <svg
            ref={linesElRef}
            className="sky-flight-lines"
            viewBox={`${SVG_MIN_X} ${SVG_MIN_Y} ${SVG_WIDTH} ${SVG_HEIGHT}`}
            width={SVG_WIDTH}
            height={SVG_HEIGHT}
            aria-hidden="true"
            style={{ left: `${SVG_MIN_X}px`, top: `${SVG_MIN_Y}px` }}
          >
            <polyline
              points={flightPoints}
              fill="none"
              stroke="rgba(255, 241, 201, 0.34)"
              strokeWidth="1.5"
              strokeDasharray="7 9"
            />
          </svg>
        ) : null}

        {visibleItems.map((item, idx) => {
          const coord = getPhotoCoordinate(item.id, idx);
          const isNearest = idx === nearestIndex;
          return (
            <figure
              key={item.id}
              ref={(node) => {
                if (node) {
                  frameElsRef.current.set(item.id, node);
                } else {
                  frameElsRef.current.delete(item.id);
                }
              }}
              className={`sky-photo-node sky-photo-${item.aspectClass}`}
              data-nearest={isNearest ? "true" : "false"}
              style={{
                transform: `translate3d(${coord.x * coord.depth}px, ${coord.y * coord.depth}px, 0) rotate(${coord.tiltDeg}deg)`,
              }}
            >
              <button
                type="button"
                className="sky-photo-btn"
                aria-label={`Inspect ${item.title}`}
                onFocus={() => flyToItem(idx)}
                onClick={() => {
                  if (performance.now() < suppressClickUntilRef.current) return;
                  flyToItem(idx);
                  openLightbox(idx);
                }}
              >
                <span className="sky-photo-frame">
                  <img
                    src={item.src}
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    draggable={false}
                    fetchPriority={idx === 0 ? "high" : undefined}
                    className={
                      item.isPlaceholder
                        ? "gallery-img"
                        : "gallery-img gallery-img-pixel"
                    }
                  />
                </span>
              </button>
              <figcaption className="sky-photo-caption">
                <span className="sky-photo-meta-row">
                  <span className="gallery-slot">{item.slotLabel}</span>
                  <span className="sky-photo-coord">
                    {formatSkyCoordinates(coord.x, coord.y)}
                  </span>
                </span>
                <span className="gallery-title">{item.title}</span>
                <span className="gallery-meta">{item.meta}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>

      <div className="wander-hud wander-hud-top">
        <p className="eyebrow">Photo Galleries / Cloud-Sea Wander</p>
        <h1 className="wander-title">Wander the sky archive</h1>
        <p className="wander-hint">
          Drag, scroll, or use arrow keys to drift through the clouds from frame
          to frame. Frame 01 is a live asset; 02 to 06 are labeled template
          slots.
        </p>
        <div
          className="filter-group wander-filters"
          role="group"
          aria-label="Filter gallery items"
        >
          {GALLERY_CATEGORIES.map((item) => {
            const active = category === item;
            return (
              <button
                key={item}
                type="button"
                className={active ? "filter-btn filter-btn-active" : "filter-btn"}
                aria-pressed={active}
                onClick={() => changeCategory(item)}
              >
                {item}
              </button>
            );
          })}
        </div>
        <p className="results-meta" role="status" aria-live="polite">
          Showing {visibleItems.length} of {GALLERY_ITEMS.length} frames
          {category !== "All" ? ` in ${category}` : ""}.
        </p>
      </div>

      <div className="wander-hud wander-radar">
        <div className="radar-map" aria-label="Sky radar waypoints">
          {visibleItems.map((item, idx) => {
            const coord = getPhotoCoordinate(item.id, idx);
            const active = idx === nearestIndex;
            return (
              <button
                key={item.id}
                type="button"
                className={active ? "radar-waypoint radar-waypoint-active" : "radar-waypoint"}
                aria-label={`Glide to ${item.title}`}
                aria-current={active ? "location" : undefined}
                style={{
                  left: `${radarPercentX(coord.x).toFixed(2)}%`,
                  top: `${radarPercentY(coord.y).toFixed(2)}%`,
                }}
                onClick={() => flyToItem(idx)}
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
              {nearestItem ? nearestItem.slotLabel : "No frames"}
            </span>
          </div>
          <button
            type="button"
            className="btn-inline"
            onClick={() => flyToItem(0)}
          >
            Reset view
          </button>
        </div>
      </div>

      <div className="wander-hud wander-dock">
        <button
          type="button"
          className="btn-inline"
          disabled={visibleItems.length <= 1}
          onClick={() => traverseRelative(-1)}
        >
          Prev
        </button>
        <div className="wander-station">
          <span className="wander-station-count">
            {stationNumber} / {stationTotal}
          </span>
          <span className="wander-station-title">
            {nearestItem ? nearestItem.title : "Empty category"}
          </span>
        </div>
        <button
          type="button"
          className="btn-inline"
          disabled={visibleItems.length <= 1}
          onClick={() => traverseRelative(1)}
        >
          Next
        </button>
        <button
          type="button"
          className="btn btn-primary wander-inspect-btn"
          disabled={!nearestItem}
          onClick={() => openLightbox(nearestIndex)}
        >
          Inspect
        </button>
      </div>

      <dialog
        ref={dialogRef}
        className="lightbox-dialog"
        aria-labelledby="lightbox-title"
        {...({ closedby: "any" } as Record<string, string>)}
      >
        {activeItem ? (
          <div className="lightbox-content">
            <div className="lightbox-header">
              <div>
                <p className="lightbox-kicker">
                  {activeItem.slotLabel} / {activeItem.category}
                </p>
                <h2 id="lightbox-title" className="lightbox-title">
                  {activeItem.title}
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                autoFocus
                onClick={closeLightbox}
              >
                Close
              </button>
            </div>

            <div className="lightbox-media">
              <img
                src={activeItem.src}
                alt={activeItem.alt}
                width={activeItem.width}
                height={activeItem.height}
                className={
                  activeItem.isPlaceholder
                    ? "lightbox-img"
                    : "lightbox-img gallery-img-pixel"
                }
              />
            </div>

            <p className="lightbox-caption">{activeItem.caption}</p>

            <div className="lightbox-footer">
              <span className="lightbox-meta">{activeItem.meta}</span>
              <div className="lightbox-nav">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => showRelative(-1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => showRelative(1)}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
