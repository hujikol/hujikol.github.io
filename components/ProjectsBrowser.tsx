"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  PROJECT_SLOTS,
  type ProjectShowcaseFrame,
} from "@/lib/portfolio-data";
import {
  SPACE_WORLD_BOUNDS,
  clampSpaceCamera,
  findNearestProjectIndex,
  formatSpaceCoordinates,
  getProjectStarCoordinate,
} from "@/lib/sky-wander";
import { useSky } from "./SkyContext";

let cachedDisplayTransitionSupport: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (cachedDisplayTransitionSupport !== undefined) {
    return cachedDisplayTransitionSupport;
  }
  if (
    typeof window === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText =
    "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = "none";
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === "block";
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.CSS?.supports?.("overlay", "auto")) &&
    canTransitionDisplay()
  );
}

async function closeTopLayer(dialog: HTMLDialogElement) {
  if (!supportsTopLayerExit()) {
    dialog.setAttribute("data-closing", "");
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    }
    if (!dialog.hasAttribute("data-closing")) {
      return;
    }
    dialog.removeAttribute("data-closing");
  }
  dialog.close();
}

function ShowcasePlateSvg({
  kind,
}: {
  kind: ProjectShowcaseFrame["diagramKind"];
}) {
  if (kind === "economy") {
    return (
      <svg viewBox="0 0 600 390" fill="none" aria-hidden="true">
        <rect width="600" height="390" fill="#060e24" />
        <path
          d="M0 98 H600 M0 196 H600 M0 294 H600 M150 0 V390 M300 0 V390 M450 0 V390"
          stroke="#9ec5ff"
          strokeOpacity="0.1"
          strokeDasharray="4 8"
        />
        <circle cx="176" cy="202" r="96" stroke="#62d9b2" strokeOpacity="0.34" strokeWidth="1.4" />
        <circle cx="326" cy="176" r="118" stroke="#fff1c9" strokeOpacity="0.28" strokeWidth="1.4" />
        <circle cx="448" cy="236" r="78" stroke="#8ad8ff" strokeOpacity="0.34" strokeWidth="1.4" />
        <path d="M176 202 C226 112, 286 112, 326 176 S404 268, 448 236" stroke="#fff1c9" strokeOpacity="0.72" strokeWidth="2" />
        <circle cx="176" cy="202" r="7" fill="#62d9b2" />
        <circle cx="326" cy="176" r="8" fill="#fff1c9" />
        <circle cx="448" cy="236" r="7" fill="#8ad8ff" />
        <rect x="112" y="224" width="128" height="28" fill="#0b1d42" stroke="#62d9b2" strokeOpacity="0.6" />
        <text x="128" y="242" fill="#d9fff0" fontSize="10" fontFamily="monospace">STATE / RESOURCE</text>
        <rect x="262" y="102" width="128" height="28" fill="#17244d" stroke="#fff1c9" strokeOpacity="0.7" />
        <text x="278" y="120" fill="#fff1c9" fontSize="10" fontFamily="monospace">RULE ENGINE LOOP</text>
        <rect x="382" y="264" width="134" height="28" fill="#0d2940" stroke="#8ad8ff" strokeOpacity="0.65" />
        <text x="398" y="282" fill="#dff4ff" fontSize="10" fontFamily="monospace">PLAYER OUTCOME</text>
      </svg>
    );
  }

  if (kind === "rules") {
    return (
      <svg viewBox="0 0 480 440" fill="none" aria-hidden="true">
        <rect width="480" height="440" fill="#07102a" />
        <rect x="38" y="54" width="404" height="36" fill="#132552" stroke="#fff1c9" strokeOpacity="0.45" />
        <text x="58" y="76" fill="#fff1c9" fontSize="11" fontFamily="monospace">TRIGGER</text>
        <text x="190" y="76" fill="#fff1c9" fontSize="11" fontFamily="monospace">RULE CONTRACT</text>
        <text x="356" y="76" fill="#fff1c9" fontSize="11" fontFamily="monospace">STATE</text>
        {[128, 192, 256, 320].map((y, idx) => (
          <g key={y}>
            <line x1="38" y1={y + 30} x2="442" y2={y + 30} stroke="#9ec5ff" strokeOpacity="0.18" />
            <rect x="52" y={y - 8} width="98" height="16" fill="#8ad8ff" fillOpacity={0.22 + idx * 0.08} />
            <rect x="184" y={y - 8} width="142" height="16" fill="#9ec5ff" fillOpacity="0.2" />
            <rect
              x="354"
              y={y - 10}
              width="66"
              height="20"
              fill={idx === 2 ? "#3b1d41" : "#0e3542"}
              stroke={idx === 2 ? "#f39ec4" : "#62d9b2"}
              strokeOpacity="0.82"
            />
          </g>
        ))}
      </svg>
    );
  }

  if (kind === "uat") {
    return (
      <svg viewBox="0 0 600 370" fill="none" aria-hidden="true">
        <rect width="600" height="370" fill="#060f28" />
        <rect x="44" y="54" width="512" height="248" fill="#0b1838" stroke="#9ec5ff" strokeOpacity="0.24" />
        <line x1="44" y1="100" x2="556" y2="100" stroke="#fff1c9" strokeOpacity="0.34" />
        <text x="66" y="82" fill="#fff1c9" fontSize="11" fontFamily="monospace">SCENARIO</text>
        <text x="278" y="82" fill="#fff1c9" fontSize="11" fontFamily="monospace">SEVERITY</text>
        <text x="412" y="82" fill="#fff1c9" fontSize="11" fontFamily="monospace">SIGN-OFF GATE</text>
        {[136, 186, 236, 276].map((y, idx) => (
          <g key={y}>
            <line x1="60" y1={y + 18} x2="540" y2={y + 18} stroke="#9ec5ff" strokeOpacity="0.14" />
            <rect x="66" y={y - 6} width={160 - (idx % 2) * 28} height="12" fill="#9ec5ff" fillOpacity="0.28" />
            <rect
              x="278"
              y={y - 7}
              width="76"
              height="14"
              fill={idx === 1 ? "#3c1e3e" : "#0d2e3d"}
              stroke={idx === 1 ? "#f39ec4" : "#62d9b2"}
              strokeOpacity="0.72"
            />
            <circle cx="436" cy={y} r="6" fill={idx === 3 ? "#fff1c9" : "#62d9b2"} />
            <line x1="442" y1={y} x2="518" y2={y} stroke="#fff1c9" strokeOpacity="0.35" strokeDasharray="3 5" />
          </g>
        ))}
      </svg>
    );
  }

  if (kind === "workflow") {
    return (
      <svg viewBox="0 0 600 390" fill="none" aria-hidden="true">
        <rect width="600" height="390" fill="#060f28" />
        <line x1="40" y1="112" x2="560" y2="112" stroke="#9ec5ff" strokeOpacity="0.18" strokeDasharray="4 7" />
        <line x1="40" y1="214" x2="560" y2="214" stroke="#9ec5ff" strokeOpacity="0.18" strokeDasharray="4 7" />
        <line x1="40" y1="312" x2="560" y2="312" stroke="#9ec5ff" strokeOpacity="0.18" strokeDasharray="4 7" />
        <text x="40" y="76" fill="#9ec5ff" fillOpacity="0.7" fontSize="10" fontFamily="monospace">INTAKE</text>
        <text x="40" y="176" fill="#9ec5ff" fillOpacity="0.7" fontSize="10" fontFamily="monospace">HANDOFF</text>
        <text x="40" y="274" fill="#9ec5ff" fillOpacity="0.7" fontSize="10" fontFamily="monospace">DELIVERY</text>
        <path d="M196 90 H264 L292 184 H348" stroke="#fff1c9" strokeOpacity="0.8" strokeWidth="2" />
        <path d="M348 184 H384 L412 284 H462" stroke="#62d9b2" strokeOpacity="0.86" strokeWidth="2" />
        <rect x="116" y="66" width="84" height="46" fill="#132552" stroke="#8ad8ff" strokeOpacity="0.7" />
        <rect x="256" y="160" width="96" height="48" fill="#3b1d41" stroke="#f39ec4" strokeOpacity="0.88" />
        <rect x="404" y="260" width="112" height="48" fill="#0d2e3d" stroke="#62d9b2" strokeOpacity="0.82" />
        <text x="132" y="93" fill="#e9f2ff" fontSize="11" fontFamily="monospace">Request</text>
        <text x="272" y="188" fill="#ffe1ee" fontSize="11" fontFamily="monospace">Bottleneck</text>
        <text x="424" y="288" fill="#d9fff0" fontSize="11" fontFamily="monospace">Streamlined</text>
      </svg>
    );
  }

  if (kind === "handoff") {
    return (
      <svg viewBox="0 0 480 440" fill="none" aria-hidden="true">
        <rect width="480" height="440" fill="#07102a" />
        <circle cx="240" cy="212" r="138" stroke="#8ad8ff" strokeOpacity="0.22" strokeDasharray="4 6" />
        <circle cx="240" cy="212" r="78" stroke="#fff1c9" strokeOpacity="0.34" />
        <line x1="240" y1="212" x2="122" y2="126" stroke="#8ad8ff" strokeOpacity="0.65" strokeWidth="1.5" />
        <line x1="240" y1="212" x2="362" y2="132" stroke="#c39eff" strokeOpacity="0.65" strokeWidth="1.5" />
        <line x1="240" y1="212" x2="128" y2="306" stroke="#62d9b2" strokeOpacity="0.65" strokeWidth="1.5" />
        <line x1="240" y1="212" x2="352" y2="302" stroke="#fff1c9" strokeOpacity="0.65" strokeWidth="1.5" />
        <circle cx="240" cy="212" r="18" fill="#fff1c9" />
        <text x="232" y="216" fill="#071434" fontSize="10" fontWeight="700" fontFamily="monospace">BA</text>
        <circle cx="122" cy="126" r="10" fill="#8ad8ff" />
        <circle cx="362" cy="132" r="10" fill="#c39eff" />
        <circle cx="128" cy="306" r="10" fill="#62d9b2" />
        <circle cx="352" cy="302" r="10" fill="#fff1c9" />
        <text x="84" y="106" fill="#dff4ff" fontSize="10" fontFamily="monospace">BUSINESS</text>
        <text x="330" y="112" fill="#ebd9ff" fontSize="10" fontFamily="monospace">PRODUCT</text>
        <text x="108" y="336" fill="#d9fff0" fontSize="10" fontFamily="monospace">QA</text>
        <text x="322" y="332" fill="#fff1c9" fontSize="10" fontFamily="monospace">ENG</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 600 370" fill="none" aria-hidden="true">
      <rect width="600" height="370" fill="#060f28" />
      <line x1="62" y1="290" x2="540" y2="290" stroke="#9ec5ff" strokeOpacity="0.28" />
      <line x1="62" y1="68" x2="62" y2="290" stroke="#9ec5ff" strokeOpacity="0.28" />
      <rect x="92" y="168" width="112" height="122" fill="#132552" stroke="#8ad8ff" strokeOpacity="0.72" />
      <rect x="242" y="112" width="122" height="178" fill="#1a244f" stroke="#fff1c9" strokeOpacity="0.82" />
      <rect x="404" y="76" width="112" height="214" fill="#0e3442" stroke="#62d9b2" strokeOpacity="0.82" />
      <text x="122" y="232" fill="#dff4ff" fontSize="11" fontFamily="monospace">MVP</text>
      <text x="272" y="206" fill="#fff1c9" fontSize="11" fontFamily="monospace">PHASE 2</text>
      <text x="434" y="186" fill="#d9fff0" fontSize="11" fontFamily="monospace">SCALE</text>
    </svg>
  );
}

function ProjectBlueprintSvg({ id }: { id: string }) {
  if (id === "BA-01") return <ShowcasePlateSvg kind="economy" />;
  if (id === "BA-02") return <ShowcasePlateSvg kind="workflow" />;
  if (id === "BA-03") return <ShowcasePlateSvg kind="uat" />;
  return <ShowcasePlateSvg kind="handoff" />;
}

export function ProjectsBrowser() {
  const { paused, reducedMotion, wanderStateRef, setAtmosphere, setCue } = useSky();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [nearestIndex, setNearestIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [hudCoords, setHudCoords] = useState("RA 12h 00m / +0 deg");

  const stageRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nodeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const constellationRef = useRef<SVGGElement>(null);
  const radarViewportRef = useRef<HTMLDivElement>(null);

  const camRef = useRef({
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    velX: 0,
    velY: 0,
  });

  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTs: 0,
  });

  const keysRef = useRef(new Set<string>());
  const staticMode = paused || reducedMotion;
  const staticModeRef = useRef(staticMode);
  const activeIdRef = useRef(activeId);

  const starCoords = useMemo(
    () => PROJECT_SLOTS.map((p, idx) => getProjectStarCoordinate(p.id, idx)),
    [],
  );

  useEffect(() => {
    staticModeRef.current = staticMode;
  }, [staticMode]);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  const activeIndex = activeId
    ? PROJECT_SLOTS.findIndex((item) => item.id === activeId)
    : -1;
  const activeProject =
    activeIndex >= 0 ? PROJECT_SLOTS[activeIndex] ?? null : null;

  const syncDomPositions = useCallback(() => {
    const cam = camRef.current;

    if (constellationRef.current) {
      constellationRef.current.style.transform = `translate3d(${(-cam.x).toFixed(1)}px, ${(-cam.y).toFixed(1)}px, 0)`;
    }

    for (let i = 0; i < PROJECT_SLOTS.length; i++) {
      const el = nodeRefs.current[i];
      if (!el) continue;
      const coord = starCoords[i];
      const sx = (coord.x - cam.x) * coord.depth;
      const sy = (coord.y - cam.y) * coord.depth;
      const dist = Math.hypot(sx, sy);
      const focus = Math.max(0, Math.min(1, 1 - dist / 620));
      const scale = (0.9 + focus * 0.14).toFixed(3);
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale})`;
      el.style.zIndex = String(Math.round(10 + focus * 20));
      el.style.opacity = String(Math.max(0.45, Math.min(1, 1.05 - dist / 1450)).toFixed(3));
    }

    if (radarViewportRef.current) {
      const spanX = SPACE_WORLD_BOUNDS.maxX - SPACE_WORLD_BOUNDS.minX;
      const spanY = SPACE_WORLD_BOUNDS.maxY - SPACE_WORLD_BOUNDS.minY;
      const px = ((cam.x - SPACE_WORLD_BOUNDS.minX) / spanX) * 100;
      const py = ((cam.y - SPACE_WORLD_BOUNDS.minY) / spanY) * 100;
      radarViewportRef.current.style.left = `${px.toFixed(1)}%`;
      radarViewportRef.current.style.top = `${py.toFixed(1)}%`;
    }

    const bridge = wanderStateRef.current;
    bridge.active = true;
    bridge.mode = "space";
    bridge.camX = cam.x;
    bridge.camY = cam.y;
    bridge.cloudDensity = 0;
  }, [starCoords, wanderStateRef]);

  const glideToStar = useCallback(
    (index: number) => {
      const safeIdx =
        ((index % PROJECT_SLOTS.length) + PROJECT_SLOTS.length) %
        PROJECT_SLOTS.length;
      const coord = starCoords[safeIdx];
      const clamped = clampSpaceCamera(coord.x, coord.y);
      const cam = camRef.current;
      cam.velX = 0;
      cam.velY = 0;
      cam.targetX = clamped.x;
      cam.targetY = clamped.y;
      if (staticModeRef.current) {
        cam.x = clamped.x;
        cam.y = clamped.y;
        syncDomPositions();
        wanderStateRef.current.onManualMove?.();
      }
      setNearestIndex(safeIdx);
      setHudCoords(formatSpaceCoordinates(clamped.x, clamped.y));
    },
    [starCoords, syncDomPositions, wanderStateRef],
  );

  const recenterSpace = useCallback(() => {
    const cam = camRef.current;
    cam.velX = 0;
    cam.velY = 0;
    cam.targetX = 0;
    cam.targetY = 0;
    if (staticModeRef.current) {
      cam.x = 0;
      cam.y = 0;
      syncDomPositions();
      wanderStateRef.current.onManualMove?.();
    }
    setHudCoords(formatSpaceCoordinates(0, 0));
  }, [syncDomPositions, wanderStateRef]);

  const resetOverlayScroll = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.scrollTop = 0;
    dialog.style.setProperty("--overlay-scroll", "0");
    dialog.dataset.scrollContrast = "0.00";
  }, []);

  const openBrief = useCallback(
    (id: string) => {
      const idx = PROJECT_SLOTS.findIndex((p) => p.id === id);
      if (idx >= 0) {
        glideToStar(idx);
      }
      setActiveId(id);
      const dialog = dialogRef.current;
      if (dialog && !dialog.open) {
        dialog.removeAttribute("data-closing");
        dialog.showModal();
      }
      resetOverlayScroll();
    },
    [glideToStar, resetOverlayScroll],
  );

  const closeBrief = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      void closeTopLayer(dialog);
    }
  }, []);

  const showRelative = useCallback(
    (delta: number) => {
      if (PROJECT_SLOTS.length <= 1 || activeIndex < 0) return;
      const next =
        (activeIndex + delta + PROJECT_SLOTS.length) % PROJECT_SLOTS.length;
      glideToStar(next);
      setActiveId(PROJECT_SLOTS[next].id);
      resetOverlayScroll();
    },
    [activeIndex, glideToStar, resetOverlayScroll],
  );

  const handleOverlayScroll = useCallback(
    (event: React.UIEvent<HTMLDialogElement>) => {
      const el = event.currentTarget;
      const maxScroll = Math.max(el.scrollHeight - el.clientHeight, 1);
      const ratio = Math.max(0, Math.min(1, el.scrollTop / maxScroll));
      el.style.setProperty("--overlay-scroll", ratio.toFixed(3));
      el.dataset.scrollContrast = ratio.toFixed(2);
    },
    [],
  );

  // Activate deep-space wander bridge while mounted on /projects.
  useEffect(() => {
    const bridge = wanderStateRef.current;
    bridge.active = true;
    bridge.mode = "space";
    bridge.camX = 0;
    bridge.camY = 0;
    bridge.cloudDensity = 0;
    setAtmosphere(420.0, "Deep Space");
    setCue("Deep-space star map");
    syncDomPositions();
    bridge.onManualMove?.();

    return () => {
      bridge.active = false;
      bridge.mode = "none";
      bridge.camX = 0;
      bridge.camY = 0;
      bridge.cloudDensity = 0;
      bridge.onManualMove?.();
    };
  }, [setAtmosphere, setCue, syncDomPositions, wanderStateRef]);

  // Smooth space-drift animation loop (pauses cleanly when staticMode is active).
  useEffect(() => {
    let raf = 0;
    let lastTs = performance.now();
    let lastHudMs = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const cam = camRef.current;

      if (!activeIdRef.current) {
        const keys = keysRef.current;
        const speed = 560 * dt;
        let kdx = 0;
        let kdy = 0;
        if (keys.has("ArrowLeft") || keys.has("a") || keys.has("A")) kdx -= speed;
        if (keys.has("ArrowRight") || keys.has("d") || keys.has("D")) kdx += speed;
        if (keys.has("ArrowUp") || keys.has("w") || keys.has("W")) kdy -= speed;
        if (keys.has("ArrowDown") || keys.has("s") || keys.has("S")) kdy += speed;
        if (kdx !== 0 || kdy !== 0) {
          const clamped = clampSpaceCamera(cam.targetX + kdx, cam.targetY + kdy);
          cam.targetX = clamped.x;
          cam.targetY = clamped.y;
          cam.velX = 0;
          cam.velY = 0;
        }
      }

      if (!dragRef.current.active && (Math.abs(cam.velX) > 0.5 || Math.abs(cam.velY) > 0.5)) {
        const clamped = clampSpaceCamera(
          cam.targetX + cam.velX * dt,
          cam.targetY + cam.velY * dt,
        );
        cam.targetX = clamped.x;
        cam.targetY = clamped.y;
        const damp = Math.pow(0.055, dt);
        cam.velX *= damp;
        cam.velY *= damp;
      }

      if (staticModeRef.current) {
        cam.x = cam.targetX;
        cam.y = cam.targetY;
      } else {
        const follow = 1 - Math.exp(-8.5 * dt);
        cam.x += (cam.targetX - cam.x) * follow;
        cam.y += (cam.targetY - cam.y) * follow;
      }

      syncDomPositions();

      if (now - lastHudMs > 120) {
        lastHudMs = now;
        const near = findNearestProjectIndex(PROJECT_SLOTS, cam.x, cam.y);
        if (near >= 0) {
          setNearestIndex((prev) => (prev === near ? prev : near));
        }
        const nextCoords = formatSpaceCoordinates(cam.x, cam.y);
        setHudCoords((prev) => (prev === nextCoords ? prev : nextCoords));
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [syncDomPositions]);

  // Wheel panning on the star map (when dialog is closed).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onWheel = (event: WheelEvent) => {
      if (activeIdRef.current) return;
      event.preventDefault();
      const cam = camRef.current;
      const clamped = clampSpaceCamera(
        cam.targetX + event.deltaX * 0.85,
        cam.targetY + event.deltaY * 0.85,
      );
      cam.targetX = clamped.x;
      cam.targetY = clamped.y;
      cam.velX = 0;
      cam.velY = 0;
      if (staticModeRef.current) {
        cam.x = clamped.x;
        cam.y = clamped.y;
        syncDomPositions();
        wanderStateRef.current.onManualMove?.();
      }
    };

    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [syncDomPositions, wanderStateRef]);

  // Keyboard panning (Arrow / WASD).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (activeIdRef.current) return;
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d", "W", "A", "S", "D"].includes(
          event.key,
        )
      ) {
        keysRef.current.add(event.key);
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      keysRef.current.delete(event.key);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onClose = () => {
      setActiveId(null);
      dialog.returnValue = "";
      dialog.style.setProperty("--overlay-scroll", "0");
      dialog.dataset.scrollContrast = "0.00";
    };

    const onCancel = (event: Event) => {
      event.preventDefault();
      void closeTopLayer(dialog);
    };

    dialog.addEventListener("close", onClose);
    dialog.addEventListener("cancel", onCancel);
    return () => {
      dialog.removeEventListener("close", onClose);
      dialog.removeEventListener("cancel", onCancel);
    };
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || activeIdRef.current) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest(".space-hud, .space-dock, .space-radar")) return;
    dragRef.current = {
      active: true,
      moved: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      lastTs: performance.now(),
    };
    camRef.current.velX = 0;
    camRef.current.velY = 0;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    if (
      !drag.moved &&
      Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 6
    ) {
      drag.moved = true;
    }
    const now = performance.now();
    const dt = Math.max(0.008, (now - drag.lastTs) / 1000);
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastTs = now;

    const cam = camRef.current;
    const clamped = clampSpaceCamera(cam.targetX - dx, cam.targetY - dy);
    cam.targetX = clamped.x;
    cam.targetY = clamped.y;
    if (!staticModeRef.current) {
      cam.velX = (-dx / dt) * 0.42;
      cam.velY = (-dy / dt) * 0.42;
    } else {
      cam.x = clamped.x;
      cam.y = clamped.y;
      syncDomPositions();
      wanderStateRef.current.onManualMove?.();
    }
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;
    drag.active = false;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const constellationLines = useMemo(() => {
    const pairs: Array<[number, number]> = [];
    for (let i = 0; i < starCoords.length; i++) {
      pairs.push([i, (i + 1) % starCoords.length]);
    }
    return pairs;
  }, [starCoords]);

  return (
    <section
      ref={stageRef}
      className={
        dragging ? "space-map-stage space-map-dragging" : "space-map-stage"
      }
      aria-label="Interactive deep-space case-study star map"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div className="space-hud space-hud-top">
        <div className="space-hud-title">
          <p className="eyebrow">All Projects / Deep Space Chart</p>
          <h1>Star-map case studies</h1>
          <p className="space-hud-hint">
            Drag or scroll across the galaxy. Click any star coordinate to explore its dossier.
          </p>
        </div>
      </div>

      {/* Subtle astronomical constellation sightlines anchored to star coordinates */}
      <svg className="space-constellation-svg" aria-hidden="true">
        <g ref={constellationRef} className="space-constellation-group">
          {constellationLines.map(([aIdx, bIdx]) => {
            const a = starCoords[aIdx];
            const b = starCoords[bIdx];
            return (
              <line
                key={`${aIdx}-${bIdx}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className="space-constellation-line"
              />
            );
          })}
          <circle cx="0" cy="0" r="190" className="space-orbit-guide" />
          <circle cx="0" cy="0" r="410" className="space-orbit-guide" />
        </g>
      </svg>

      {/* Interactive star / distant-galaxy project nodes */}
      <div className="space-star-field">
        {PROJECT_SLOTS.map((project, idx) => {
          const coord = starCoords[idx];
          const isNearest = nearestIndex === idx;
          return (
            <button
              key={project.id}
              ref={(el) => {
                nodeRefs.current[idx] = el;
              }}
              type="button"
              className={`space-star-node space-star-tone-${project.starTone}${isNearest ? " is-nearest" : ""}`}
              style={
                {
                  "--star-ring": `${coord.ringRadius}px`,
                  "--star-delay": `${(-idx * 1.1).toFixed(2)}s`,
                } as React.CSSProperties
              }
              aria-label={`Explore ${project.id}: ${project.title} at ${project.sector}`}
              onClick={() => {
                if (dragRef.current.moved) return;
                openBrief(project.id);
              }}
            >
              <span className="space-star-visual" aria-hidden="true">
                <span className="space-star-orbit" />
                <span className="space-star-halo" />
                <span className="space-star-spikes" />
                <span className="space-star-core" />
              </span>

              <span className="space-star-callout">
                <span className="space-star-sector">
                  {project.id} · {project.sector}
                </span>
                <span className="space-star-title">{project.title}</span>
                <span className="space-star-role">{project.category}</span>
                {project.coverSrc ? (
                  <span className="space-star-thumb-wrap">
                    <img
                      src={project.coverSrc}
                      alt=""
                      className="space-star-thumb"
                      draggable={false}
                    />
                  </span>
                ) : null}
                <span className="space-star-cta">Click to explore</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom star coordinate dock + mini space radar */}
      <div className="space-hud space-hud-bottom">
        <div className="space-dock" role="navigation" aria-label="Jump to project star">
          {PROJECT_SLOTS.map((project, idx) => (
            <button
              key={project.id}
              type="button"
              className={
                nearestIndex === idx
                  ? "space-dock-btn space-dock-btn-active"
                  : "space-dock-btn"
              }
              onClick={() => glideToStar(idx)}
              onDoubleClick={() => openBrief(project.id)}
            >
              <span className={`space-dock-dot space-star-tone-${project.starTone}`} aria-hidden="true" />
              <span>{project.id}</span>
              <span className="space-dock-label">{project.title.replace("[Draft Slot] ", "")}</span>
            </button>
          ))}
          <button
            type="button"
            className="space-dock-btn space-dock-reset"
            onClick={recenterSpace}
          >
            Center
          </button>
        </div>

        <div className="space-radar" aria-hidden="true">
          <div className="space-radar-grid">
            {PROJECT_SLOTS.map((project, idx) => {
              const coord = starCoords[idx];
              const spanX = SPACE_WORLD_BOUNDS.maxX - SPACE_WORLD_BOUNDS.minX;
              const spanY = SPACE_WORLD_BOUNDS.maxY - SPACE_WORLD_BOUNDS.minY;
              const left = ((coord.x - SPACE_WORLD_BOUNDS.minX) / spanX) * 100;
              const top = ((coord.y - SPACE_WORLD_BOUNDS.minY) / spanY) * 100;
              return (
                <span
                  key={project.id}
                  className={
                    nearestIndex === idx
                      ? `space-radar-star is-active space-star-tone-${project.starTone}`
                      : `space-radar-star space-star-tone-${project.starTone}`
                  }
                  style={{ left: `${left.toFixed(1)}%`, top: `${top.toFixed(1)}%` }}
                />
              );
            })}
            <div ref={radarViewportRef} className="space-radar-viewport" />
          </div>
          <span className="space-radar-readout">{hudCoords}</span>
        </div>
      </div>

      {/* Streamlined case-study overlay with unobstructed editorial quotes */}
      <dialog
        ref={dialogRef}
        className="project-overlay-dialog"
        aria-labelledby="project-dialog-title"
        data-scroll-contrast="0.00"
        onScroll={handleOverlayScroll}
      >
        {activeProject ? (
          <div className="overlay-shell">
            <header className="overlay-topbar">
              <div className="overlay-topbar-inner">
                <p className="overlay-crumb">
                  {activeProject.id} / {activeProject.sector} / {activeProject.title}
                </p>
                <div className="overlay-topbar-actions">
                  <button
                    type="button"
                    className="btn-inline"
                    onClick={() => showRelative(-1)}
                  >
                    Prev star
                  </button>
                  <button
                    type="button"
                    className="btn-inline"
                    onClick={() => showRelative(1)}
                  >
                    Next star
                  </button>
                  <button type="button" className="btn-inline" onClick={closeBrief}>
                    Close
                  </button>
                </div>
              </div>
              <span className="overlay-scroll-meter" aria-hidden="true" />
            </header>

            <article className="overlay-article">
              <section className="overlay-hero-grid" aria-label="Case study overview">
                <div className="overlay-hero-meta">
                  <p className="overlay-kicker">
                    {activeProject.sector} · {activeProject.starCoordLabel}
                  </p>
                  <h2 id="project-dialog-title" className="overlay-title">
                    {activeProject.title}
                  </h2>
                  <p className="overlay-lead">{activeProject.summary}</p>

                  <dl className="overlay-spec-table">
                    <div>
                      <dt>Role</dt>
                      <dd>{activeProject.role}</dd>
                    </div>
                    <div>
                      <dt>Discipline</dt>
                      <dd>{activeProject.category}</dd>
                    </div>
                    <div>
                      <dt>Timeline</dt>
                      <dd>{activeProject.timeframe}</dd>
                    </div>
                  </dl>
                </div>

                <figure className="overlay-cover-figure">
                  <div className="editorial-plate">
                    {activeProject.coverSrc ? (
                      <img
                        src={activeProject.coverSrc}
                        alt={`${activeProject.title} project banner`}
                        className="editorial-plate-img"
                      />
                    ) : (
                      <ProjectBlueprintSvg id={activeProject.id} />
                    )}
                  </div>
                  <figcaption className="editorial-caption">
                    <span>FIG. 00 / OVERVIEW</span>
                    <span>{activeProject.status.toUpperCase()}</span>
                  </figcaption>
                </figure>
              </section>

              <section className="overlay-brief-section" aria-label="Business analysis summary">
                <div className="overlay-section-rule">
                  <span>(01) BA Summary</span>
                  <span>{activeProject.category}</span>
                </div>
                <div className="overlay-brief-grid overlay-brief-grid-3">
                  <div>
                    <h3>01 / Challenge</h3>
                    <p>{activeProject.problemContext}</p>
                  </div>
                  <div>
                    <h3>02 / Approach &amp; Deliverables</h3>
                    <p>{activeProject.analysisApproach}</p>
                    <ul>
                      {activeProject.deliverables.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3>03 / Outcome</h3>
                    <p>{activeProject.outcome}</p>
                  </div>
                </div>
              </section>

              <section className="overlay-showcase-section" aria-label="Visual showcase">
                <div className="overlay-section-rule">
                  <span>
                    (02) Showcase · {String(activeProject.showcaseFrames.length).padStart(2, "0")} Figures
                  </span>
                  <span>Annotated plates</span>
                </div>

                <div className="editorial-showcase-grid">
                  {activeProject.showcaseFrames.map((frame) => (
                    <figure
                      key={`${activeProject.id}-${frame.fig}`}
                      className={`editorial-figure editorial-layout-${frame.layout}`}
                    >
                      <div className={`editorial-quote-box editorial-tone-${frame.boxTone}`}>
                        <span className="editorial-quote-tag">
                          {frame.fig} / {frame.title}
                        </span>
                        <blockquote>{frame.quote}</blockquote>
                        <p>{frame.context}</p>
                      </div>

                      <div className="editorial-plate">
                        {frame.src ? (
                          <img
                            src={frame.src}
                            alt={`${activeProject.title}: ${frame.title}`}
                            className="editorial-plate-img"
                            loading="lazy"
                          />
                        ) : (
                          <ShowcasePlateSvg kind={frame.diagramKind} />
                        )}
                      </div>

                      <figcaption className="editorial-caption">
                        <span>
                          {frame.fig} / {frame.isPlaceholder ? "TEMPLATE VISUAL SLOT" : frame.title}
                        </span>
                        <span>{frame.dimensions}</span>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </section>

              <footer className="overlay-footer">
                <span>
                  Star {activeIndex + 1} of {PROJECT_SLOTS.length}
                </span>
                <div className="overlay-footer-nav">
                  <button
                    type="button"
                    className="btn-inline"
                    onClick={() => showRelative(-1)}
                  >
                    Previous star
                  </button>
                  <button
                    type="button"
                    className="btn-inline"
                    onClick={() => showRelative(1)}
                  >
                    Next star
                  </button>
                  <button type="button" className="btn-inline" onClick={closeBrief}>
                    Return to star map
                  </button>
                </div>
              </footer>
            </article>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
