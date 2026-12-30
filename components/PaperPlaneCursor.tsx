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

const PLANE_FOLLOW_OFFSET = 22;

function normalizeAngleDelta(delta: number): number {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function drawPointerDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ringProgress: number,
  pressProgress: number,
  isSpace: boolean,
) {
  ctx.save();
  ctx.translate(x, y);

  // Subtle interactive halo ring around the dot on hoverable targets.
  if (ringProgress > 0.02) {
    const ringRadius = 7.5 + ringProgress * 4.5 - pressProgress * 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 241, 201, ${(ringProgress * 0.72).toFixed(3)})`;
    ctx.lineWidth = 1.15;
    ctx.stroke();
  }

  // Crisp contrast halo so the dot reads over white clouds and dark space alike.
  const dotRadius = 3.35 - pressProgress * 0.75 + ringProgress * 0.45;
  ctx.beginPath();
  ctx.arc(0, 0, dotRadius + 1.15, 0, Math.PI * 2);
  ctx.fillStyle = isSpace
    ? "rgba(4, 10, 28, 0.72)"
    : "rgba(5, 20, 56, 0.54)";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, dotRadius, 0, Math.PI * 2);
  ctx.fillStyle = ringProgress > 0.35 ? "#fff4cc" : "#ffffff";
  ctx.fill();

  ctx.restore();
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
  const wingTilt = Math.max(-0.24, Math.min(0.24, bank));
  ctx.scale(scale, scale * (1 - Math.abs(wingTilt) * 0.18));

  ctx.shadowColor = isSpace
    ? "rgba(2, 6, 22, 0.72)"
    : "rgba(4, 18, 52, 0.46)";
  ctx.shadowBlur = 5;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;

  const topFill = interactive ? "#fffbe8" : "#ffffff";
  const rightFill = interactive ? "#f4e9be" : "#dce8ff";
  const foldFill = interactive ? "#c9b574" : "#8eaee8";
  const strokeColor = isSpace
    ? "rgba(8, 16, 44, 0.72)"
    : "rgba(6, 22, 62, 0.54)";

  // Upper / left wing (nose tip at 0, 0).
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-21.5, -8.8);
  ctx.lineTo(-15.5, -1.5);
  ctx.closePath();
  ctx.fillStyle = topFill;
  ctx.fill();
  ctx.lineWidth = 0.82;
  ctx.strokeStyle = strokeColor;
  ctx.stroke();

  // Lower / right wing.
  ctx.shadowColor = "transparent";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-12.8, 1.7);
  ctx.lineTo(-19.5, 7.8);
  ctx.closePath();
  ctx.fillStyle = rightFill;
  ctx.fill();
  ctx.stroke();

  // Center folded keel for crisp 3D origami depth.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-15.5, -1.5);
  ctx.lineTo(-17.8, 3.9);
  ctx.lineTo(-12.8, 1.7);
  ctx.closePath();
  ctx.fillStyle = foldFill;
  ctx.fill();

  // Spine highlight.
  ctx.beginPath();
  ctx.moveTo(-1, 0);
  ctx.lineTo(-15.2, -1.3);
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

    const finePointerMq = window.matchMedia("(any-pointer: fine)");
    if (!finePointerMq.matches) {
      document.documentElement.classList.remove("paper-plane-cursor-active");
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.dataset.cursorMode = "dot-follower";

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
    let cursorClassActive = false;
    let pointerX = -200;
    let pointerY = -200;
    let planeX = -200;
    let planeY = -200;
    let planeVx = 0;
    let planeVy = 0;
    let angle = -0.65;
    let bank = 0;
    let scale = 0.94;
    let ringProgress = 0;
    let pressProgress = 0;
    let interactive = false;
    let pressed = false;
    let lastMoveTs = 0;
    let trailDistAccum = 0;
    let burstCooldown = 0;
    let debrisCooldown = 0;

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

    const emitSmoothTrailSample = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      speed: number,
      heading: number,
      spaceNow: boolean,
      dt: number,
    ) => {
      const cos = Math.cos(heading);
      const sin = Math.sin(heading);
      const perpX = -sin;
      const perpY = cos;

      if (spaceNow) {
        debrisCooldown -= dt;
        if (speed > 26 && debrisCooldown <= 0) {
          debrisCooldown = speed > 280 ? 0.022 : 0.042;
          const count = speed > 360 ? 2 : 1;
          for (let i = 0; i < count; i++) {
            if (debris.length > 84) debris.shift();
            const behind = 14 + Math.random() * 10;
            const spread = (Math.random() - 0.5) * 11;
            const driftBack = 16 + Math.min(speed * 0.14, 52) + Math.random() * 20;
            const driftSide = (Math.random() - 0.5) * 28;
            const roll = Math.random();
            const kind: 0 | 1 | 2 = roll < 0.42 ? 0 : roll < 0.76 ? 1 : 2;
            debris.push({
              x: x - cos * behind + perpX * spread,
              y: y - sin * behind + perpY * spread,
              vx: -cos * driftBack + perpX * driftSide,
              vy: -sin * driftBack + perpY * driftSide,
              size: kind === 2 ? 1.05 + Math.random() * 1.1 : 1.55 + Math.random() * 1.9,
              rot: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 4.4,
              age: 0,
              maxAge: 0.62 + Math.random() * 0.48,
              kind,
              color: DEBRIS_COLORS[Math.floor(Math.random() * DEBRIS_COLORS.length)],
            });
          }
        }
        return;
      }

      // Wingtip slipstream ribbon nodes sampled smoothly from the gliding plane.
      const lx = x - cos * 18.5 + perpX * -7.4;
      const ly = y - sin * 18.5 + perpY * -7.4;
      const rx = x - cos * 17.5 + perpX * 6.5;
      const ry = y - sin * 17.5 + perpY * 6.5;

      ribbonLeft.push({ x: lx, y: ly, age: 0, maxAge: 0.52 });
      ribbonRight.push({ x: rx, y: ry, age: 0, maxAge: 0.52 });
      if (ribbonLeft.length > 34) ribbonLeft.shift();
      if (ribbonRight.length > 34) ribbonRight.shift();

      // Gentle curved slipstream wisps peeling smoothly off the plane in air.
      burstCooldown -= dt;
      if (speed > 75 && burstCooldown <= 0) {
        burstCooldown = speed > 360 ? 0.038 : 0.072;
        if (windBursts.length > 28) windBursts.shift();
        const side = Math.random() < 0.5 ? -1 : 1;
        const along = 8 + Math.random() * 12;
        const lateral = side * (4.5 + Math.random() * 7.5);
        const gustSpeed = 28 + Math.min(speed * 0.22, 95) + Math.random() * 22;
        const flare = side * (10 + Math.random() * 18);
        windBursts.push({
          x: x - cos * along + perpX * lateral,
          y: y - sin * along + perpY * lateral,
          vx: -cos * gustSpeed + perpX * flare - vx * 0.04,
          vy: -sin * gustSpeed + perpY * flare - vy * 0.04,
          length: 16 + Math.min(speed * 0.06, 26) + Math.random() * 10,
          curve: side * (3 + Math.random() * 5),
          width: 0.75 + Math.random() * 0.6,
          age: 0,
          maxAge: 0.34 + Math.random() * 0.22,
          alpha: 0.42 + Math.min(speed / 700, 0.32),
        });
      }
    };

    const activateCursorClass = () => {
      if (cursorClassActive) return;
      cursorClassActive = true;
      document.documentElement.classList.add("paper-plane-cursor-active");
    };

    const deactivateCursorClass = () => {
      if (!cursorClassActive) return;
      cursorClassActive = false;
      document.documentElement.classList.remove("paper-plane-cursor-active");
    };

    const handleCoords = (nextX: number, nextY: number, target: Element | null) => {
      if (!visible) {
        visible = true;
        pointerX = nextX;
        pointerY = nextY;
        planeX = nextX - Math.cos(angle) * PLANE_FOLLOW_OFFSET;
        planeY = nextY - Math.sin(angle) * PLANE_FOLLOW_OFFSET;
        planeVx = 0;
        planeVy = 0;
      } else {
        pointerX = nextX;
        pointerY = nextY;
      }

      activateCursorClass();
      interactive = Boolean(target?.closest(INTERACTIVE_SELECTOR));
      lastMoveTs = performance.now();
      scheduleFrame();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        visible = false;
        deactivateCursorClass();
        return;
      }
      handleCoords(event.clientX, event.clientY, event.target as Element | null);
    };

    const onMouseMoveFallback = (event: MouseEvent) => {
      if (visible) return;
      handleCoords(event.clientX, event.clientY, event.target as Element | null);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        visible = false;
        deactivateCursorClass();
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

    // Quadratic midpoint Bezier ribbon for silky-smooth curved trails without sharp corners.
    const drawSmoothRibbon = (
      nodes: RibbonNode[],
      maxWidth: number,
      alphaScale: number,
    ) => {
      if (nodes.length < 3) return;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let i = 1; i < nodes.length - 1; i++) {
        const prev = nodes[i - 1];
        const curr = nodes[i];
        const next = nodes[i + 1];

        const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y);
        const d2 = Math.hypot(next.x - curr.x, next.y - curr.y);
        if (d1 > 120 || d2 > 120) continue;

        const mx1 = (prev.x + curr.x) * 0.5;
        const my1 = (prev.y + curr.y) * 0.5;
        const mx2 = (curr.x + next.x) * 0.5;
        const my2 = (curr.y + next.y) * 0.5;

        const t = i / (nodes.length - 1);
        const life = Math.max(0, 1 - curr.age / curr.maxAge);
        const smoothT = t * t * (3 - 2 * t);
        const alpha = life * life * smoothT * alphaScale;
        if (alpha <= 0.008) continue;

        ctx.beginPath();
        ctx.moveTo(mx1, my1);
        ctx.quadraticCurveTo(curr.x, curr.y, mx2, my2);
        ctx.strokeStyle = `rgba(244, 250, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.45, smoothT * maxWidth * (0.35 + 0.65 * life));
        ctx.stroke();
      }
    };

    let followOffset = 0;

    const renderFrame = (now: number) => {
      rafId = 0;
      try {
        const dt = Math.min(0.04, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;

        ctx.clearRect(0, 0, width, height);

        const spaceNow = isInOuterSpace();
        canvas.dataset.cursorRealm = spaceNow ? "space" : "wind";

        let distToTarget = 0;
        let planeSpeed = 0;
        let angleDiff = 0;
        const isMovingNow = now - lastMoveTs < 150;
        const desiredOffset = isMovingNow ? PLANE_FOLLOW_OFFSET : 0;
        followOffset +=
          (desiredOffset - followOffset) *
          (1 - Math.exp(-(isMovingNow ? 12 : 6.5) * dt));

        if (visible) {
          const rawDx = pointerX - planeX;
          const rawDy = pointerY - planeY;
          const rawDist = Math.hypot(rawDx, rawDy);
          const dirX = rawDist > 0.5 ? rawDx / rawDist : Math.cos(angle);
          const dirY = rawDist > 0.5 ? rawDy / rawDist : Math.sin(angle);

          // When moving, plane trails behind the dot; when idle, plane glides forward to sit right on top of the dot.
          const targetX = pointerX - dirX * followOffset;
          const targetY = pointerY - dirY * followOffset;

          const stiffness = 68;
          const damping = 16.5;
          const ax = (targetX - planeX) * stiffness - planeVx * damping;
          const ay = (targetY - planeY) * stiffness - planeVy * damping;
          planeVx += ax * dt;
          planeVy += ay * dt;

          const prevPlaneX = planeX;
          const prevPlaneY = planeY;
          planeX += planeVx * dt;
          planeY += planeVy * dt;

          const stepDist = Math.hypot(planeX - prevPlaneX, planeY - prevPlaneY);
          planeSpeed = Math.hypot(planeVx, planeVy);
          distToTarget = Math.hypot(targetX - planeX, targetY - planeY);

          let desiredAngle = angle;
          if (planeSpeed > 18) {
            desiredAngle = Math.atan2(planeVy, planeVx);
          } else if (rawDist > 6) {
            desiredAngle = Math.atan2(rawDy, rawDx);
          }

          angleDiff = normalizeAngleDelta(desiredAngle - angle);
          const turnLerp = 1 - Math.exp(-11.5 * dt);
          angle += angleDiff * turnLerp;
          bank += (angleDiff * 0.65 - bank) * (1 - Math.exp(-7.5 * dt));

          trailDistAccum += stepDist;
          if (trailDistAccum >= 2.2) {
            trailDistAccum = 0;
            emitSmoothTrailSample(
              planeX,
              planeY,
              planeVx,
              planeVy,
              planeSpeed,
              angle,
              spaceNow,
              dt,
            );
          } else if (spaceNow && planeSpeed > 26) {
            emitSmoothTrailSample(
              planeX,
              planeY,
              planeVx,
              planeVy,
              planeSpeed,
              angle,
              true,
              dt,
            );
          }
        }

        const targetScale = pressed ? 0.88 : interactive ? 1.04 : 0.94;
        scale += (targetScale - scale) * (1 - Math.exp(-12 * dt));
        ringProgress += ((interactive ? 1 : 0) - ringProgress) * (1 - Math.exp(-14 * dt));
        pressProgress += ((pressed ? 1 : 0) - pressProgress) * (1 - Math.exp(-18 * dt));

        for (let i = ribbonLeft.length - 1; i >= 0; i--) {
          ribbonLeft[i].age += dt;
          if (ribbonLeft[i].age >= ribbonLeft[i].maxAge) ribbonLeft.splice(i, 1);
        }
        for (let i = ribbonRight.length - 1; i >= 0; i--) {
          ribbonRight[i].age += dt;
          if (ribbonRight[i].age >= ribbonRight[i].maxAge) ribbonRight.splice(i, 1);
        }

        if (ribbonLeft.length > 2 || ribbonRight.length > 2) {
          ctx.save();
          ctx.shadowColor = "rgba(8, 30, 82, 0.28)";
          ctx.shadowBlur = 4;
          drawSmoothRibbon(ribbonLeft, 1.85, 0.56);
          drawSmoothRibbon(ribbonRight, 1.45, 0.44);
          ctx.restore();
        }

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
            const drag = Math.exp(-2.4 * dt);
            b.vx *= drag;
            b.vy *= drag;
            b.x += b.vx * dt;
            b.y += b.vy * dt;

            const p = b.age / b.maxAge;
            const fade = Math.sin(Math.min(1, p * 3.5) * (Math.PI / 2)) * (1 - p);
            const vMag = Math.hypot(b.vx, b.vy) || 1;
            const dirX = b.vx / vMag;
            const dirY = b.vy / vMag;
            const len = b.length * (0.7 + 0.5 * p);
            const endX = b.x + dirX * len;
            const endY = b.y + dirY * len;
            const midX = (b.x + endX) * 0.5 - dirY * b.curve;
            const midY = (b.y + endY) * 0.5 + dirX * b.curve;

            const grad = ctx.createLinearGradient(b.x, b.y, endX, endY);
            grad.addColorStop(0, `rgba(255, 255, 255, ${(b.alpha * fade).toFixed(3)})`);
            grad.addColorStop(0.55, `rgba(214, 240, 255, ${(b.alpha * fade * 0.68).toFixed(3)})`);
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

        if (debris.length > 0) {
          ctx.save();
          for (let i = debris.length - 1; i >= 0; i--) {
            const d = debris[i];
            d.age += dt;
            if (d.age >= d.maxAge) {
              debris.splice(i, 1);
              continue;
            }
            const drag = Math.exp(-0.82 * dt);
            d.vx *= drag;
            d.vy *= drag;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.rot += d.vRot * dt;

            const p = d.age / d.maxAge;
            const alpha = Math.pow(1 - p, 1.35) * 0.9;
            const s = d.size * (1 - p * 0.32);

            ctx.save();
            ctx.translate(d.x, d.y);
            ctx.rotate(d.rot);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = d.color;

            if (d.kind === 0) {
              ctx.beginPath();
              ctx.moveTo(-s, -s * 0.45);
              ctx.lineTo(s * 0.35, -s * 0.9);
              ctx.lineTo(s, s * 0.3);
              ctx.lineTo(-s * 0.25, s * 0.85);
              ctx.closePath();
              ctx.fill();
            } else if (d.kind === 1) {
              ctx.beginPath();
              ctx.moveTo(0, -s);
              ctx.lineTo(s * 0.65, 0);
              ctx.lineTo(0, s);
              ctx.lineTo(-s * 0.65, 0);
              ctx.closePath();
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.arc(0, 0, s, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
          ctx.restore();
        }

        if (visible) {
          drawPointerDot(
            ctx,
            pointerX,
            pointerY,
            ringProgress,
            pressProgress,
            spaceNow,
          );
          drawPaperPlane(
            ctx,
            planeX,
            planeY,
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
          followOffset < 0.25 &&
          distToTarget < 0.35 &&
          planeSpeed < 1.2 &&
          Math.abs(angleDiff) < 0.008 &&
          Math.abs(targetScale - scale) < 0.006 &&
          Math.abs(bank) < 0.006 &&
          Math.abs((interactive ? 1 : 0) - ringProgress) < 0.01 &&
          Math.abs((pressed ? 1 : 0) - pressProgress) < 0.01 &&
          now - lastMoveTs > 320;

        if (!settled) {
          rafId = window.requestAnimationFrame(renderFrame);
        }
      } catch {
        deactivateCursorClass();
      }
    };

    const onMediaChange = () => {
      if (!finePointerMq.matches) {
        deactivateCursorClass();
        visible = false;
        ctx.clearRect(0, 0, width, height);
      }
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("mousemove", onMouseMoveFallback, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("blur", onPointerLeave, { passive: true });
    window.addEventListener("scroll", onScrollOrRealm, { passive: true });
    finePointerMq.addEventListener("change", onMediaChange);

    return () => {
      deactivateCursorClass();
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("mousemove", onMouseMoveFallback);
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
      data-cursor-mode="dot-follower"
      aria-hidden="true"
    />
  );
}
