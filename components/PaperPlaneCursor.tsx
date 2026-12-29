"use client";

import { useEffect, useRef } from "react";
import { useSky } from "./SkyContext";

interface RibbonNode {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

interface WindBurst {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  curve: number;
  width: number;
  age: number;
  maxAge: number;
  alpha: number;
}

interface SpaceDebris {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  age: number;
  maxAge: number;
  kind: 0 | 1 | 2;
  color: string;
}

const DEBRIS_COLORS = [
  "#f4f8ff",
  "#c6dbff",
  "#fff1c9",
  "#9ee5ff",
  "#d5c2ff",
] as const;

const INTERACTIVE_SELECTOR =
  'a[href], button:not(:disabled), [role="button"], summary, label[for], input:not(:disabled), select:not(:disabled), textarea:not(:disabled)';

function normalizeAngleDelta(delta: number): number {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function drawPaperPlane(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  scale: number,
  bank: number,
  interactive: boolean,
  isSpace: boolean,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const wingTilt = Math.max(-0.22, Math.min(0.22, bank));
  ctx.scale(scale, scale * (1 - Math.abs(wingTilt) * 0.2));

  // Crisp subtle shadow so white paper wings read sharply over bright clouds and dark space alike.
  ctx.shadowColor = isSpace
    ? "rgba(2, 6, 22, 0.72)"
    : "rgba(4, 18, 52, 0.48)";
  ctx.shadowBlur = 5;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;

  const topFill = interactive ? "#fffbe8" : "#ffffff";
  const rightFill = interactive ? "#f4e9be" : "#dce8ff";
  const foldFill = interactive ? "#c9b574" : "#8eaee8";
  const strokeColor = isSpace
    ? "rgba(8, 16, 44, 0.72)"
    : "rgba(6, 22, 62, 0.56)";

  // Upper / left wing (nose tip sits precisely at 0, 0 for pinpoint clicking).
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-22.5, -9.2);
  ctx.lineTo(-16.2, -1.6);
  ctx.closePath();
  ctx.fillStyle = topFill;
  ctx.fill();
  ctx.lineWidth = 0.85;
  ctx.strokeStyle = strokeColor;
  ctx.stroke();

  // Lower / right wing.
  ctx.shadowColor = "transparent";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-13.4, 1.8);
  ctx.lineTo(-20.4, 8.2);
  ctx.closePath();
  ctx.fillStyle = rightFill;
  ctx.fill();
  ctx.stroke();

  // Center folded keel for crisp 3D origami depth.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-16.2, -1.6);
  ctx.lineTo(-18.6, 4.1);
  ctx.lineTo(-13.4, 1.8);
  ctx.closePath();
  ctx.fillStyle = foldFill;
  ctx.fill();

  // Thin spine highlight from nose along the fold.
  ctx.beginPath();
  ctx.moveTo(-1, 0);
  ctx.lineTo(-16, -1.4);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.86)";
  ctx.lineWidth = 0.65;
  ctx.stroke();

  ctx.restore();
}

export function PaperPlaneCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { reducedMotion, routeRealm, currentCamPosRef } = useSky();
  const routeRealmRef = useRef(routeRealm);
  routeRealmRef.current = routeRealm;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (reducedMotion) {
      document.documentElement.classList.remove("paper-plane-cursor-active");
      return;
    }

    const finePointerMq = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!finePointerMq.matches) {
      document.documentElement.classList.remove("paper-plane-cursor-active");
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    document.documentElement.classList.add("paper-plane-cursor-active");

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let visible = false;
    let pointerX = -200;
    let pointerY = -200;
    let prevX = -200;
    let prevY = -200;
    let angle = -2.28;
    let targetAngle = -2.28;
    let bank = 0;
    let scale = 1;
    let interactive = false;
    let pressed = false;
    let lastMoveTs = 0;

    const ribbonLeft: RibbonNode[] = [];
    const ribbonRight: RibbonNode[] = [];
    const windBursts: WindBurst[] = [];
    const debris: SpaceDebris[] = [];

    let rafId = 0;
    let lastTs = performance.now();

    const isInOuterSpace = () =>
      routeRealmRef.current === "space" || currentCamPosRef.current < 0.18;

    const scheduleFrame = () => {
      if (rafId !== 0) return;
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const spawnWindEffects = (
      x: number,
      y: number,
      dx: number,
      dy: number,
      speed: number,
      heading: number,
    ) => {
      const cos = Math.cos(heading);
      const sin = Math.sin(heading);
      const perpX = -sin;
      const perpY = cos;

      // Wingtip origin points behind the paper plane.
      const lx = x - cos * 19.5 + perpX * -7.8;
      const ly = y - sin * 19.5 + perpY * -7.8;
      const rx = x - cos * 18.2 + perpX * 6.8;
      const ry = y - sin * 18.2 + perpY * 6.8;

      ribbonLeft.push({ x: lx, y: ly, age: 0, maxAge: 0.34 });
      ribbonRight.push({ x: rx, y: ry, age: 0, maxAge: 0.34 });
      if (ribbonLeft.length > 20) ribbonLeft.shift();
      if (ribbonRight.length > 20) ribbonRight.shift();

      // Aerodynamic wind-burst slipstream streaks peeling off the plane as it slices the air.
      if (speed >= 2.2) {
        const count = speed > 18 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          if (windBursts.length > 36) windBursts.shift();
          const side = Math.random() < 0.5 ? -1 : 1;
          const along = 6 + Math.random() * 14;
          const lateral = side * (3.5 + Math.random() * 8.5);
          const bx = x - cos * along + perpX * lateral;
          const by = y - sin * along + perpY * lateral;
          const gustSpeed = 38 + Math.min(speed * 2.6, 120) + Math.random() * 34;
          const flare = side * (14 + Math.random() * 24);
          windBursts.push({
            x: bx,
            y: by,
            vx: -cos * gustSpeed + perpX * flare - dx * 0.4,
            vy: -sin * gustSpeed + perpY * flare - dy * 0.4,
            length: 14 + Math.min(speed * 1.15, 28) + Math.random() * 10,
            curve: side * (2.5 + Math.random() * 4.5),
            width: 0.75 + Math.random() * 0.75,
            age: 0,
            maxAge: 0.26 + Math.random() * 0.18,
            alpha: 0.48 + Math.min(speed / 45, 0.34),
          });
        }
      }
    };

    const spawnSpaceDebris = (
      x: number,
      y: number,
      speed: number,
      heading: number,
    ) => {
      if (speed < 1.2) return;
      const cos = Math.cos(heading);
      const sin = Math.sin(heading);
      const perpX = -sin;
      const perpY = cos;
      const count = speed > 18 ? 3 : speed > 7 ? 2 : 1;

      for (let i = 0; i < count; i++) {
        if (debris.length > 88) debris.shift();
        const behind = 12 + Math.random() * 11;
        const spread = (Math.random() - 0.5) * 14;
        const driftBack = 14 + Math.random() * 32 + Math.min(speed * 1.1, 36);
        const driftSide = (Math.random() - 0.5) * 38;
        const kindRoll = Math.random();
        const kind: 0 | 1 | 2 = kindRoll < 0.45 ? 0 : kindRoll < 0.78 ? 1 : 2;
        debris.push({
          x: x - cos * behind + perpX * spread,
          y: y - sin * behind + perpY * spread,
          vx: -cos * driftBack + perpX * driftSide,
          vy: -sin * driftBack + perpY * driftSide,
          size: kind === 2 ? 1.1 + Math.random() * 1.2 : 1.7 + Math.random() * 2.1,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 5.2,
          age: 0,
          maxAge: 0.56 + Math.random() * 0.48,
          kind,
          color: DEBRIS_COLORS[Math.floor(Math.random() * DEBRIS_COLORS.length)],
        });
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") {
        return;
      }
      const nextX = event.clientX;
      const nextY = event.clientY;

      if (!visible) {
        visible = true;
        pointerX = nextX;
        pointerY = nextY;
        prevX = nextX;
        prevY = nextY;
      } else {
        const dx = nextX - prevX;
        const dy = nextY - prevY;
        const speed = Math.hypot(dx, dy);

        if (speed >= 1.5) {
          targetAngle = Math.atan2(dy, dx);
        }

        const spaceNow = isInOuterSpace();
        canvas.dataset.cursorRealm = spaceNow ? "space" : "wind";
        if (spaceNow) {
          spawnSpaceDebris(nextX, nextY, speed, targetAngle);
        } else {
          spawnWindEffects(nextX, nextY, dx, dy, speed, targetAngle);
        }

        prevX = nextX;
        prevY = nextY;
        pointerX = nextX;
        pointerY = nextY;
      }

      const target = event.target as Element | null;
      interactive = Boolean(target?.closest(INTERACTIVE_SELECTOR));
      lastMoveTs = performance.now();
      scheduleFrame();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") {
        return;
      }
      pressed = true;
      scheduleFrame();
    };

    const onPointerUp = () => {
      pressed = false;
      scheduleFrame();
    };

    const onPointerLeave = () => {
      visible = false;
      pressed = false;
      scheduleFrame();
    };

    const onScrollOrRealm = () => {
      if (visible) {
        canvas.dataset.cursorRealm = isInOuterSpace() ? "space" : "wind";
        scheduleFrame();
      }
    };

    const drawRibbon = (nodes: RibbonNode[], widthScale: number, alphaScale: number) => {
      if (nodes.length < 2) return;
      for (let i = 1; i < nodes.length; i++) {
        const a = nodes[i - 1];
        const b = nodes[i];
        const segDist = Math.hypot(b.x - a.x, b.y - a.y);
        if (segDist > 160) continue;
        const t = i / (nodes.length - 1);
        const fade = Math.max(0, 1 - b.age / b.maxAge);
        const alpha = fade * t * alphaScale;
        if (alpha <= 0.01) continue;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = `rgba(244, 250, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.5, t * widthScale * fade);
        ctx.lineCap = "round";
        ctx.stroke();
      }
    };

    const renderFrame = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      ctx.clearRect(0, 0, width, height);

      const spaceNow = isInOuterSpace();
      canvas.dataset.cursorRealm = spaceNow ? "space" : "wind";

      // Smooth angular tracking & wing bank response.
      const angleDiff = normalizeAngleDelta(targetAngle - angle);
      const turnLerp = 1 - Math.exp(-18 * dt);
      angle += angleDiff * turnLerp;
      bank += (angleDiff * 0.55 - bank) * (1 - Math.exp(-10 * dt));

      const targetScale = pressed ? 0.9 : interactive ? 1.12 : 1;
      scale += (targetScale - scale) * (1 - Math.exp(-14 * dt));

      // Update & draw wind slipstream ribbons.
      for (let i = ribbonLeft.length - 1; i >= 0; i--) {
        ribbonLeft[i].age += dt;
        if (ribbonLeft[i].age >= ribbonLeft[i].maxAge) ribbonLeft.splice(i, 1);
      }
      for (let i = ribbonRight.length - 1; i >= 0; i--) {
        ribbonRight[i].age += dt;
        if (ribbonRight[i].age >= ribbonRight[i].maxAge) ribbonRight.splice(i, 1);
      }

      if (ribbonLeft.length > 1 || ribbonRight.length > 1) {
        ctx.save();
        ctx.shadowColor = "rgba(8, 30, 82, 0.34)";
        ctx.shadowBlur = 3;
        drawRibbon(ribbonLeft, 1.55, 0.52);
        drawRibbon(ribbonRight, 1.25, 0.42);
        ctx.restore();
      }

      // Update & draw curved aerodynamic wind-burst lines.
      if (windBursts.length > 0) {
        ctx.save();
        ctx.lineCap = "round";
        for (let i = windBursts.length - 1; i >= 0; i--) {
          const b = windBursts[i];
          b.age += dt;
          if (b.age >= b.maxAge) {
            windBursts.splice(i, 1);
            continue;
          }
          const drag = Math.exp(-2.8 * dt);
          b.vx *= drag;
          b.vy *= drag;
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          const p = b.age / b.maxAge;
          const fade = Math.sin(Math.min(1, p * 4) * (Math.PI / 2)) * (1 - p);
          const vMag = Math.hypot(b.vx, b.vy) || 1;
          const dirX = b.vx / vMag;
          const dirY = b.vy / vMag;
          const len = b.length * (0.65 + 0.55 * p);
          const endX = b.x + dirX * len;
          const endY = b.y + dirY * len;
          const midX = (b.x + endX) * 0.5 - dirY * b.curve;
          const midY = (b.y + endY) * 0.5 + dirX * b.curve;

          const grad = ctx.createLinearGradient(b.x, b.y, endX, endY);
          grad.addColorStop(0, `rgba(255, 255, 255, ${(b.alpha * fade).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(214, 240, 255, ${(b.alpha * fade * 0.72).toFixed(3)})`);
          grad.addColorStop(1, "rgba(214, 240, 255, 0)");

          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.quadraticCurveTo(midX, midY, endX, endY);
          ctx.strokeStyle = grad;
          ctx.lineWidth = b.width * (1 - p * 0.45);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Update & draw outer-space micro-debris particles.
      if (debris.length > 0) {
        ctx.save();
        for (let i = debris.length - 1; i >= 0; i--) {
          const d = debris[i];
          d.age += dt;
          if (d.age >= d.maxAge) {
            debris.splice(i, 1);
            continue;
          }
          // Low-gravity zero-atmosphere inertia drift.
          const drag = Math.exp(-0.85 * dt);
          d.vx *= drag;
          d.vy *= drag;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.rot += d.vRot * dt;

          const p = d.age / d.maxAge;
          const alpha = Math.pow(1 - p, 1.35) * 0.92;
          const s = d.size * (1 - p * 0.35);

          ctx.save();
          ctx.translate(d.x, d.y);
          ctx.rotate(d.rot);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = d.color;

          if (d.kind === 0) {
            // Tiny faceted space rock/debris shard.
            ctx.beginPath();
            ctx.moveTo(-s, -s * 0.45);
            ctx.lineTo(s * 0.35, -s * 0.9);
            ctx.lineTo(s, s * 0.3);
            ctx.lineTo(-s * 0.25, s * 0.85);
            ctx.closePath();
            ctx.fill();
          } else if (d.kind === 1) {
            // Crisp diamond cosmic glint.
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.lineTo(s * 0.65, 0);
            ctx.lineTo(0, s);
            ctx.lineTo(-s * 0.65, 0);
            ctx.closePath();
            ctx.fill();
          } else {
            // Fine stardust speck.
            ctx.beginPath();
            ctx.arc(0, 0, s, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();
      }

      if (visible) {
        drawPaperPlane(
          ctx,
          pointerX,
          pointerY,
          angle,
          scale,
          bank,
          interactive,
          spaceNow,
        );
      }

      const settled =
        ribbonLeft.length === 0 &&
        ribbonRight.length === 0 &&
        windBursts.length === 0 &&
        debris.length === 0 &&
        Math.abs(angleDiff) < 0.008 &&
        Math.abs(targetScale - scale) < 0.006 &&
        Math.abs(bank) < 0.006 &&
        now - lastMoveTs > 220;

      if (!settled) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const onMediaChange = () => {
      if (!finePointerMq.matches) {
        document.documentElement.classList.remove("paper-plane-cursor-active");
        visible = false;
        ctx.clearRect(0, 0, width, height);
      } else {
        document.documentElement.classList.add("paper-plane-cursor-active");
      }
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("blur", onPointerLeave, { passive: true });
    window.addEventListener("scroll", onScrollOrRealm, { passive: true });
    finePointerMq.addEventListener("change", onMediaChange);

    return () => {
      document.documentElement.classList.remove("paper-plane-cursor-active");
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      window.removeEventListener("scroll", onScrollOrRealm);
      finePointerMq.removeEventListener("change", onMediaChange);
    };
  }, [currentCamPosRef, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      className="paper-plane-cursor-canvas"
      aria-hidden="true"
    />
  );
}
