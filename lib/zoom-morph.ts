"use client";

export interface ZoomMorphOptions {
  fromRect: DOMRect;
  toRect: DOMRect;
  cloneNode: HTMLElement;
  fromTiltDeg?: number;
  toTiltDeg?: number;
  fromRadius?: string;
  toRadius?: string;
  durationMs?: number;
  easing?: string;
  fadeFromOpacity?: number;
  fadeToOpacity?: number;
  reducedMotion?: boolean;
  onDone: () => void;
}

export interface ZoomMorphHandle {
  cancel: () => void;
}

let activeGhostCleanup: (() => void) | null = null;

export function cancelActiveZoomMorph() {
  if (activeGhostCleanup) {
    const fn = activeGhostCleanup;
    activeGhostCleanup = null;
    fn();
  }
}

export function pickMostVisibleElement(
  candidates: readonly (HTMLElement | null | undefined)[],
): HTMLElement | null {
  if (typeof window === "undefined") return null;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let bestEl: HTMLElement | null = null;
  let bestArea = 0;

  for (const el of candidates) {
    if (!el || !el.isConnected) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) continue;
    const ix = Math.max(0, Math.min(vw, rect.right) - Math.max(0, rect.left));
    const iy = Math.max(0, Math.min(vh, rect.bottom) - Math.max(0, rect.top));
    const area = ix * iy;
    if (area > bestArea) {
      bestArea = area;
      bestEl = el;
    }
  }
  return bestEl;
}

export function buildMediaGhostClone(container: HTMLElement | null): HTMLElement | null {
  if (!container || typeof document === "undefined") return null;
  const img = container.querySelector("img");
  if (img && img.getAttribute("src")) {
    const clonedImg = document.createElement("img");
    clonedImg.src = img.currentSrc || img.src;
    clonedImg.alt = "";
    clonedImg.draggable = false;
    clonedImg.className = "story-zoom-ghost-media";
    return clonedImg;
  }
  const svg = container.querySelector("svg");
  if (svg) {
    const clonedSvg = svg.cloneNode(true) as SVGElement;
    clonedSvg.setAttribute("aria-hidden", "true");
    const wrap = document.createElement("div");
    wrap.className = "story-zoom-ghost-svg-wrap";
    wrap.appendChild(clonedSvg);
    return wrap;
  }
  return null;
}

/**
 * Runs a GPU-composited FLIP zoom morph between a thumbnail and an overlay hero frame
 * without freezing the live WebGL sky canvas underneath.
 */
export function runThumbnailZoomMorph({
  fromRect,
  toRect,
  cloneNode,
  fromTiltDeg = 0,
  toTiltDeg = 0,
  fromRadius = "2px",
  toRadius = "2px",
  durationMs = 420,
  easing = "cubic-bezier(0.22, 1, 0.36, 1)",
  fadeFromOpacity = 1,
  fadeToOpacity = 1,
  reducedMotion = false,
  onDone,
}: ZoomMorphOptions): ZoomMorphHandle {
  cancelActiveZoomMorph();

  const valid =
    typeof document !== "undefined" &&
    !reducedMotion &&
    fromRect.width >= 4 &&
    fromRect.height >= 4 &&
    toRect.width >= 4 &&
    toRect.height >= 4 &&
    typeof Element !== "undefined" &&
    "animate" in Element.prototype;

  if (!valid) {
    onDone();
    return { cancel: () => {} };
  }

  const ghost = document.createElement("div");
  ghost.className = "story-zoom-ghost";
  ghost.setAttribute("aria-hidden", "true");
  ghost.style.left = `${toRect.left}px`;
  ghost.style.top = `${toRect.top}px`;
  ghost.style.width = `${toRect.width}px`;
  ghost.style.height = `${toRect.height}px`;
  ghost.style.borderRadius = toRadius;
  ghost.appendChild(cloneNode);
  document.body.appendChild(ghost);

  const fromCx = fromRect.left + fromRect.width * 0.5;
  const fromCy = fromRect.top + fromRect.height * 0.5;
  const toCx = toRect.left + toRect.width * 0.5;
  const toCy = toRect.top + toRect.height * 0.5;
  const dx = fromCx - toCx;
  const dy = fromCy - toCy;
  const sx = fromRect.width / toRect.width;
  const sy = fromRect.height / toRect.height;

  const fromTransform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) rotate(${fromTiltDeg.toFixed(2)}deg)`;
  const toTransform = `translate3d(0px, 0px, 0) scale(1, 1) rotate(${toTiltDeg.toFixed(2)}deg)`;

  let finished = false;
  let anim: Animation | null = null;

  const cleanup = (invokeDone: boolean) => {
    if (finished) return;
    finished = true;
    if (activeGhostCleanup === cancelOnly) {
      activeGhostCleanup = null;
    }
    try {
      anim?.cancel();
    } catch {
      // Ignore Web Animations cancellation edge cases.
    }
    ghost.remove();
    if (invokeDone) {
      onDone();
    }
  };

  const cancelOnly = () => cleanup(false);
  activeGhostCleanup = cancelOnly;

  try {
    anim = ghost.animate(
      [
        {
          transform: fromTransform,
          opacity: fadeFromOpacity,
          borderRadius: fromRadius,
          boxShadow: "0 18px 42px rgba(2, 8, 28, 0.42)",
        },
        {
          transform: toTransform,
          opacity: fadeToOpacity,
          borderRadius: toRadius,
          boxShadow: "0 28px 72px rgba(2, 8, 28, 0.52)",
        },
      ],
      {
        duration: durationMs,
        easing,
        fill: "forwards",
      },
    );
    anim.onfinish = () => cleanup(true);
    anim.oncancel = () => cleanup(false);
  } catch {
    cleanup(true);
  }

  return { cancel: cancelOnly };
}
