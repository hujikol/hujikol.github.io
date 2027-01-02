"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useSky } from "./SkyContext";
import { SmoothNavLink } from "./SmoothNavLink";

interface DebrisShard {
  ox: number;
  oy: number;
  px: number;
  py: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  sx: number;
  sy: number;
  sz: number;
  seed: number;
  reassembleDelay: number;
  state: "intact" | "detached" | "reassembling";
  erode: number;
  lastHitMs: number;
  color: THREE.Color;
}

const REASSEMBLE_DELAY_MS = 1650;
const FRACTURE_RADIUS = 18;
const WAKE_RADIUS = 36;
const DEBRIS_PALETTE = [
  0xffffff,
  0xf7faff,
  0xedf3ff,
  0xdfeaff,
  0xd0dff7,
  0xc3d5f2,
  0xf2f6ff,
] as const;

const GLYPH_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GLYPH_FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;
  uniform sampler2D tGlyph;
  uniform sampler2D tMask;
  varying vec2 vUv;
  void main() {
    vec4 g = texture2D(tGlyph, vUv);
    float m = texture2D(tMask, vUv).r;
    float keep = 1.0 - smoothstep(0.05, 0.34, m);
    float alpha = g.a * keep;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(g.rgb, alpha);
  }
`;

function createErosionBrushCanvas(): HTMLCanvasElement {
  const size = 64;
  const half = size * 0.5;
  const brush = document.createElement("canvas");
  brush.width = size;
  brush.height = size;
  const bctx = brush.getContext("2d");
  if (bctx) {
    const grd = bctx.createRadialGradient(half, half, half * 0.62, half, half, half);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.62, "rgba(255,255,255,1)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    bctx.fillStyle = grd;
    bctx.fillRect(0, 0, size, size);
  }
  return brush;
}

function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function createSpaceDebrisGeometry(): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(1, 0);
  const nonIndexed = base.index ? base.toNonIndexed() : base;
  const pos = nonIndexed.getAttribute("position");
  const v = new THREE.Vector3();

  // Deterministically sculpt irregular faceted rock/hull shard vertices.
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const hash = Math.sin(v.x * 12.9898 + v.y * 78.233 + v.z * 37.719) * 43758.5453;
    const n = hash - Math.floor(hash);
    const radial = 0.68 + n * 0.64;
    v.multiplyScalar(radial);
    v.x *= 1.18;
    v.y *= 0.84;
    v.z *= 0.72;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  nonIndexed.computeVertexNormals();
  if (nonIndexed !== base) base.dispose();
  return nonIndexed;
}

function pointToSegmentDistSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): { distSq: number; cx: number; cy: number } {
  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby;
  if (abLenSq < 0.0001) {
    const dx = px - ax;
    const dy = py - ay;
    return { distSq: dx * dx + dy * dy, cx: ax, cy: ay };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / abLenSq));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const dx = px - cx;
  const dy = py - cy;
  return { distSq: dx * dx + dy * dy, cx, cy };
}

export function NotFoundExperience() {
  const { paused, reducedMotion, setNotFoundActive } = useSky();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const codeRef = useRef<HTMLParagraphElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglReady, setWebglReady] = useState(false);
  const motionPausedRef = useRef(paused || reducedMotion);
  motionPausedRef.current = paused || reducedMotion;

  // Lock 404 to strict outer space, suppress Dashboard meadow footer, and disable vertical scroll.
  useEffect(() => {
    setNotFoundActive(true);
    window.scrollTo(0, 0);
    document.documentElement.classList.add("not-found-scroll-locked");
    document.body.classList.add("not-found-scroll-locked");

    const preventVerticalWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) >= Math.abs(event.deltaX)) {
        event.preventDefault();
      }
    };

    const preventVerticalKeyScroll = (event: KeyboardEvent) => {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "PageDown" ||
        event.key === "PageUp" ||
        event.key === "Home" ||
        event.key === "End" ||
        (event.key === " " && event.target === document.body)
      ) {
        event.preventDefault();
      }
    };

    window.addEventListener("wheel", preventVerticalWheel, { passive: false });
    window.addEventListener("keydown", preventVerticalKeyScroll);

    return () => {
      setNotFoundActive(false);
      document.documentElement.classList.remove("not-found-scroll-locked");
      document.body.classList.remove("not-found-scroll-locked");
      window.removeEventListener("wheel", preventVerticalWheel);
      window.removeEventListener("keydown", preventVerticalKeyScroll);
    };
  }, [setNotFoundActive]);

  useEffect(() => {
    const stage = stageRef.current;
    const codeEl = codeRef.current;
    const canvas = canvasRef.current;
    if (!stage || !codeEl || !canvas) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 1, 2600);

    // 3-point crisp starlight illumination so white shards read pure white with subtle depth facets.
    const sunLight = new THREE.DirectionalLight(0xffffff, 2.95);
    sunLight.position.set(220, 260, 340);
    scene.add(sunLight);

    const earthRim = new THREE.DirectionalLight(0x9ed4ff, 1.35);
    earthRim.position.set(-240, -180, 140);
    scene.add(earthRim);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x263a66, 1.35);
    scene.add(hemiLight);

    // Crisp eroded glyph quad so untouched parts of "404" stay solid.
    const glyphCanvas = document.createElement("canvas");
    const maskCanvas = document.createElement("canvas");
    const brushCanvas = createErosionBrushCanvas();
    const glyphTexture = new THREE.CanvasTexture(glyphCanvas);
    glyphTexture.minFilter = THREE.LinearFilter;
    glyphTexture.magFilter = THREE.LinearFilter;
    const maskTexture = new THREE.CanvasTexture(maskCanvas);
    maskTexture.minFilter = THREE.LinearFilter;
    maskTexture.magFilter = THREE.LinearFilter;

    const glyphMat = new THREE.ShaderMaterial({
      vertexShader: GLYPH_VERTEX_SHADER,
      fragmentShader: GLYPH_FRAGMENT_SHADER,
      uniforms: {
        tGlyph: { value: glyphTexture },
        tMask: { value: maskTexture },
      },
      transparent: true,
      depthWrite: false,
    });
    let glyphMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null = null;

    const debrisGeo = createSpaceDebrisGeometry();
    const debrisMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.36,
      metalness: 0.24,
      flatShading: true,
      transparent: true,
      opacity: 1,
    });

    const dustGeo = new THREE.BufferGeometry();
    const dustMat = new THREE.PointsMaterial({
      color: 0xf4f9ff,
      size: 1.85,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    let instancedMesh: THREE.InstancedMesh | null = null;
    let shards: DebrisShard[] = [];
    let dustPositions = new Float32Array(0);
    let stageW = 420;
    let stageH = 180;
    let sampleStep = 4;
    let canvasW = 798;
    let canvasH = 450;
    let anyActive = false;
    let rafId = 0;
    let lastTs = performance.now();
    let disposed = false;

    const pointer = {
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      vx: 0,
      vy: 0,
      lastMoveMs: 0,
      active: false,
      hasPrev: false,
    };
    const dummy = new THREE.Object3D();

    const setReadySafe = (next: boolean) => {
      setWebglReady((prev) => (prev === next ? prev : next));
    };

    const syncViewportAndCamera = () => {
      const stageRect = stage.getBoundingClientRect();
      stageW = Math.max(260, Math.round(stageRect.width));
      stageH = Math.max(120, Math.round(stageRect.height));
      canvasW = Math.round(stageW * 1.9);
      canvasH = Math.round(stageH * 2.5);

      renderer?.setSize(canvasW, canvasH, false);
      camera.aspect = canvasW / Math.max(1, canvasH);
      const fovRad = (camera.fov * Math.PI) / 180;
      camera.position.set(0, 0, (canvasH * 0.5) / Math.tan(fovRad * 0.5));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    };

    const applyTypographyToContext = (
      ctx: CanvasRenderingContext2D,
      fontWeight: string,
      fontSize: number,
      fontFamily: string,
      letterSpacing: string,
    ) => {
      ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if ("letterSpacing" in ctx && letterSpacing && letterSpacing !== "normal") {
        (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
          letterSpacing;
      }
    };

    const buildGlyphAndShards = () => {
      syncViewportAndCamera();

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const codeStyle = getComputedStyle(codeEl);
      const fontSize = parseFloat(codeStyle.fontSize) || Math.min(stageH * 0.88, stageW * 0.36);
      const fontWeight = codeStyle.fontWeight || "700";
      const fontFamily =
        codeStyle.fontFamily || '"Plus Jakarta Sans", "IBM Plex Sans", system-ui, sans-serif';
      const letterSpacing = codeStyle.letterSpacing || "-0.04em";

      // High-DPI clean pure-white sans-serif glyph texture (no baked shadowBlur halo).
      glyphCanvas.width = Math.round(stageW * dpr);
      glyphCanvas.height = Math.round(stageH * dpr);
      const gctx = glyphCanvas.getContext("2d");
      if (gctx) {
        gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        gctx.clearRect(0, 0, stageW, stageH);
        applyTypographyToContext(gctx, fontWeight, fontSize, fontFamily, letterSpacing);
        gctx.fillStyle = "#ffffff";
        gctx.fillText("404", stageW * 0.5, stageH * 0.52);
        glyphTexture.needsUpdate = true;
      }

      // Erosion mask canvas starts completely intact (black = 0% eroded).
      maskCanvas.width = stageW;
      maskCanvas.height = stageH;
      const mctx = maskCanvas.getContext("2d");
      if (mctx) {
        mctx.globalAlpha = 1;
        mctx.fillStyle = "#000000";
        mctx.fillRect(0, 0, stageW, stageH);
        maskTexture.needsUpdate = true;
      }

      if (glyphMesh) {
        scene.remove(glyphMesh);
        glyphMesh.geometry.dispose();
      }
      glyphMesh = new THREE.Mesh(new THREE.PlaneGeometry(stageW, stageH), glyphMat);
      glyphMesh.position.set(0, 0, -1);
      scene.add(glyphMesh);

      // Sample clean shadowless mask offscreen at high density including anti-aliased edge pixels.
      const sampleCanvas = document.createElement("canvas");
      sampleCanvas.width = stageW;
      sampleCanvas.height = stageH;
      const sctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
      if (!sctx) return;

      sctx.clearRect(0, 0, stageW, stageH);
      applyTypographyToContext(sctx, fontWeight, fontSize, fontFamily, letterSpacing);
      sctx.fillStyle = "#ffffff";
      sctx.fillText("404", stageW * 0.5, stageH * 0.52);

      const img = sctx.getImageData(0, 0, stageW, stageH).data;
      const step = stageW < 360 ? 3 : 4;
      sampleStep = step;
      const nextShards: DebrisShard[] = [];

      for (let py = 0; py < stageH; py += step) {
        for (let px = 0; px < stageW; px += step) {
          const alpha = img[(py * stageW + px) * 4 + 3];
          if (alpha > 32) {
            const ox = px - stageW * 0.5;
            const oy = stageH * 0.5 - py;
            const baseScale = 1.08 + Math.pow(Math.random(), 1.6) * 1.55;
            nextShards.push({
              ox,
              oy,
              px,
              py,
              x: ox,
              y: oy,
              z: 0,
              vx: 0,
              vy: 0,
              vz: 0,
              rx: 0,
              ry: 0,
              rz: 0,
              vrx: 0,
              vry: 0,
              vrz: 0,
              sx: baseScale * (0.78 + Math.random() * 0.56),
              sy: baseScale * (0.68 + Math.random() * 0.48),
              sz: baseScale * (0.54 + Math.random() * 0.48),
              seed: Math.random() * Math.PI * 2,
              reassembleDelay: Math.random() * 380,
              state: "intact",
              erode: 0,
              lastHitMs: 0,
              color: new THREE.Color(
                DEBRIS_PALETTE[Math.floor(Math.random() * DEBRIS_PALETTE.length)],
              ),
            });
          }
        }
      }

      if (instancedMesh) {
        scene.remove(instancedMesh);
        instancedMesh.dispose();
        instancedMesh = null;
      }

      shards = nextShards;
      if (shards.length === 0) return;

      instancedMesh = new THREE.InstancedMesh(debrisGeo, debrisMat, shards.length);
      instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      dustPositions = new Float32Array(shards.length * 3);

      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        dummy.position.set(s.ox, s.oy, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(i, dummy.matrix);
        instancedMesh.setColorAt(i, s.color);
        dustPositions[i * 3] = 0;
        dustPositions[i * 3 + 1] = 0;
        dustPositions[i * 3 + 2] = -9999;
      }
      instancedMesh.instanceMatrix.needsUpdate = true;
      if (instancedMesh.instanceColor) {
        instancedMesh.instanceColor.needsUpdate = true;
      }
      scene.add(instancedMesh);
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));

      anyActive = false;
      setReadySafe(true);
      renderer?.render(scene, camera);
    };

    const fractureCrossedShards = (
      ax: number,
      ay: number,
      bx: number,
      by: number,
      nowMs: number,
    ) => {
      if (motionPausedRef.current) return;
      const fracSq = FRACTURE_RADIUS * FRACTURE_RADIUS;
      const wakeSq = WAKE_RADIUS * WAKE_RADIUS;
      let hitAny = false;

      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        if (s.state === "intact") {
          const hit = pointToSegmentDistSq(s.ox, s.oy, ax, ay, bx, by);
          if (hit.distSq <= fracSq) {
            const dist = Math.sqrt(hit.distSq);
            const intensity = smoothstep01(FRACTURE_RADIUS, 0, dist);
            const outX = s.ox - hit.cx;
            const outY = s.oy - hit.cy;
            const outLen = Math.hypot(outX, outY) || 1;
            const burst = (14 + Math.random() * 34) * (0.45 + 0.55 * intensity);

            s.state = "detached";
            s.erode = Math.max(s.erode, 0.16);
            s.lastHitMs = nowMs;
            s.x = s.ox;
            s.y = s.oy;
            s.z = 0;
            s.vx =
              (outX / outLen) * burst +
              pointer.vx * (0.11 + Math.random() * 0.08) +
              (Math.random() - 0.5) * 12;
            s.vy =
              (outY / outLen) * burst +
              pointer.vy * (0.11 + Math.random() * 0.08) +
              (Math.random() - 0.5) * 12;
            s.vz = (Math.random() - 0.44) * 96;
            s.vrx = (Math.random() - 0.5) * 3.4;
            s.vry = (Math.random() - 0.5) * 3.4;
            s.vrz = (Math.random() - 0.5) * 2.8;
            hitAny = true;
          }
        } else {
          // Smoothly guide already-detached shards in the cursor wake and refresh linger delay.
          const hit = pointToSegmentDistSq(s.x, s.y, ax, ay, bx, by);
          if (hit.distSq <= wakeSq) {
            const dist = Math.sqrt(hit.distSq);
            const falloff = smoothstep01(WAKE_RADIUS, 0, dist);
            const outX = s.x - hit.cx;
            const outY = s.y - hit.cy;
            const outLen = Math.hypot(outX, outY) || 1;
            const push = falloff * 26;
            s.state = "detached";
            s.lastHitMs = nowMs;
            s.vx += (outX / outLen) * push + pointer.vx * 0.055 * falloff;
            s.vy += (outY / outLen) * push + pointer.vy * 0.055 * falloff;
            s.vz += (Math.random() - 0.5) * 26 * falloff;
            s.vrx += (Math.random() - 0.5) * 1.1 * falloff;
            s.vry += (Math.random() - 0.5) * 1.1 * falloff;
            hitAny = true;
          }
        }
      }

      if (hitAny) {
        anyActive = true;
      }
    };

    const renderFrame = (now: number) => {
      rafId = 0;
      if (disposed || !renderer || !instancedMesh) return;
      if (motionPausedRef.current) {
        renderer.render(scene, camera);
        return;
      }

      const dt = Math.min(0.033, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const tSec = now * 0.001;

      const mctx = maskCanvas.getContext("2d");
      if (mctx) {
        mctx.globalAlpha = 1;
        mctx.fillStyle = "#000000";
        mctx.fillRect(0, 0, stageW, stageH);
      }

      let activeCount = 0;
      const drag = Math.exp(-1.45 * dt);
      const spinDrag = Math.exp(-0.55 * dt);
      const erodeRise = 1 - Math.exp(-11.5 * dt);
      const erodeFall = 1 - Math.exp(-10.5 * dt);
      const baseMaskR = Math.max(sampleStep * 2.15, 7.6);

      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];

        if (s.state === "intact") {
          dummy.position.set(s.ox, s.oy, 0);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          instancedMesh.setMatrixAt(i, dummy.matrix);
          dustPositions[i * 3 + 2] = -9999;
          continue;
        }

        activeCount++;

        if (s.state === "detached") {
          s.erode += (1 - s.erode) * erodeRise;
          if (s.erode > 0.995) s.erode = 1;

          // Fluid zero-gravity harmonic drift during the post-cursor linger window.
          s.vx += Math.cos(s.seed + tSec * 0.65) * 6.8 * dt;
          s.vy += Math.sin(s.seed * 1.27 + tSec * 0.56) * 6.8 * dt;
          s.vz += Math.cos(s.seed * 0.83 + tSec * 0.44) * 5.8 * dt;
          s.vx *= drag;
          s.vy *= drag;
          s.vz *= drag;
          s.vrx *= spinDrag;
          s.vry *= spinDrag;
          s.vrz *= spinDrag;

          // Soft harmonic tether keeps floating debris gracefully framed around the 404 stage.
          const distO = Math.hypot(s.x - s.ox, s.y - s.oy);
          if (distO > 125) {
            const pull = (distO - 125) * 0.62 * dt;
            s.vx -= ((s.x - s.ox) / distO) * pull;
            s.vy -= ((s.y - s.oy) / distO) * pull;
          }
          if (Math.abs(s.z) > 130) {
            s.vz -= Math.sign(s.z) * (Math.abs(s.z) - 130) * 1.15 * dt;
          }

          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.z += s.vz * dt;
          s.rx += s.vrx * dt;
          s.ry += s.vry * dt;
          s.rz += s.vrz * dt;

          if (now - s.lastHitMs >= REASSEMBLE_DELAY_MS + s.reassembleDelay) {
            s.state = "reassembling";
          }
        } else {
          // Critically damped curved orbital return so shards glide seamlessly home without bounce.
          const elapsed = Math.max(0, now - (s.lastHitMs + REASSEMBLE_DELAY_MS + s.reassembleDelay));
          const ramp = smoothstep01(0, 820, elapsed);
          const omega = 3.6 + ramp * 5.6;
          const spring = omega * omega;
          const damp = Math.exp(-(2.08 * omega) * dt);
          const dx = s.ox - s.x;
          const dy = s.oy - s.y;
          const dz = -s.z;
          const swirl = (1 - ramp) * 1.15;

          s.vx = s.vx * damp + (dx * spring - dy * swirl * omega) * dt;
          s.vy = s.vy * damp + (dy * spring + dx * swirl * omega) * dt;
          s.vz = s.vz * damp + dz * spring * dt;

          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.z += s.vz * dt;

          const rotDamp = Math.exp(-(4.6 + ramp * 4.8) * dt);
          s.rx *= rotDamp;
          s.ry *= rotDamp;
          s.rz *= rotDamp;

          const offDist = Math.hypot(s.ox - s.x, s.oy - s.y, s.z * 0.45);
          const spd = Math.hypot(s.vx, s.vy, s.vz);
          if (elapsed > 140) {
            const targetErode = smoothstep01(1.1, 15.0, offDist);
            s.erode += (targetErode - s.erode) * erodeFall;
          }
          if (s.erode <= 0.015 && offDist < 1.1 && spd < 10) {
            s.state = "intact";
            s.erode = 0;
            s.x = s.ox;
            s.y = s.oy;
            s.z = 0;
            s.vx = 0;
            s.vy = 0;
            s.vz = 0;
            s.rx = 0;
            s.ry = 0;
            s.rz = 0;
            dummy.position.set(s.ox, s.oy, 0);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            instancedMesh.setMatrixAt(i, dummy.matrix);
            dustPositions[i * 3 + 2] = -9999;
            continue;
          }
        }

        // Stamp pre-rendered solid-core erosion sprite (zero per-frame gradient allocations, zero outline).
        if (mctx && s.erode > 0.015) {
          const r = baseMaskR * (0.45 + 0.55 * s.erode);
          mctx.globalAlpha = Math.min(1, s.erode * 1.15);
          mctx.drawImage(brushCanvas, s.px - r, s.py - r, r * 2, r * 2);
        }

        // Smooth S-curve scale emergence synced with glyph erosion.
        const shardVis = smoothstep01(0, 0.85, s.erode);
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(s.rx, s.ry, s.rz);
        dummy.scale.set(s.sx * shardVis, s.sy * shardVis, s.sz * shardVis);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(i, dummy.matrix);

        if (shardVis > 0.12) {
          dustPositions[i * 3] = s.x + Math.cos(s.seed + tSec * 1.35) * 3.6 * shardVis;
          dustPositions[i * 3 + 1] = s.y + Math.sin(s.seed + tSec * 1.2) * 3.6 * shardVis;
          dustPositions[i * 3 + 2] = s.z - 4;
        } else {
          dustPositions[i * 3 + 2] = -9999;
        }
      }

      if (mctx) {
        mctx.globalAlpha = 1;
      }
      maskTexture.needsUpdate = true;
      instancedMesh.instanceMatrix.needsUpdate = true;
      const dustPosAttr = dustGeo.getAttribute("position");
      if (dustPosAttr) {
        dustPosAttr.needsUpdate = true;
      }

      renderer.render(scene, camera);

      if (activeCount === 0) {
        anyActive = false;
        return;
      }

      const ptrDecay = Math.exp(-9.0 * dt);
      pointer.vx *= ptrDecay;
      pointer.vy *= ptrDecay;
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const wake = () => {
      if (disposed || rafId !== 0 || motionPausedRef.current) return;
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const mapClientToWorld = (clientX: number, clientY: number) => {
      const rect = stage.getBoundingClientRect();
      return {
        x: clientX - rect.left - rect.width * 0.5,
        y: rect.height * 0.5 - (clientY - rect.top),
      };
    };

    buildGlyphAndShards();
    if ("fonts" in document) {
      const computedPrimary = getComputedStyle(codeEl).fontFamily.split(",")[0]?.trim();
      const fontLoads: Array<Promise<unknown>> = [
        document.fonts.load('700 120px "Plus Jakarta Sans"'),
        document.fonts.ready,
      ];
      if (computedPrimary) {
        fontLoads.unshift(document.fonts.load(`700 120px ${computedPrimary}`));
      }
      Promise.allSettled(fontLoads).then(() => {
        if (!disposed && !anyActive) buildGlyphAndShards();
      });
    }

    const ro = new ResizeObserver(() => {
      if (!anyActive) {
        buildGlyphAndShards();
      } else {
        syncViewportAndCamera();
        renderer?.render(scene, camera);
      }
    });
    ro.observe(stage);

    const onMotionSync = () => {
      if (!motionPausedRef.current && anyActive) {
        wake();
      } else {
        renderer?.render(scene, camera);
      }
    };
    window.addEventListener("sky-motion-sync", onMotionSync);

    const onEnter = (event: PointerEvent) => {
      if (!shards.length) buildGlyphAndShards();
      const nowMs = performance.now();
      const pt = mapClientToWorld(event.clientX, event.clientY);
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.prevX = pt.x;
      pointer.prevY = pt.y;
      pointer.vx = 0;
      pointer.vy = 0;
      pointer.lastMoveMs = nowMs;
      pointer.active = true;
      pointer.hasPrev = true;
      fractureCrossedShards(pt.x, pt.y, pt.x, pt.y, nowMs);
      if (anyActive) wake();
    };

    const onMove = (event: PointerEvent) => {
      if (!shards.length) buildGlyphAndShards();
      const nowMs = performance.now();
      const pt = mapClientToWorld(event.clientX, event.clientY);
      const ax = pointer.hasPrev ? pointer.x : pt.x;
      const ay = pointer.hasPrev ? pointer.y : pt.y;
      if (pointer.hasPrev) {
        const moveDt = Math.max(0.008, Math.min(0.06, (nowMs - pointer.lastMoveMs) / 1000));
        const rawVx = Math.max(-360, Math.min(360, (pt.x - ax) / moveDt * 0.45));
        const rawVy = Math.max(-360, Math.min(360, (pt.y - ay) / moveDt * 0.45));
        pointer.vx += (rawVx - pointer.vx) * 0.35;
        pointer.vy += (rawVy - pointer.vy) * 0.35;
      }
      pointer.prevX = ax;
      pointer.prevY = ay;
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.lastMoveMs = nowMs;
      pointer.active = true;
      pointer.hasPrev = true;
      fractureCrossedShards(ax, ay, pt.x, pt.y, nowMs);
      if (anyActive) wake();
    };

    const onLeave = () => {
      pointer.active = false;
      pointer.hasPrev = false;
      pointer.vx = 0;
      pointer.vy = 0;
    };

    stage.addEventListener("pointerenter", onEnter);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);

    return () => {
      disposed = true;
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("sky-motion-sync", onMotionSync);
      stage.removeEventListener("pointerenter", onEnter);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
      if (instancedMesh) {
        scene.remove(instancedMesh);
        instancedMesh.dispose();
      }
      if (glyphMesh) {
        scene.remove(glyphMesh);
        glyphMesh.geometry.dispose();
      }
      glyphTexture.dispose();
      maskTexture.dispose();
      glyphMat.dispose();
      debrisGeo.dispose();
      debrisMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer?.dispose();
    };
  }, []);

  return (
    <div className="not-found-wrap">
      <section className="not-found-open" aria-labelledby="not-found-heading">
        <div
          ref={stageRef}
          className={
            webglReady
              ? "not-found-code-stage is-webgl-ready"
              : "not-found-code-stage"
          }
        >
          <p ref={codeRef} className="not-found-code" aria-hidden="true">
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
