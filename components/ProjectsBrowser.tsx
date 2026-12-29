"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  PROJECT_SLOTS,
  type ProjectShowcaseFrame,
} from "@/lib/portfolio-data";
import { tokenizeProjectText } from "@/lib/project-links";
import {
  clampSpaceCameraToProjects,
  findNearestProjectIndex,
  getProjectStarCoordinate,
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

type OverlayPhase = "closed" | "entering" | "open" | "closing";

function RichProjectText({
  text,
  prRepoUrl,
}: {
  text: string;
  prRepoUrl?: string;
}) {
  const segments = useMemo(
    () => tokenizeProjectText(text, { prRepoUrl }),
    [text, prRepoUrl],
  );
  return (
    <>
      {segments.map((seg, idx) =>
        seg.kind === "link" ? (
          <a
            key={`${idx}-${seg.href}`}
            href={seg.href}
            target="_blank"
            rel="noopener noreferrer"
            className="story-inline-link"
          >
            {seg.text}
          </a>
        ) : (
          <Fragment key={idx}>{seg.text}</Fragment>
        ),
      )}
    </>
  );
}

function ShowcasePlateSvg({
  kind,
}: {
  kind: ProjectShowcaseFrame["diagramKind"];
}) {
  if (kind === "api") {
    return (
      <svg viewBox="0 0 600 390" fill="none" aria-hidden="true">
        <rect width="600" height="390" fill="#060e24" />
        <path
          d="M0 98 H600 M0 196 H600 M0 294 H600 M150 0 V390 M300 0 V390 M450 0 V390"
          stroke="#9ec5ff"
          strokeOpacity="0.1"
          strokeDasharray="4 8"
        />
        <rect x="44" y="138" width="136" height="114" fill="#10214a" stroke="#fff1c9" strokeOpacity="0.72" />
        <text x="58" y="176" fill="#fff1c9" fontSize="11" fontFamily="monospace">57 GATEWAY</text>
        <text x="58" y="198" fill="#d9e8ff" fontSize="9.5" fontFamily="monospace">SIGNED REQUESTS</text>
        <text x="58" y="218" fill="#8ad8ff" fontSize="10" fontFamily="monospace">3 USER ROLES</text>
        <rect x="232" y="122" width="142" height="146" fill="#0d2940" stroke="#62d9b2" strokeOpacity="0.82" />
        <text x="248" y="164" fill="#62d9b2" fontSize="11" fontFamily="monospace">50 SERVICES</text>
        <text x="248" y="188" fill="#e9f2ff" fontSize="9.5" fontFamily="monospace">330 OF 330 PASS</text>
        <text x="248" y="210" fill="#fff1c9" fontSize="10" fontFamily="monospace">195 ROUTINES</text>
        <text x="248" y="232" fill="#9ec5ff" fontSize="9.5" fontFamily="monospace">SECURITY AUDITED</text>
        <rect x="424" y="138" width="132" height="114" fill="#18224a" stroke="#8ad8ff" strokeOpacity="0.72" />
        <text x="440" y="176" fill="#8ad8ff" fontSize="11" fontFamily="monospace">23,000+</text>
        <text x="440" y="198" fill="#e9f2ff" fontSize="9.5" fontFamily="monospace">RETAIL STORES</text>
        <text x="440" y="218" fill="#62d9b2" fontSize="9.5" fontFamily="monospace">80% FASTER FIX</text>
        <path d="M180 195 H232 M374 195 H424" stroke="#fff1c9" strokeWidth="2" />
        <circle cx="206" cy="195" r="5" fill="#fff1c9" />
        <circle cx="399" cy="195" r="5" fill="#62d9b2" />
      </svg>
    );
  }

  if (kind === "cloud") {
    return (
      <svg viewBox="0 0 600 390" fill="none" aria-hidden="true">
        <rect width="600" height="390" fill="#061026" />
        <circle cx="145" cy="195" r="76" stroke="#8ad8ff" strokeOpacity="0.34" strokeDasharray="5 6" />
        <circle cx="145" cy="195" r="46" fill="#0d2940" stroke="#8ad8ff" strokeOpacity="0.82" />
        <text x="112" y="191" fill="#dff4ff" fontSize="9.5" fontFamily="monospace">LOCATION</text>
        <text x="118" y="208" fill="#62d9b2" fontSize="9" fontFamily="monospace">OFFLINE</text>
        <path d="M191 195 H254" stroke="#fff1c9" strokeWidth="2" />
        <rect x="254" y="120" width="138" height="62" fill="#132552" stroke="#fff1c9" strokeOpacity="0.75" />
        <text x="270" y="148" fill="#fff1c9" fontSize="10" fontFamily="monospace">QUEUE SYNC</text>
        <text x="270" y="166" fill="#d9e8ff" fontSize="9" fontFamily="monospace">OUTBOX STORE</text>
        <rect x="254" y="208" width="138" height="62" fill="#132552" stroke="#62d9b2" strokeOpacity="0.75" />
        <text x="270" y="236" fill="#62d9b2" fontSize="9.5" fontFamily="monospace">BACKGROUND</text>
        <text x="270" y="254" fill="#d9e8ff" fontSize="9" fontFamily="monospace">WORKERS</text>
        <path d="M392 151 L436 195 L392 239" stroke="#62d9b2" strokeWidth="1.8" />
        <rect x="436" y="152" width="128" height="86" fill="#0d2e3d" stroke="#fff1c9" strokeOpacity="0.65" />
        <text x="452" y="186" fill="#fff1c9" fontSize="10" fontFamily="monospace">69 SCREENS</text>
        <text x="452" y="206" fill="#d9fff0" fontSize="9" fontFamily="monospace">2 DAY PLANS</text>
        <text x="452" y="224" fill="#8ad8ff" fontSize="9" fontFamily="monospace">ANALYTICS</text>
      </svg>
    );
  }

  if (kind === "architecture") {
    return (
      <svg viewBox="0 0 600 390" fill="none" aria-hidden="true">
        <rect width="600" height="390" fill="#080e26" />
        <rect x="52" y="64" width="496" height="68" fill="#151f4a" stroke="#cfaeff" strokeOpacity="0.78" />
        <text x="72" y="96" fill="#ebd9ff" fontSize="10.5" fontFamily="monospace">NEXT.JS 15 EDGE · STRICT SECURITY · TEST GATE</text>
        <text x="72" y="116" fill="#fff1c9" fontSize="9.5" fontFamily="monospace">ZERO-COST SPLIT STORAGE · 6 ACCESS ROLES</text>
        <rect x="52" y="176" width="148" height="142" fill="#0e2046" stroke="#8ad8ff" strokeOpacity="0.7" />
        <text x="68" y="216" fill="#8ad8ff" fontSize="10" fontFamily="monospace">GITHUB</text>
        <text x="68" y="238" fill="#e9f2ff" fontSize="9" fontFamily="monospace">CONTENT STORE</text>
        <rect x="226" y="176" width="148" height="142" fill="#10293e" stroke="#62d9b2" strokeOpacity="0.7" />
        <text x="242" y="216" fill="#62d9b2" fontSize="10" fontFamily="monospace">DRIVE PROXY</text>
        <text x="242" y="238" fill="#e9f2ff" fontSize="9" fontFamily="monospace">7 DAY CACHE</text>
        <rect x="400" y="176" width="148" height="142" fill="#231942" stroke="#fff1c9" strokeOpacity="0.7" />
        <text x="416" y="216" fill="#fff1c9" fontSize="10" fontFamily="monospace">FIREBASE</text>
        <text x="416" y="238" fill="#e9f2ff" fontSize="9" fontFamily="monospace">BOOKING LOCKS</text>
        <path d="M126 132 V176 M300 132 V176 M474 132 V176" stroke="#cfaeff" strokeOpacity="0.7" strokeWidth="1.6" />
      </svg>
    );
  }

  if (kind === "simulator") {
    return (
      <svg viewBox="0 0 600 390" fill="none" aria-hidden="true">
        <rect width="600" height="390" fill="#061028" />
        <path
          d="M54 195 Q102 120 150 195 T246 195 T342 195"
          stroke="#62d9b2"
          strokeWidth="2.4"
        />
        <path
          d="M54 195 Q102 156 150 195 T246 195 T342 195"
          stroke="#8ad8ff"
          strokeOpacity="0.7"
          strokeWidth="1.6"
        />
        <rect x="52" y="64" width="286" height="52" fill="#0d2940" stroke="#8ad8ff" strokeOpacity="0.72" />
        <text x="68" y="95" fill="#dff4ff" fontSize="10.5" fontFamily="monospace">LOCAL SPEECH · SILENCE DETECT</text>
        <rect x="374" y="64" width="174" height="262" fill="#132552" stroke="#fff1c9" strokeOpacity="0.76" />
        <text x="392" y="106" fill="#fff1c9" fontSize="10.5" fontFamily="monospace">QUOTE-VERIFIED</text>
        <text x="392" y="128" fill="#fff1c9" fontSize="10.5" fontFamily="monospace">RUBRIC GRADING</text>
        <line x1="392" y1="152" x2="530" y2="152" stroke="#9ec5ff" strokeOpacity="0.28" />
        <text x="392" y="186" fill="#62d9b2" fontSize="10.5" fontFamily="monospace">494 TESTS</text>
        <text x="392" y="212" fill="#e9f2ff" fontSize="10" fontFamily="monospace">80+ TOPICS</text>
        <text x="392" y="236" fill="#e9f2ff" fontSize="10" fontFamily="monospace">64 CUE CARDS</text>
        <text x="392" y="260" fill="#8ad8ff" fontSize="9.5" fontFamily="monospace">LOCAL STORAGE</text>
        <rect x="52" y="274" width="286" height="52" fill="#10214a" stroke="#62d9b2" strokeOpacity="0.65" />
        <text x="68" y="305" fill="#d9fff0" fontSize="10.5" fontFamily="monospace">NO SERVER · REACT 19</text>
      </svg>
    );
  }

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
      <svg viewBox="0 0 600 390" fill="none" aria-hidden="true">
        <rect width="600" height="390" fill="#07102a" />
        <rect x="44" y="54" width="512" height="38" fill="#132552" stroke="#fff1c9" strokeOpacity="0.45" />
        <text x="66" y="78" fill="#fff1c9" fontSize="11" fontFamily="monospace">TRIGGER</text>
        <text x="226" y="78" fill="#fff1c9" fontSize="11" fontFamily="monospace">RULE CONTRACT</text>
        <text x="448" y="78" fill="#fff1c9" fontSize="11" fontFamily="monospace">STATE</text>
        {[128, 190, 252, 314].map((y, idx) => (
          <g key={y}>
            <line x1="44" y1={y + 28} x2="556" y2={y + 28} stroke="#9ec5ff" strokeOpacity="0.18" />
            <rect x="64" y={y - 8} width="120" height="16" fill="#8ad8ff" fillOpacity={0.22 + idx * 0.08} />
            <rect x="224" y={y - 8} width="180" height="16" fill="#9ec5ff" fillOpacity="0.2" />
            <rect
              x="448"
              y={y - 10}
              width="78"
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
        <text x="40" y="76" fill="#9ec5ff" fillOpacity="0.86" fontSize="10" fontFamily="monospace">INTAKE</text>
        <text x="40" y="176" fill="#9ec5ff" fillOpacity="0.86" fontSize="10" fontFamily="monospace">HANDOFF</text>
        <text x="40" y="274" fill="#9ec5ff" fillOpacity="0.86" fontSize="10" fontFamily="monospace">DELIVERY</text>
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
      <svg viewBox="0 0 600 390" fill="none" aria-hidden="true">
        <rect width="600" height="390" fill="#07102a" />
        <circle cx="300" cy="195" r="132" stroke="#8ad8ff" strokeOpacity="0.22" strokeDasharray="4 6" />
        <circle cx="300" cy="195" r="74" stroke="#fff1c9" strokeOpacity="0.34" />
        <line x1="300" y1="195" x2="176" y2="114" stroke="#8ad8ff" strokeOpacity="0.65" strokeWidth="1.5" />
        <line x1="300" y1="195" x2="424" y2="118" stroke="#c39eff" strokeOpacity="0.65" strokeWidth="1.5" />
        <line x1="300" y1="195" x2="182" y2="286" stroke="#62d9b2" strokeOpacity="0.65" strokeWidth="1.5" />
        <line x1="300" y1="195" x2="414" y2="282" stroke="#fff1c9" strokeOpacity="0.65" strokeWidth="1.5" />
        <circle cx="300" cy="195" r="34" fill="#fff1c9" />
        <text x="275" y="199" fill="#071434" fontSize="9.5" fontWeight="700" fontFamily="monospace">ANALYST</text>
        <circle cx="176" cy="114" r="10" fill="#8ad8ff" />
        <circle cx="424" cy="118" r="10" fill="#c39eff" />
        <circle cx="182" cy="286" r="10" fill="#62d9b2" />
        <circle cx="414" cy="282" r="10" fill="#fff1c9" />
        <text x="136" y="94" fill="#dff4ff" fontSize="10" fontFamily="monospace">BUSINESS</text>
        <text x="394" y="98" fill="#ebd9ff" fontSize="10" fontFamily="monospace">PRODUCT</text>
        <text x="148" y="316" fill="#d9fff0" fontSize="10" fontFamily="monospace">QUALITY</text>
        <text x="372" y="312" fill="#fff1c9" fontSize="10" fontFamily="monospace">ENGINEERING</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 600 370" fill="none" aria-hidden="true">
      <rect width="600" height="370" fill="#060f28" />
      <line x1="62" y1="290" x2="540" y2="290" stroke="#9ec5ff" strokeOpacity="0.28" />
      <line x1="62" y1="68" x2="62" y2="290" stroke="#9ec5ff" strokeOpacity="0.28" />
      <rect x="92" y="168" width="118" height="122" fill="#132552" stroke="#8ad8ff" strokeOpacity="0.72" />
      <rect x="242" y="112" width="122" height="178" fill="#1a244f" stroke="#fff1c9" strokeOpacity="0.82" />
      <rect x="404" y="76" width="112" height="214" fill="#0e3442" stroke="#62d9b2" strokeOpacity="0.82" />
      <text x="112" y="232" fill="#dff4ff" fontSize="10.5" fontFamily="monospace">PHASE ONE</text>
      <text x="270" y="206" fill="#fff1c9" fontSize="10.5" fontFamily="monospace">PHASE TWO</text>
      <text x="434" y="186" fill="#d9fff0" fontSize="11" fontFamily="monospace">SCALE</text>
    </svg>
  );
}

export function ProjectsBrowser() {
  const { paused, reducedMotion, wanderStateRef, setAtmosphere, setCue } = useSky();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overlayPhase, setOverlayPhase] = useState<OverlayPhase>("closed");
  const [morphHiddenId, setMorphHiddenId] = useState<string | null>(null);
  const [morphTargetHidden, setMorphTargetHidden] = useState(false);
  const [settledId, setSettledId] = useState<string | null>(null);
  const [nearestIndex, setNearestIndex] = useState(0);
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const nodeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const constellationRef = useRef<SVGGElement>(null);
  const heroPlateRef = useRef<HTMLDivElement | null>(null);
  const walkthroughPlateRefs = useRef<Array<HTMLDivElement | null>>([]);
  const morphHandleRef = useRef<ZoomMorphHandle | null>(null);
  const morphRafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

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
    captured: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTs: 0,
    suppressClickUntil: 0,
  });

  const keysRef = useRef(new Set<string>());
  const staticMode = paused || reducedMotion;
  const staticModeRef = useRef(staticMode);
  const activeIdRef = useRef(activeId);
  const overlayPhaseRef = useRef<OverlayPhase>("closed");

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

  useEffect(() => {
    overlayPhaseRef.current = overlayPhase;
  }, [overlayPhase]);

  const clampCameraSafe = useCallback((x: number, y: number) => {
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    return clampSpaceCameraToProjects(x, y, PROJECT_SLOTS, vw, vh);
  }, []);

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
      const focus = Math.max(0, Math.min(1, 1 - dist / 640));
      const scale = (0.91 + focus * 0.12).toFixed(3);
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale})`;
      el.style.zIndex = String(Math.round(10 + focus * 20));
      const baseOpacity = Math.max(0.46, Math.min(1, 1.06 - dist / 1500));
      el.style.opacity = baseOpacity.toFixed(3);
    }

    const bridge = wanderStateRef.current;
    bridge.active = true;
    bridge.mode = "space";
    bridge.camX = cam.x;
    bridge.camY = cam.y;
    bridge.cloudDensity = 0;
  }, [starCoords, wanderStateRef]);

  const glideToProject = useCallback(
    (index: number) => {
      const safeIdx =
        ((index % PROJECT_SLOTS.length) + PROJECT_SLOTS.length) %
        PROJECT_SLOTS.length;
      const coord = starCoords[safeIdx];
      const clamped = clampCameraSafe(coord.x, coord.y);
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
    },
    [clampCameraSafe, starCoords, syncDomPositions, wanderStateRef],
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

  const triggerProjectSettle = useCallback((projectId: string) => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    setSettledId(projectId);
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      setSettledId(null);
    }, 380);
  }, []);

  const openBrief = useCallback(
    (id: string, originEl?: HTMLElement | null) => {
      clearMorphHandles();
      if (document.activeElement instanceof HTMLElement) {
        lastTriggerRef.current = document.activeElement;
      }
      const idx = PROJECT_SLOTS.findIndex((p) => p.id === id);
      const nodeEl = idx >= 0 ? nodeRefs.current[idx] : null;
      const mediaEl =
        (originEl?.querySelector(".space-star-media") as HTMLElement | null) ??
        (nodeEl?.querySelector(".space-star-media") as HTMLElement | null);
      const fromRect = mediaEl?.getBoundingClientRect() ?? null;
      const ghostClone = buildMediaGhostClone(mediaEl);

      const canMorph =
        activeIdRef.current === null &&
        !staticModeRef.current &&
        Boolean(fromRect && fromRect.width >= 16 && ghostClone);

      if (idx >= 0) {
        glideToProject(idx);
      }

      if (!canMorph || !fromRect || !ghostClone) {
        setMorphHiddenId(null);
        setMorphTargetHidden(false);
        setOverlayPhase("open");
        setActiveId(id);
        requestAnimationFrame(() => {
          resetOverlayScroll();
          closeBtnRef.current?.focus({ preventScroll: true });
        });
        return;
      }

      setMorphHiddenId(id);
      setMorphTargetHidden(true);
      setOverlayPhase("entering");
      setActiveId(id);

      morphRafRef.current = window.requestAnimationFrame(() => {
        resetOverlayScroll();
        morphRafRef.current = window.requestAnimationFrame(() => {
          morphRafRef.current = null;
          const targetPlate = heroPlateRef.current;
          const toRect = targetPlate?.getBoundingClientRect() ?? null;
          if (!toRect || toRect.width < 16) {
            setMorphTargetHidden(false);
            setMorphHiddenId(null);
            setOverlayPhase("open");
            closeBtnRef.current?.focus({ preventScroll: true });
            return;
          }
          morphHandleRef.current = runThumbnailZoomMorph({
            fromRect,
            toRect,
            cloneNode: ghostClone,
            fromTiltDeg: 0,
            toTiltDeg: 0,
            fromRadius: "4px",
            toRadius: "10px",
            durationMs: 420,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            onDone: () => {
              morphHandleRef.current = null;
              setMorphTargetHidden(false);
              setMorphHiddenId(null);
              setOverlayPhase("open");
              closeBtnRef.current?.focus({ preventScroll: true });
            },
          });
        });
      });
    },
    [clearMorphHandles, glideToProject, resetOverlayScroll],
  );

  const closeBriefImmediate = useCallback(() => {
    clearMorphHandles();
    setMorphHiddenId(null);
    setMorphTargetHidden(false);
    setOverlayPhase("closed");
    setActiveId(null);
  }, [clearMorphHandles]);

  const closeBrief = useCallback(() => {
    const curId = activeIdRef.current;
    if (!curId || overlayPhaseRef.current === "closing") return;
    clearMorphHandles();

    const finishClose = (withSettle: boolean) => {
      setMorphHiddenId(null);
      setMorphTargetHidden(false);
      setOverlayPhase("closed");
      setActiveId(null);
      if (withSettle) {
        triggerProjectSettle(curId);
      }
      requestAnimationFrame(() => {
        lastTriggerRef.current?.focus({ preventScroll: true });
      });
    };

    if (staticModeRef.current) {
      finishClose(false);
      return;
    }

    const idx = PROJECT_SLOTS.findIndex((p) => p.id === curId);
    const destNode = idx >= 0 ? nodeRefs.current[idx] : null;
    const destMedia =
      (destNode?.querySelector(".space-star-media") as HTMLElement | null) ??
      null;
    const toRect = destMedia?.getBoundingClientRect() ?? null;
    const visiblePlate = pickMostVisibleElement([
      heroPlateRef.current,
      ...walkthroughPlateRefs.current,
    ]);
    const ghostClone =
      buildMediaGhostClone(visiblePlate) ?? buildMediaGhostClone(destMedia);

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
    const fallbackW = Math.min(480, vw * 0.74);
    const fallbackH = fallbackW * 0.64;
    const fromRect =
      visiblePlate?.getBoundingClientRect() ??
      new DOMRect(
        (vw - fallbackW) * 0.5,
        (vh - fallbackH) * 0.44,
        fallbackW,
        fallbackH,
      );

    if (visiblePlate) {
      visiblePlate.classList.add("is-morph-target-hidden");
    }
    setMorphHiddenId(curId);
    setOverlayPhase("closing");

    morphHandleRef.current = runThumbnailZoomMorph({
      fromRect,
      toRect,
      cloneNode: ghostClone,
      fromTiltDeg: 0,
      toTiltDeg: 0,
      fromRadius: "10px",
      toRadius: "4px",
      durationMs: 390,
      easing: "cubic-bezier(0.32, 0, 0.2, 1)",
      fadeFromOpacity: visiblePlate ? 1 : 0.9,
      fadeToOpacity: 1,
      onDone: () => {
        morphHandleRef.current = null;
        finishClose(true);
      },
    });
  }, [clearMorphHandles, triggerProjectSettle]);

  const selectRecommendedProject = useCallback(
    (projectId: string) => {
      clearMorphHandles();
      setMorphHiddenId(null);
      setMorphTargetHidden(false);
      setOverlayPhase("open");
      const nextIdx = PROJECT_SLOTS.findIndex((p) => p.id === projectId);
      if (nextIdx >= 0) {
        glideToProject(nextIdx);
      }
      setActiveId(projectId);
      requestAnimationFrame(() => {
        resetOverlayScroll();
      });
    },
    [clearMorphHandles, glideToProject, resetOverlayScroll],
  );

  const recommendedProjects = useMemo(() => {
    if (activeIndex < 0) return [];
    return [1, 2, 3]
      .filter((offset) => offset < PROJECT_SLOTS.length)
      .map((offset) => {
        const project = PROJECT_SLOTS[(activeIndex + offset) % PROJECT_SLOTS.length];
        return {
          id: project.id,
          title: project.title,
          onSelect: () => selectRecommendedProject(project.id),
        };
      });
  }, [activeIndex, selectRecommendedProject]);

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

  useEffect(() => {
    return () => {
      clearMorphHandles();
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, [clearMorphHandles]);

  // Close overlay on Escape key or when header navigation is clicked.
  useEffect(() => {
    const onCloseEvent = () => {
      closeBriefImmediate();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && activeIdRef.current) {
        event.preventDefault();
        closeBrief();
      }
    };
    window.addEventListener("close-project-detail", onCloseEvent);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("close-project-detail", onCloseEvent);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [closeBrief, closeBriefImmediate]);

  // Activate deep-space wander bridge while mounted on /projects.
  useEffect(() => {
    const bridge = wanderStateRef.current;
    bridge.active = true;
    bridge.mode = "space";
    bridge.camX = 0;
    bridge.camY = 0;
    bridge.cloudDensity = 0;
    setAtmosphere(420.0, "Deep Space");
    setCue("Deep-space project map");
    syncDomPositions();
    bridge.onManualMove?.();

    const onResize = () => {
      const cam = camRef.current;
      const cl = clampCameraSafe(cam.targetX, cam.targetY);
      cam.targetX = cl.x;
      cam.targetY = cl.y;
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      window.removeEventListener("resize", onResize);
      bridge.active = false;
      bridge.mode = "none";
      bridge.camX = 0;
      bridge.camY = 0;
      bridge.cloudDensity = 0;
      bridge.onManualMove?.();
    };
  }, [clampCameraSafe, setAtmosphere, setCue, syncDomPositions, wanderStateRef]);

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
          const clamped = clampCameraSafe(cam.targetX + kdx, cam.targetY + kdy);
          cam.targetX = clamped.x;
          cam.targetY = clamped.y;
          cam.velX = 0;
          cam.velY = 0;
        }
      }

      if (!dragRef.current.active && (Math.abs(cam.velX) > 0.5 || Math.abs(cam.velY) > 0.5)) {
        const clamped = clampCameraSafe(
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
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [clampCameraSafe, syncDomPositions]);

  // Wheel panning on the space map (when overlay is closed).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onWheel = (event: WheelEvent) => {
      if (activeIdRef.current) return;
      event.preventDefault();
      const cam = camRef.current;
      const clamped = clampCameraSafe(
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
  }, [clampCameraSafe, syncDomPositions, wanderStateRef]);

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

  // Capture pointer ONLY once drag exceeds 6px so normal clicks reach project cards reliably.
  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || activeIdRef.current) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest(".stage-footer-bar, .project-story-overlay")) return;
    dragRef.current = {
      active: true,
      moved: false,
      captured: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      lastTs: performance.now(),
      suppressClickUntil: 0,
    };
    camRef.current.velX = 0;
    camRef.current.velY = 0;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;
    const dist = Math.hypot(
      event.clientX - drag.startX,
      event.clientY - drag.startY,
    );
    if (!drag.moved) {
      if (dist <= 6) return;
      drag.moved = true;
      drag.captured = true;
      setDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    const now = performance.now();
    const dt = Math.max(0.008, (now - drag.lastTs) / 1000);
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastTs = now;

    const cam = camRef.current;
    const clamped = clampCameraSafe(cam.targetX - dx, cam.targetY - dy);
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
    if (drag.moved) {
      drag.suppressClickUntil = performance.now() + 260;
    }
    drag.active = false;
    setDragging(false);
    if (drag.captured && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    drag.captured = false;
  };

  const constellationLines = useMemo(() => {
    const pairs: Array<[number, number]> = [
      [0, 1],
      [1, 2],
      [0, 3],
      [3, 4],
      [3, 5],
      [2, 5],
    ];
    return pairs.filter(
      ([aIdx, bIdx]) => aIdx < starCoords.length && bIdx < starCoords.length,
    );
  }, [starCoords]);

  const stageClassName = [
    "space-map-stage",
    dragging ? "space-map-dragging" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const overlayClassName = [
    "project-story-overlay",
    overlayPhase === "entering" ? "is-entering" : "",
    overlayPhase === "closing" ? "is-closing" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      ref={stageRef}
      className={stageClassName}
      aria-label="Interactive deep-space project map"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <h1 className="visually-hidden">All Projects</h1>

      {/* Organic non-cyclic constellation sightlines connecting projects */}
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
        </g>
      </svg>

      {/* Interactive floating project items: thumbnail on LEFT, title and category on RIGHT */}
      <div className="space-star-field">
        {PROJECT_SLOTS.map((project, idx) => {
          const coord = starCoords[idx];
          const isNearest = nearestIndex === idx;
          const isMorphHidden = morphHiddenId === project.id;
          const isSettled = settledId === project.id;
          return (
            <button
              key={project.id}
              ref={(el) => {
                nodeRefs.current[idx] = el;
              }}
              type="button"
              className={`space-star-node space-star-tone-${project.starTone}${isNearest ? " is-nearest" : ""}${isSettled ? " is-settled" : ""}`}
              style={
                {
                  "--star-ring": `${coord.ringRadius}px`,
                  "--star-delay": `${(-idx * 1.1).toFixed(2)}s`,
                } as CSSProperties
              }
              aria-label={`Read case study for ${project.displayCode}: ${project.title} (${project.category})`}
              onClick={(event) => {
                if (performance.now() < dragRef.current.suppressClickUntil) return;
                openBrief(project.id, event.currentTarget);
              }}
            >
              <span className="space-star-beacon" aria-hidden="true">
                <span className="space-star-halo" />
                <span className="space-star-core" />
              </span>

              <span className="space-star-card">
                <span
                  className={
                    isMorphHidden
                      ? "space-star-media is-morph-hidden"
                      : "space-star-media"
                  }
                  aria-hidden="true"
                >
                  {project.coverSrc ? (
                    <img
                      src={project.coverSrc}
                      alt=""
                      className="space-star-thumb"
                      draggable={false}
                    />
                  ) : (
                    <ShowcasePlateSvg kind={project.thumbKind} />
                  )}
                </span>

                <span className="space-star-info">
                  <span className="space-star-id">{project.displayCode}</span>
                  <span className="space-star-title">{project.title}</span>
                  <span className="space-star-role">{project.category}</span>
                  <span className="space-star-cta">Read case study &#8599;</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Minimal footer aligned horizontally with the bottom-right fan */}
      {!activeProject ? <MinimalStageFooter variant="stage" /> : null}

      {/* Non-top-layer row-oriented story overlay keeping the sticky header navigation visible */}
      {activeProject ? (
        <div
          key={activeProject.id}
          ref={overlayRef}
          className={overlayClassName}
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-dialog-title"
          data-scroll-contrast="0.00"
          onScroll={handleOverlayScroll}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeBrief();
            }
          }}
        >
          <div className="overlay-scroll-shell">
            <div className="story-close-dock">
              <button
                ref={closeBtnRef}
                type="button"
                className="story-close-btn"
                aria-label="Close case study"
                onClick={closeBrief}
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

            <article className="story-article">
              {/* Row 1: Editorial header + clean metadata strip */}
              <header className="story-header story-reveal-1">
                <p className="story-meta-line">
                  {activeProject.category} ·{" "}
                  <RichProjectText
                    text={activeProject.timeframe}
                    prRepoUrl={activeProject.prRepoUrl}
                  />
                </p>
                <h2 id="project-dialog-title" className="story-title">
                  {activeProject.title}
                </h2>
                <p className="story-lead">
                  <RichProjectText
                    text={activeProject.summary}
                    prRepoUrl={activeProject.prRepoUrl}
                  />
                </p>

                <dl className="story-facts-row">
                  <div>
                    <dt>Role</dt>
                    <dd>{activeProject.role}</dd>
                  </div>
                  <div>
                    <dt>Discipline</dt>
                    <dd>{activeProject.category}</dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>{activeProject.status}</dd>
                  </div>
                </dl>
              </header>

              {/* Row 2: Full-width calm hero visual */}
              <figure className="story-hero-figure">
                <div
                  ref={heroPlateRef}
                  className={
                    morphTargetHidden
                      ? "story-plate is-morph-target-hidden"
                      : "story-plate"
                  }
                >
                  {activeProject.coverSrc ? (
                    <img
                      src={activeProject.coverSrc}
                      alt={`${activeProject.title} overview`}
                      className="story-plate-img"
                    />
                  ) : (
                    <ShowcasePlateSvg kind={activeProject.thumbKind} />
                  )}
                </div>
                <figcaption className="story-caption">
                  <span>{activeProject.displayCode} Overview</span>
                  <span>{activeProject.status}</span>
                </figcaption>
              </figure>

              {/* Row 3: Problem context */}
              <section
                className="story-row story-reveal-3"
                aria-labelledby="story-problem-h"
              >
                <h3 id="story-problem-h" className="story-row-heading">
                  The Problem
                </h3>
                <p className="story-prose">
                  <RichProjectText
                    text={activeProject.problemContext}
                    prRepoUrl={activeProject.prRepoUrl}
                  />
                </p>
              </section>

              {/* Row 4: Business analysis & product design solution */}
              <section
                className="story-row story-reveal-3"
                aria-labelledby="story-solution-h"
              >
                <h3 id="story-solution-h" className="story-row-heading">
                  Business Analysis and Solution Design
                </h3>
                <p className="story-prose">
                  <RichProjectText
                    text={activeProject.analysisApproach}
                    prRepoUrl={activeProject.prRepoUrl}
                  />
                </p>
                <ul className="story-deliverables">
                  {activeProject.deliverables.map((line) => (
                    <li key={line}>
                      <RichProjectText
                        text={line}
                        prRepoUrl={activeProject.prRepoUrl}
                      />
                    </li>
                  ))}
                </ul>
              </section>

              {/* Row 5: Calm row-oriented visual walkthrough */}
              <section
                className="story-row story-reveal-3"
                aria-labelledby="story-walkthrough-h"
              >
                <h3 id="story-walkthrough-h" className="story-row-heading">
                  Solution Walkthrough
                </h3>
                <div className="story-figures-stack">
                  {activeProject.showcaseFrames.map((frame, fIdx) => (
                    <figure
                      key={`${activeProject.id}-${frame.fig}`}
                      className="story-figure-row"
                    >
                      <div className="story-figure-copy">
                        <h4 className="story-figure-title">
                          <RichProjectText
                            text={frame.title}
                            prRepoUrl={activeProject.prRepoUrl}
                          />
                        </h4>
                        <p className="story-figure-takeaway">
                          <RichProjectText
                            text={frame.quote}
                            prRepoUrl={activeProject.prRepoUrl}
                          />
                        </p>
                        <p className="story-figure-context">
                          <RichProjectText
                            text={frame.context}
                            prRepoUrl={activeProject.prRepoUrl}
                          />
                        </p>
                      </div>
                      <div
                        ref={(node) => {
                          walkthroughPlateRefs.current[fIdx] = node;
                        }}
                        className={
                          frame.maxWidthPx
                            ? "story-plate story-plate-compact"
                            : "story-plate"
                        }
                        style={
                          frame.maxWidthPx
                            ? ({
                                maxInlineSize: `min(100%, ${frame.maxWidthPx}px)`,
                              } as CSSProperties)
                            : undefined
                        }
                      >
                        {frame.src ? (
                          <img
                            src={frame.src}
                            alt={`${activeProject.title}: ${frame.title}`}
                            className="story-plate-img"
                            loading="lazy"
                          />
                        ) : (
                          <ShowcasePlateSvg kind={frame.diagramKind} />
                        )}
                      </div>
                      <figcaption className="story-caption">
                        <span>{frame.fig}</span>
                        <span>{frame.dimensions}</span>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </section>

              {/* Row 6: Measurable outcome */}
              <section
                className="story-row story-reveal-3"
                aria-labelledby="story-outcome-h"
              >
                <h3 id="story-outcome-h" className="story-row-heading">
                  Outcome
                </h3>
                <p className="story-prose story-outcome-prose">
                  <RichProjectText
                    text={activeProject.outcome}
                    prRepoUrl={activeProject.prRepoUrl}
                  />
                </p>
              </section>

              {/* Row 7: 3-item left-aligned recommendations without dashes */}
              <StoryRecommendations
                heading="Read Next"
                items={recommendedProjects}
              />
            </article>

            <MinimalStageFooter variant="overlay" />
          </div>
        </div>
      ) : null}
    </section>
  );
}
