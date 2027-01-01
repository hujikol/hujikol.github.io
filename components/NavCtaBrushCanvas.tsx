"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useSky } from "./SkyContext";

const BRUSH_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BRUSH_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform float uProgress;
  uniform float uTime;
  uniform vec2 uResolution;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * vnoise(p);
      p = p * 2.03 + vec2(11.7, 7.3);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    if (uProgress <= 0.002) {
      discard;
    }

    // Diagonal brushstroke frame tilted softly from bottom-left to top-right.
    vec2 centered = vUv - vec2(0.5);
    float tilt = -0.145;
    float ct = cos(tilt);
    float st = sin(tilt);
    vec2 p = vec2(centered.x * ct - centered.y * st, centered.x * st + centered.y * ct) + vec2(0.5);

    // Organic hand-pressure warp along the brush spine.
    float spineWarp = (fbm(vec2(p.x * 3.1 + 1.4, 2.3)) - 0.5) * 0.11;
    float py = p.y + spineWarp;

    // Fine multi-scale hog-bristle streaks stretched strongly along the sweep axis.
    float coarseBristle = fbm(vec2(p.x * 2.8 + 0.7, py * 26.0));
    float fineBristle = vnoise(vec2(p.x * 6.5 + 3.1, py * 68.0));
    float microHair = vnoise(vec2(p.x * 12.0 + 8.4, py * 120.0));
    float bristle = coarseBristle * 0.55 + fineBristle * 0.30 + microHair * 0.15;

    // Natural variable stroke width: solid loaded belly covering the 2-line text, tapered dry-brush ends.
    float halfThickness = 0.375
      + 0.055 * sin(p.x * 3.14159)
      + (fbm(vec2(p.x * 4.5, 9.2)) - 0.5) * 0.095;
    // Slight tapering toward entry & trailing bristles.
    float endTaper = smoothstep(0.0, 0.18, p.x) * (1.0 - smoothstep(0.76, 1.02, p.x) * 0.38);
    halfThickness *= mix(0.62, 1.04, endTaper);

    float distFromCenter = abs(py - 0.5);
    float edgeRough = (bristle - 0.5) * 0.16;
    float body = 1.0 - smoothstep(halfThickness - 0.085 + edgeRough, halfThickness + 0.055 + edgeRough, distFromCenter);

    // Ragged bristle start on the left & frayed dry-brush split tails on the upper-right.
    float leftEntry = smoothstep(0.015 + bristle * 0.11, 0.13 + bristle * 0.08, p.x);
    float rightExit = 1.0 - smoothstep(0.78 + bristle * 0.18, 0.94 + bristle * 0.12, p.x);

    // Authentic dry-brush gaps concentrated near outer margins and right tail, keeping text core solid.
    float rimZone = smoothstep(halfThickness * 0.56, halfThickness * 1.04, distFromCenter);
    float tailZone = smoothstep(0.64, 0.97, p.x);
    float dryMask = smoothstep(0.24, 0.66, bristle + (1.0 - max(rimZone, tailZone)) * 0.42);

    // Bristle-led progressive sweep from bottom-left toward top-right as uProgress goes 0 -> 1.
    float sweepCoord = p.x * 0.86 + (1.0 - p.y) * 0.14;
    float leadPos = uProgress * 1.32 - 0.14;
    float bristleLead = (bristle - 0.5) * 0.17;
    float sweepMask = 1.0 - smoothstep(leadPos - 0.08 + bristleLead, leadPos + 0.05 + bristleLead, sweepCoord);

    // Combine organic acrylic body + smooth tactile bristle ridges (no blocky dots).
    float paint = clamp(body * leftEntry * rightExit * dryMask * sweepMask, 0.0, 1.0);
    float smoothAlpha = smoothstep(0.06, 0.36, paint);

    if (smoothAlpha <= 0.01) {
      discard;
    }

    // Pure luminous acrylic white with subtle bristle grain so difference-blend inverts letters cleanly.
    float impasto = mix(0.95, 1.0, smoothstep(0.25, 0.85, bristle + 0.25));
    gl_FragColor = vec4(vec3(impasto), smoothAlpha * min(1.0, uProgress * 2.4));
  }
`;

interface NavCtaBrushCanvasProps {
  active: boolean;
}

export function NavCtaBrushCanvas({ active }: NavCtaBrushCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef(active ? 1 : 0);
  const wakeRef = useRef<(() => void) | null>(null);
  const { reducedMotion } = useSky();
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    targetRef.current = active ? 1 : 0;
    wakeRef.current?.();
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
        powerPreference: "low-power",
      });
    } catch {
      parent.dataset.brushWebgl = "fallback";
      return;
    }

    parent.dataset.brushWebgl = "webgl";
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uProgress: { value: targetRef.current },
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(180, 64) },
    };

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: BRUSH_VERTEX_SHADER,
      fragmentShader: BRUSH_FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(geometry, material);
    scene.add(quad);

    let progress = targetRef.current;
    let rafId = 0;
    let lastTs = performance.now();
    let disposed = false;

    const mobileMq = window.matchMedia("(max-width: 56rem)");

    const resize = () => {
      if (mobileMq.matches) {
        uniforms.uProgress.value = 0;
        renderer.clear();
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w * dpr, h * dpr);
      renderer.render(scene, camera);
    };

    const step = (now: number) => {
      rafId = 0;
      if (disposed) return;
      if (mobileMq.matches) {
        progress = 0;
        uniforms.uProgress.value = 0;
        renderer.clear();
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const target = targetRef.current;
      if (reducedMotionRef.current) {
        progress = target;
      } else {
        // Fast crisp brush sweep in (~420ms), gentle painterly lift-off out (~320ms).
        const rate = target > progress ? 9.5 : 11.5;
        progress += (target - progress) * (1 - Math.exp(-rate * dt));
        if (Math.abs(target - progress) < 0.003) {
          progress = target;
        }
      }

      uniforms.uProgress.value = progress;
      uniforms.uTime.value = now * 0.001;
      renderer.render(scene, camera);

      if (Math.abs(target - progress) >= 0.003) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    const wake = () => {
      if (disposed || rafId !== 0) return;
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(step);
    };
    wakeRef.current = wake;

    resize();
    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);

    return () => {
      disposed = true;
      wakeRef.current = null;
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="nav-cta-brush-canvas"
      aria-hidden="true"
    />
  );
}
