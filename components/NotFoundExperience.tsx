"use client";

import { useEffect, useRef, useState } from "react";
import { useSky } from "./SkyContext";
import { SmoothNavLink } from "./SmoothNavLink";

interface DissolveParticle {
  ox: number;
  oy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  seed: number;
  color: string;
}

const PARTICLE_COLORS = [
  "#fff1c9",
  "#ffffff",
  "#bfe8ff",
  "#8cf7df",
  "#ffe59e",
] as const;

export function NotFoundExperience() {
  const { paused, reducedMotion } = useSky();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const hoveredRef = useRef(false);
  const pointerRef = useRef({ x: 0, y: 0, active: false });

  hoveredRef.current = hovered;

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    if (paused || reducedMotion) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let particles: DissolveParticle[] = [];
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let dissolve = 0;
    let rafId = 0;
    let lastTs = performance.now();
    let disposed = false;

    const buildParticles = () => {
      const rect = stage.getBoundingClientRect();
      width = Math.max(240, Math.round(rect.width));
      height = Math.max(120, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const off = document.createElement("canvas");
      off.width = width;
      off.height = height;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;

      const rootStyle = getComputedStyle(document.documentElement);
      const serifVar = rootStyle.getPropertyValue("--font-editorial-serif").trim();
      const serifFont = [serifVar, '"Crimson Text"', "Georgia", "serif"]
        .filter(Boolean)
        .join(", ");

      const fontSize = Math.min(height * 0.88, width * 0.36);
      octx.clearRect(0, 0, width, height);
      octx.fillStyle = "#fff1c9";
      octx.font = `600 ${Math.round(fontSize)}px ${serifFont}`;
      octx.textAlign = "center";
      octx.textBaseline = "middle";
      octx.fillText("404", width * 0.5, height * 0.54);

      const img = octx.getImageData(0, 0, width, height).data;
      const step = width < 360 ? 3 : 4;
      const next: DissolveParticle[] = [];

      for (let py = 0; py < height; py += step) {
        for (let px = 0; px < width; px += step) {
          const alpha = img[(py * width + px) * 4 + 3];
          if (alpha > 96) {
            const seed = Math.random();
            next.push({
              ox: px,
              oy: py,
              x: px,
              y: py,
              vx: 0,
              vy: 0,
              size: 1.15 + seed * 1.45,
              seed: seed * Math.PI * 2,
              color:
                PARTICLE_COLORS[
                  Math.floor(Math.random() * PARTICLE_COLORS.length)
                ],
            });
          }
        }
      }
      particles = next;
    };

    const render = (now: number) => {
      rafId = 0;
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const target = hoveredRef.current ? 1 : 0;
      const rate = target > dissolve ? 4.8 : 4.2;
      dissolve += (target - dissolve) * (1 - Math.exp(-rate * dt));
      if (Math.abs(target - dissolve) < 0.004) dissolve = target;

      ctx.clearRect(0, 0, width, height);

      if (dissolve > 0.005) {
        const ptr = pointerRef.current;
        const timeSec = now * 0.001;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (target > 0.5) {
            // Drift outward into soft swirling stardust particles.
            const angle = p.seed + timeSec * 0.7;
            const driftX = Math.cos(angle) * (18 + (p.seed % 1) * 34) + 14;
            const driftY = Math.sin(angle * 1.3) * 20 - 16;

            let repulseX = 0;
            let repulseY = 0;
            if (ptr.active) {
              const dx = p.x - ptr.x;
              const dy = p.y - ptr.y;
              const dist = Math.hypot(dx, dy);
              if (dist > 1 && dist < 96) {
                const push = ((96 - dist) / 96) * 52;
                repulseX = (dx / dist) * push;
                repulseY = (dy / dist) * push;
              }
            }

            p.vx += (driftX + repulseX - p.vx) * Math.min(1, dt * 3.8);
            p.vy += (driftY + repulseY - p.vy) * Math.min(1, dt * 3.8);
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          } else {
            // Reassemble smoothly back into the serif 404 glyph.
            const toX = p.ox - p.x;
            const toY = p.oy - p.y;
            p.vx = p.vx * Math.exp(-8 * dt) + toX * 14 * dt;
            p.vy = p.vy * Math.exp(-8 * dt) + toY * 14 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          }

          const travel = Math.hypot(p.x - p.ox, p.y - p.oy);
          const fade = Math.max(0.12, 1 - travel / 165) * Math.min(1, dissolve * 1.6);
          ctx.globalAlpha = fade;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.75 + 0.35 * dissolve), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      const settled =
        dissolve < 0.005 &&
        particles.every(
          (p) => Math.abs(p.x - p.ox) < 0.6 && Math.abs(p.y - p.oy) < 0.6,
        );

      if (!settled) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const wake = () => {
      if (disposed || rafId !== 0) return;
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(render);
    };

    buildParticles();
    if ("fonts" in document) {
      document.fonts.ready.then(() => {
        if (!disposed) buildParticles();
      });
    }

    const ro = new ResizeObserver(() => buildParticles());
    ro.observe(stage);

    const onEnter = () => {
      hoveredRef.current = true;
      setHovered(true);
      wake();
    };
    const onMove = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointerRef.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        active: true,
      };
      if (!hoveredRef.current) {
        hoveredRef.current = true;
        setHovered(true);
      }
      wake();
    };
    const onLeave = () => {
      hoveredRef.current = false;
      pointerRef.current.active = false;
      setHovered(false);
      wake();
    };

    stage.addEventListener("pointerenter", onEnter);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);

    return () => {
      disposed = true;
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      stage.removeEventListener("pointerenter", onEnter);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, [paused, reducedMotion]);

  return (
    <div className="not-found-wrap">
      <section className="not-found-open" aria-labelledby="not-found-heading">
        <div
          ref={stageRef}
          className={
            hovered && !paused && !reducedMotion
              ? "not-found-code-stage is-dissolving"
              : "not-found-code-stage"
          }
        >
          <p className="not-found-code" aria-hidden="true">
            404
          </p>
          <canvas
            ref={canvasRef}
            className="not-found-particle-canvas"
            aria-hidden="true"
          />
        </div>

        <h1 id="not-found-heading" className="not-found-heading">
          This coordinate is empty sky.
        </h1>
        <p className="lead not-found-lead">
          The page you requested does not exist or moved while this portfolio is
          being structured.
        </p>
        <div className="action-row">
          <SmoothNavLink className="breeze-link dash-breeze-link" href="/">
            <span className="breeze-link-text">Return to Dashboard</span>
            <span className="breeze-link-arrow" aria-hidden="true">
              &#8599;
            </span>
            <span className="breeze-sun-filament" aria-hidden="true" />
          </SmoothNavLink>
          <SmoothNavLink className="breeze-link dash-breeze-link" href="/projects">
            <span className="breeze-link-text">All Projects</span>
            <span className="breeze-link-arrow" aria-hidden="true">
              &#8599;
            </span>
            <span className="breeze-sun-filament" aria-hidden="true" />
          </SmoothNavLink>
          <SmoothNavLink className="breeze-link dash-breeze-link" href="/contact">
            <span className="breeze-link-text">Let&apos;s Work Together</span>
            <span className="breeze-link-arrow" aria-hidden="true">
              &#8599;
            </span>
            <span className="breeze-sun-filament" aria-hidden="true" />
          </SmoothNavLink>
        </div>
      </section>
    </div>
  );
}
