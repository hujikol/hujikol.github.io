"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { GALLERY_ALBUMS } from "@/lib/portfolio-data";
import {
  SKY_ALBUM_TILE,
  computeInfiniteCloudAltitudeKm,
  findNearestAlbumIndex,
  getAlbumCoordinate,
  wrapSkyOffset,
} from "@/lib/sky-wander";
import {
  buildMediaGhostClone,
  cancelActiveZoomMorph,
  pickMostVisibleElement,
  runThumbnailZoomMorph,
  type ZoomMorphHandle,
} from "@/lib/zoom-morph";
import { useSky } from "./SkyContext";
import {
  MinimalStageFooter,
  StoryRecommendations,
} from "./StoryOverlayFooter";

const DRAG_THRESHOLD_PX = 8;
const FILTER_DRAG_THRESHOLD_PX = 5;

type OverlayPhase = "closed" | "entering" | "open" | "closing";

export function GalleryWall() {
  const { paused, reducedMotion, wanderStateRef, setAtmosphere, setCue } =
    useSky();
  const [activeAlbumIdx, setActiveAlbumIdx] = useState<number | null>(null);
  const [overlayPhase, setOverlayPhase] = useState<OverlayPhase>("closed");
  const [morphHiddenAlbumId, setMorphHiddenAlbumId] = useState<string | null>(
    null,
  );
  const [morphTargetHidden, setMorphTargetHidden] = useState(false);
  const [settledAlbumId, setSettledAlbumId] = useState<string | null>(null);
  const [selectedFilterId, setSelectedFilterId] = useState<string>("all");
  const [nearestIndex, setNearestIndex] = useState(0);
  const [filterScrollState, setFilterScrollState] = useState({
    canStart: false,
    canEnd: false,
  });

  const stageRef = useRef<HTMLDivElement>(null);
  const filterShellRef = useRef<HTMLDivElement>(null);
  const filterBarRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const albumElsRef = useRef<Map<string, HTMLElement>>(new Map());
  const frameRefs = useRef<Array<HTMLDivElement | null>>([]);
  const morphHandleRef = useRef<ZoomMorphHandle | null>(null);
  const morphRafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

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
  const filterDragRef = useRef({
    active: false,
    captured: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
  });
  const suppressClickUntilRef = useRef(0);
  const filterSuppressClickUntilRef = useRef(0);
  const idlePhaseRef = useRef(0);
  const nearestRef = useRef(0);
  const lastAltSyncRef = useRef(0);
  const activeAlbumIdxRef = useRef<number | null>(null);
  const overlayPhaseRef = useRef<OverlayPhase>("closed");
  const selectedFilterRef = useRef<string>("all");
  const pausedRef = useRef(paused);
  const reducedMotionRef = useRef(reducedMotion);

  pausedRef.current = paused;
  reducedMotionRef.current = reducedMotion;
  activeAlbumIdxRef.current = activeAlbumIdx;
  overlayPhaseRef.current = overlayPhase;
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

  const clearMorphHandles = useCallback(() => {
    if (morphRafRef.current !== null) {
      window.cancelAnimationFrame(morphRafRef.current);
      morphRafRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    morphHandleRef.current?.cancel();
    morphHandleRef.current = null;
    cancelActiveZoomMorph();
  }, []);

  const triggerAlbumSettle = useCallback((albumId: string) => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    setSettledAlbumId(albumId);
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      setSettledAlbumId(null);
    }, 380);
  }, []);

  const openAlbum = useCallback(
    (index: number, originEl?: HTMLElement | null) => {
      const album = GALLERY_ALBUMS[index];
      if (!album) return;
      clearMorphHandles();
      if (document.activeElement instanceof HTMLElement) {
        lastTriggerRef.current = document.activeElement;
      }

      const albumNode = albumElsRef.current.get(album.id) ?? null;
      const coverEl =
        (originEl?.querySelector(".sky-album-cover") as HTMLElement | null) ??
        (albumNode?.querySelector(".sky-album-cover") as HTMLElement | null);
      const fromRect = coverEl?.getBoundingClientRect() ?? null;
      const ghostClone = buildMediaGhostClone(coverEl);
      const coord = getAlbumCoordinate(album.id, index);

      const canMorph =
        activeAlbumIdxRef.current === null &&
        !pausedRef.current &&
        !reducedMotionRef.current &&
        Boolean(fromRect && fromRect.width >= 16 && ghostClone);

      flyToAlbum(index);

      if (!canMorph || !fromRect || !ghostClone) {
        setMorphHiddenAlbumId(null);
        setMorphTargetHidden(false);
        setOverlayPhase("open");
        setActiveAlbumIdx(index);
        requestAnimationFrame(() => {
          resetOverlayScroll();
          closeBtnRef.current?.focus({ preventScroll: true });
        });
        return;
      }

      setMorphHiddenAlbumId(album.id);
      setMorphTargetHidden(true);
      setOverlayPhase("entering");
      setActiveAlbumIdx(index);

      morphRafRef.current = window.requestAnimationFrame(() => {
        resetOverlayScroll();
        morphRafRef.current = window.requestAnimationFrame(() => {
          morphRafRef.current = null;
          const targetFrame = frameRefs.current[0];
          const toRect = targetFrame?.getBoundingClientRect() ?? null;
          if (!toRect || toRect.width < 16) {
            setMorphTargetHidden(false);
            setMorphHiddenAlbumId(null);
            setOverlayPhase("open");
            closeBtnRef.current?.focus({ preventScroll: true });
            return;
          }
          morphHandleRef.current = runThumbnailZoomMorph({
            fromRect,
            toRect,
            cloneNode: ghostClone,
            fromTiltDeg: coord.tiltDeg,
            toTiltDeg: 0,
            fromRadius: "2px",
            toRadius: "8px",
            durationMs: 420,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            onDone: () => {
              morphHandleRef.current = null;
              setMorphTargetHidden(false);
              setMorphHiddenAlbumId(null);
              setOverlayPhase("open");
              closeBtnRef.current?.focus({ preventScroll: true });
            },
          });
        });
      });
    },
    [clearMorphHandles, flyToAlbum, resetOverlayScroll],
  );

  const closeAlbumImmediate = useCallback(() => {
    clearMorphHandles();
    setMorphHiddenAlbumId(null);
    setMorphTargetHidden(false);
    setOverlayPhase("closed");
    setActiveAlbumIdx(null);
  }, [clearMorphHandles]);

  const closeAlbum = useCallback(() => {
    const idx = activeAlbumIdxRef.current;
    if (idx === null || overlayPhaseRef.current === "closing") return;
    const album = GALLERY_ALBUMS[idx];
    clearMorphHandles();

    const finishClose = (withSettle: boolean) => {
      setMorphHiddenAlbumId(null);
      setMorphTargetHidden(false);
      setOverlayPhase("closed");
      setActiveAlbumIdx(null);
      if (withSettle && album) {
        triggerAlbumSettle(album.id);
      }
      requestAnimationFrame(() => {
        lastTriggerRef.current?.focus({ preventScroll: true });
      });
    };

    if (!album || pausedRef.current || reducedMotionRef.current) {
      finishClose(false);
      return;
    }

    const coord = getAlbumCoordinate(album.id, idx);
    const destNode = albumElsRef.current.get(album.id) ?? null;
    const destCover =
      (destNode?.querySelector(".sky-album-cover") as HTMLElement | null) ?? null;
    const toRect = destCover?.getBoundingClientRect() ?? null;
    const visibleFrame = pickMostVisibleElement(frameRefs.current);
    const ghostClone =
      buildMediaGhostClone(visibleFrame) ?? buildMediaGhostClone(destCover);

    if (!toRect || toRect.width < 12 || !ghostClone) {
      setOverlayPhase("closing");
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        finishClose(true);
      }, 240);
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const fallbackW = Math.min(440, vw * 0.72);
    const fallbackH = fallbackW * 0.72;
    const fromRect =
      visibleFrame?.getBoundingClientRect() ??
      new DOMRect(
        (vw - fallbackW) * 0.5,
        (vh - fallbackH) * 0.46,
        fallbackW,
        fallbackH,
      );

    if (visibleFrame) {
      visibleFrame.classList.add("is-morph-target-hidden");
    }
    setMorphHiddenAlbumId(album.id);
    setOverlayPhase("closing");

    morphHandleRef.current = runThumbnailZoomMorph({
      fromRect,
      toRect,
      cloneNode: ghostClone,
      fromTiltDeg: 0,
      toTiltDeg: coord.tiltDeg,
      fromRadius: "8px",
      toRadius: "2px",
      durationMs: 390,
      easing: "cubic-bezier(0.32, 0, 0.2, 1)",
      fadeFromOpacity: visibleFrame ? 1 : 0.9,
      fadeToOpacity: 1,
      onDone: () => {
        morphHandleRef.current = null;
        finishClose(true);
      },
    });
  }, [clearMorphHandles, triggerAlbumSettle]);

  const selectRecommendedAlbum = useCallback(
    (nextIdx: number) => {
      clearMorphHandles();
      setMorphHiddenAlbumId(null);
      setMorphTargetHidden(false);
      setOverlayPhase("open");
      flyToAlbum(nextIdx);
      setActiveAlbumIdx(nextIdx);
      requestAnimationFrame(() => {
        resetOverlayScroll();
      });
    },
    [clearMorphHandles, flyToAlbum, resetOverlayScroll],
  );

  const showRelativeAlbum = useCallback(
    (delta: number) => {
      const cur = activeAlbumIdxRef.current ?? nearestRef.current;
      const next = (cur + delta + GALLERY_ALBUMS.length) % GALLERY_ALBUMS.length;
      selectRecommendedAlbum(next);
    },
    [selectRecommendedAlbum],
  );

  const recommendedAlbums = useMemo(() => {
    if (activeAlbumIdx === null) return [];
    return [1, 2, 3]
      .filter((offset) => offset < GALLERY_ALBUMS.length)
      .map((offset) => {
        const idx = (activeAlbumIdx + offset) % GALLERY_ALBUMS.length;
        const album = GALLERY_ALBUMS[idx];
        return {
          id: album.id,
          title: album.title,
          onSelect: () => selectRecommendedAlbum(idx),
        };
      });
  }, [activeAlbumIdx, selectRecommendedAlbum]);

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
      if (performance.now() < filterSuppressClickUntilRef.current) return;
      if (albumId === "all") {
        selectedFilterRef.current = "all";
        setSelectedFilterId("all");
        applyWorldTransforms(false);
        return;
      }
      const idx = GALLERY_ALBUMS.findIndex((a) => a.id === albumId);
      if (idx < 0) return;
      if (selectedFilterRef.current === albumId && nearestRef.current === idx) {
        openAlbum(idx, albumElsRef.current.get(albumId) ?? null);
        return;
      }
      selectedFilterRef.current = albumId;
      setSelectedFilterId(albumId);
      flyToAlbum(idx);
      applyWorldTransforms(false);
    },
    [applyWorldTransforms, flyToAlbum, openAlbum],
  );

  const scrollFilterBy = useCallback((deltaPx: number) => {
    const bar = filterBarRef.current;
    if (!bar) return;
    bar.scrollBy({
      left: deltaPx,
      behavior: reducedMotionRef.current ? "auto" : "smooth",
    });
  }, []);

  const handleFilterPointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const bar = filterBarRef.current;
    if (!bar || bar.scrollWidth <= bar.clientWidth + 2) return;
    filterDragRef.current = {
      active: true,
      captured: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: bar.scrollLeft,
    };
  };

  const handleFilterPointerMove = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    const drag = filterDragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;
    const bar = filterBarRef.current;
    if (!bar) return;
    const dx = event.clientX - drag.startX;
    if (!drag.captured && Math.abs(dx) > FILTER_DRAG_THRESHOLD_PX) {
      drag.captured = true;
      bar.setPointerCapture(event.pointerId);
      bar.classList.add("is-dragging");
    }
    if (!drag.captured) return;
    event.preventDefault();
    event.stopPropagation();
    bar.scrollLeft = drag.startScrollLeft - dx;
  };

  const finishFilterDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = filterDragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;
    const bar = filterBarRef.current;
    if (drag.captured && bar) {
      bar.classList.remove("is-dragging");
      if (bar.hasPointerCapture(event.pointerId)) {
        bar.releasePointerCapture(event.pointerId);
      }
      filterSuppressClickUntilRef.current = performance.now() + 200;
    }
    drag.active = false;
    drag.captured = false;
    drag.pointerId = -1;
  };

  useEffect(() => {
    return () => {
      clearMorphHandles();
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, [clearMorphHandles]);

  // Reliable horizontal scroll for the gallery filter via mouse wheel, drag, touch, and chevron buttons.
  useEffect(() => {
    const shell = filterShellRef.current;
    const bar = filterBarRef.current;
    if (!shell || !bar) return;

    const syncScrollEdges = () => {
      const maxScroll = Math.max(0, bar.scrollWidth - bar.clientWidth);
      const canStart = bar.scrollLeft > 4;
      const canEnd = maxScroll > 4 && bar.scrollLeft < maxScroll - 4;
      bar.classList.toggle("more-start", canStart);
      bar.classList.toggle("more-end", canEnd);
      setFilterScrollState((prev) =>
        prev.canStart === canStart && prev.canEnd === canEnd
          ? prev
          : { canStart, canEnd },
      );
    };

    const onFilterWheel = (event: WheelEvent) => {
      if (bar.scrollWidth <= bar.clientWidth + 2) return;
      const mult = event.deltaMode === 1 ? 28 : event.deltaMode === 2 ? 260 : 1;
      const rawX = event.deltaX * mult;
      const rawY = event.deltaY * mult;
      const delta = Math.abs(rawX) > Math.abs(rawY) ? rawX : rawY;
      if (Math.abs(delta) < 0.5) return;
      event.preventDefault();
      event.stopPropagation();
      bar.scrollLeft += delta * 1.15;
      syncScrollEdges();
    };

    syncScrollEdges();
    const rafId = window.requestAnimationFrame(syncScrollEdges);
    shell.addEventListener("wheel", onFilterWheel, { passive: false });
    bar.addEventListener("scroll", syncScrollEdges, { passive: true });
    window.addEventListener("resize", syncScrollEdges, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(syncScrollEdges);
      resizeObserver.observe(bar);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      shell.removeEventListener("wheel", onFilterWheel);
      bar.removeEventListener("scroll", syncScrollEdges);
      window.removeEventListener("resize", syncScrollEdges);
      resizeObserver?.disconnect();
    };
  }, [activeAlbum]);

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
      if ((event.target as Element)?.closest(".bottom-filter-shell")) return;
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
      closeAlbumImmediate();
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
  }, [closeAlbum, closeAlbumImmediate, flyToAlbum, showRelativeAlbum]);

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

  const hasFilterOverflow =
    filterScrollState.canStart || filterScrollState.canEnd;

  const overlayClassName = [
    "album-story-overlay",
    overlayPhase === "entering" ? "is-entering" : "",
    overlayPhase === "closing" ? "is-closing" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={stageRef}
      className="sky-wander-stage"
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={finishStageDrag}
      onPointerCancel={finishStageDrag}
    >
      <h1 className="visually-hidden">
        Photography Gallery by Nicholas Nanda Sulaksana
      </h1>

      <div className="sky-world-origin">
        {GALLERY_ALBUMS.map((album, idx) => {
          const coord = getAlbumCoordinate(album.id, idx);
          const isNearest = idx === nearestIndex;
          const isMorphHidden = morphHiddenAlbumId === album.id;
          const isSettled = settledAlbumId === album.id;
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
              className={
                isSettled ? "sky-album-node is-settled" : "sky-album-node"
              }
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
                onClick={(event) => {
                  if (performance.now() < suppressClickUntilRef.current) return;
                  openAlbum(idx, event.currentTarget);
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
                  <span
                    className={
                      isMorphHidden
                        ? "sky-album-cover is-morph-hidden"
                        : "sky-album-cover"
                    }
                  >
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

      {/* Bottom horizontally scrollable album filter aligned with the bare fan */}
      {!activeAlbum ? (
        <div ref={filterShellRef} className="bottom-filter-shell">
          {hasFilterOverflow ? (
            <button
              type="button"
              className="filter-scroll-arrow"
              aria-label="Scroll album filters left"
              disabled={!filterScrollState.canStart}
              onClick={() => scrollFilterBy(-190)}
            >
              &#8249;
            </button>
          ) : null}
          <div
            ref={filterBarRef}
            className="bottom-filter-bar gallery-filter-scroll"
            role="group"
            aria-label="Filter gallery albums"
            onPointerDown={handleFilterPointerDown}
            onPointerMove={handleFilterPointerMove}
            onPointerUp={finishFilterDrag}
            onPointerCancel={finishFilterDrag}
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
          {hasFilterOverflow ? (
            <button
              type="button"
              className="filter-scroll-arrow"
              aria-label="Scroll album filters right"
              disabled={!filterScrollState.canEnd}
              onClick={() => scrollFilterBy(190)}
            >
              &#8250;
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Transparent non-top-layer album overlay keeping sticky header and moving sky visible */}
      {activeAlbum ? (
        <div
          key={activeAlbum.id}
          ref={overlayRef}
          className={overlayClassName}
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
          <div className="overlay-scroll-shell">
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
              <header className="album-story-header story-reveal-1">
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
                      <div
                        ref={(node) => {
                          frameRefs.current[pIdx] = node;
                        }}
                        className={
                          pIdx === 0 && morphTargetHidden
                            ? "album-stream-frame is-morph-target-hidden"
                            : "album-stream-frame"
                        }
                      >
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
                        <span className="album-stream-index">
                          {String(pIdx + 1).padStart(2, "0")} /{" "}
                          {String(activeAlbum.photos.length).padStart(2, "0")}
                        </span>
                        <span className="album-stream-title">{photo.title}</span>
                        <p className="album-stream-note">{photo.caption}</p>
                        <span className="album-stream-spec">{photo.meta}</span>
                      </figcaption>
                    </figure>
                  </li>
                ))}
              </ol>

              <StoryRecommendations
                heading="Explore Next Album"
                items={recommendedAlbums}
              />
            </article>

            <MinimalStageFooter variant="overlay" />
          </div>
        </div>
      ) : null}
    </div>
  );
}
