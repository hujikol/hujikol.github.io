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
const WAKE_RADIUS = 34;
const DEBRIS_PALETTE = [
  0xfff1c9,
  0xdbe5f4,
  0x9ba9c2,
  0x69768f,
  0xcfe8ff,
  0xd7b68a,
  0x8493ab,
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

  // Lock 404 to strict outer space and suppress Dashboard meadow footer.
  useEffect(() => {
    setNotFoundActive(true);
    return () => setNotFoundActive(false);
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

    // 3-point cosmic lighting: warm sun key, cool Earth-shine rim, ambient fill.
    const sunLight = new THREE.DirectionalLight(0xfff4d8, 2.8);
    sunLight.position.set(220, 260, 340);
    scene.add(sunLight);

    const earthRim = new THREE.DirectionalLight(0x7cc8ff, 1.55);
    earthRim.position.set(-240, -180, 140);
    scene.add(earthRim);

    const hemiLight = new THREE.HemisphereLight(0xb5d6ff, 0x162447, 1.05);
    scene.add(hemiLight);

    // Crisp eroded glyph quad so untouched parts of "404" stay solid.
    const glyphCanvas = document.createElement("canvas");
    const maskCanvas = document.createElement("canvas");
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
      roughness: 0.44,
      metalness: 0.56,
      flatShading: true,
      transparent: true,
      opacity: 1,
    });

    const dustGeo = new THREE.BufferGeometry();
    const dustMat = new THREE.PointsMaterial({
      color: 0xffeec4,
      size: 2.0,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    let instancedMesh: THREE.InstancedMesh | null = null;
    let shards: DebrisShard[] = [];
    let dustPositions = new Float32Array(0);
    let stageW = 360;
    let stageH = 140;
    let sampleStep = 4;
    let canvasW = 684;
    let canvasH = 350;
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
      active: false,
      hasPrev: false,
    };
    const dummy = new THREE.Object3D();

    const setReadySafe = (next: boolean) => {
      setWebglReady((prev) => (prev === next ? prev : next));
    };

    const syncViewportAndCamera = () => {
      const stageRect = stage.getBoundingClientRect();
      stageW = Math.max(240, Math.round(stageRect.width));
      stageH = Math.max(115, Math.round(stageRect.height));
      canvasW = Math.round(stageW * 1.9);
      canvasH = Math.round(stageH * 2.5);

      renderer?.setSize(canvasW, canvasH, false);
      camera.aspect = canvasW / Math.max(1, canvasH);
      const fovRad = (camera.fov * Math.PI) / 180;
      camera.position.set(0, 0, (canvasH * 0.5) / Math.tan(fovRad * 0.5));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    };

    const buildGlyphAndShards = () => {
      syncViewportAndCamera();

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const codeStyle = getComputedStyle(codeEl);
      const fontSize = parseFloat(codeStyle.fontSize) || Math.min(stageH * 0.88, stageW * 0.36);
      const fontWeight = codeStyle.fontWeight || "600";
      const fontFamily = codeStyle.fontFamily || '"Crimson Text", Georgia, serif';

      // High-DPI clean glyph texture (no baked shadowBlur halo that could linger as an outline).
      glyphCanvas.width = Math.round(stageW * dpr);
      glyphCanvas.height = Math.round(stageH * dpr);
      const gctx = glyphCanvas.getContext("2d");
      if (gctx) {
        gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        gctx.clearRect(0, 0, stageW, stageH);
        gctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
        gctx.textAlign = "center";
        gctx.textBaseline = "middle";
        gctx.fillStyle = "#fff1c9";
        gctx.fillText("404", stageW * 0.5, stageH * 0.52);
        glyphTexture.needsUpdate = true;
      }

      // Erosion mask canvas starts completely intact (black = 0% eroded).
      maskCanvas.width = stageW;
      maskCanvas.height = stageH;
      const mctx = maskCanvas.getContext("2d");
      if (mctx) {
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
      sctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
      sctx.textAlign = "center";
      sctx.textBaseline = "middle";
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
            const baseScale = 1.05 + Math.pow(Math.random(), 1.65) * 1.65;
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
              sx: baseScale * (0.76 + Math.random() * 0.62),
              sy: baseScale * (0.66 + Math.random() * 0.52),
              sz: baseScale * (0.52 + Math.random() * 0.52),
              seed: Math.random() * Math.PI * 2,
              reassembleDelay: Math.random() * 340,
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
            const intensity = 1 - dist / FRACTURE_RADIUS;
            const outX = s.ox - hit.cx;
            const outY = s.oy - hit.cy;
            const outLen = Math.hypot(outX, outY) || 1;
            const burst = (18 + Math.random() * 54) * (0.45 + 0.55 * intensity);

            s.state = "detached";
            s.erode = Math.max(s.erode, 0.78);
            s.lastHitMs = nowMs;
            s.x = s.ox;
            s.y = s.oy;
            s.z = 0;
            s.vx = (outX / outLen) * burst + pointer.vx * (0.14 + Math.random() * 0.12) + (Math.random() - 0.5) * 18;
            s.vy = (outY / outLen) * burst + pointer.vy * (0.14 + Math.random() * 0.12) + (Math.random() - 0.5) * 18;
            s.vz = (Math.random() - 0.42) * 155;
            s.vrx = (Math.random() - 0.5) * 6.2;
            s.vry = (Math.random() - 0.5) * 6.2;
            s.vrz = (Math.random() - 0.5) * 4.8;
            hitAny = true;
          }
        } else {
          // Keep already-fractured shards tumbling and refresh their linger timer if cursor sweeps near them.
          const hit = pointToSegmentDistSq(s.x, s.y, ax, ay, bx, by);
          if (hit.distSq <= wakeSq) {
            const dist = Math.sqrt(hit.distSq);
            const falloff = 1 - dist / WAKE_RADIUS;
            const outX = s.x - hit.cx;
            const outY = s.y - hit.cy;
            const outLen = Math.hypot(outX, outY) || 1;
            const push = falloff * falloff * 42;
            s.state = "detached";
            s.lastHitMs = nowMs;
            s.vx += (outX / outLen) * push + pointer.vx * 0.07 * falloff;
            s.vy += (outY / outLen) * push + pointer.vy * 0.07 * falloff;
            s.vz += (Math.random() - 0.5) * 46 * falloff;
            s.vrx += (Math.random() - 0.5) * 2.2 * falloff;
            s.vry += (Math.random() - 0.5) * 2.2 * falloff;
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

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const tSec = now * 0.001;

      const mctx = maskCanvas.getContext("2d");
      if (mctx) {
        mctx.fillStyle = "#000000";
        mctx.fillRect(0, 0, stageW, stageH);
      }

      let activeCount = 0;
      const drag = Math.exp(-0.98 * dt);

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
          s.erode = Math.min(1, s.erode + dt * 7.5);
          // Zero-gravity drift while waiting out the 1.65s post-cursor lingering delay.
          s.vx += Math.cos(s.seed + tSec * 0.6) * 8.5 * dt;
          s.vy += Math.sin(s.seed * 1.3 + tSec * 0.52) * 8.5 * dt;
          s.vz += Math.cos(s.seed * 0.8 + tSec * 0.4) * 7.5 * dt;
          s.vx *= drag;
          s.vy *= drag;
          s.vz *= drag;

          // Soft tether keeps debris gracefully framed around the 404 coordinate.
          const distO = Math.hypot(s.x - s.ox, s.y - s.oy);
          if (distO > 135) {
            const pull = (distO - 135) * 0.58 * dt;
            s.vx -= ((s.x - s.ox) / distO) * pull;
            s.vy -= ((s.y - s.oy) / distO) * pull;
          }
          if (Math.abs(s.z) > 160) {
            s.vz -= Math.sign(s.z) * (Math.abs(s.z) - 160) * 1.15 * dt;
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
          // Curved gravitational orbital return to the exact letterform socket.
          const elapsed = Math.max(0, now - (s.lastHitMs + REASSEMBLE_DELAY_MS + s.reassembleDelay));
          const ramp = Math.min(1, elapsed / 680);
          const spring = 5.4 + ramp * 14.0;
          const damp = Math.exp(-(4.5 + ramp * 4.0) * dt);
          const dx = s.ox - s.x;
          const dy = s.oy - s.y;
          const dz = -s.z;
          const arc = (1 - ramp) * 1.5;

          s.vx = s.vx * damp + (dx * spring - dy * arc) * dt;
          s.vy = s.vy * damp + (dy * spring + dx * arc) * dt;
          s.vz = s.vz * damp + dz * spring * dt;

          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.z += s.vz * dt;

          const rotDamp = Math.exp(-6.8 * dt);
          s.rx *= rotDamp;
          s.ry *= rotDamp;
          s.rz *= rotDamp;

          const offDist = Math.hypot(s.ox - s.x, s.oy - s.y, s.z * 0.5);
          const spd = Math.hypot(s.vx, s.vy, s.vz);
          if (offDist < 7.5 && spd < 22) {
            s.erode = Math.max(0, s.erode - dt * 5.2);
            if (s.erode <= 0.02 && offDist < 2.8) {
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
              dummy.scale.set(0, 0, 0);
              dummy.updateMatrix();
              instancedMesh.setMatrixAt(i, dummy.matrix);
              dustPositions[i * 3 + 2] = -9999;
              continue;
            }
          }
        }

        // Paint solid-core localized erosion cutout covering inter-sample gaps and anti-aliased rims.
        if (mctx && s.erode > 0.02) {
          const r = Math.max(sampleStep * 2.15, 7.6) * (0.45 + 0.55 * s.erode);
          const a = Math.min(1, s.erode * 1.15).toFixed(3);
          const grd = mctx.createRadialGradient(s.px, s.py, r * 0.62, s.px, s.py, r);
          grd.addColorStop(0, `rgba(255,255,255,${a})`);
          grd.addColorStop(0.62, `rgba(255,255,255,${a})`);
          grd.addColorStop(1, "rgba(255,255,255,0)");
          mctx.fillStyle = grd;
          mctx.beginPath();
          mctx.arc(s.px, s.py, r, 0, Math.PI * 2);
          mctx.fill();
        }

        // Scale smoothly in/out with erosion so shard transitions cleanly out of the intact glyph.
        const shardVis = Math.min(1, s.erode * 1.35);
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(s.rx, s.ry, s.rz);
        dummy.scale.set(s.sx * shardVis, s.sy * shardVis, s.sz * shardVis);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(i, dummy.matrix);

        dustPositions[i * 3] = s.x + Math.cos(s.seed + tSec * 1.6) * 4;
        dustPositions[i * 3 + 1] = s.y + Math.sin(s.seed + tSec * 1.4) * 4;
        dustPositions[i * 3 + 2] = s.z - 4;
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

      pointer.vx *= 0.82;
      pointer.vy *= 0.82;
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
      document.fonts.ready.then(() => {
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
      const pt = mapClientToWorld(event.clientX, event.clientY);
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.prevX = pt.x;
      pointer.prevY = pt.y;
      pointer.active = true;
      pointer.hasPrev = true;
      fractureCrossedShards(pt.x, pt.y, pt.x, pt.y, performance.now());
      if (anyActive) wake();
    };

    const onMove = (event: PointerEvent) => {
      if (!shards.length) buildGlyphAndShards();
      const pt = mapClientToWorld(event.clientX, event.clientY);
      const ax = pointer.hasPrev ? pointer.x : pt.x;
      const ay = pointer.hasPrev ? pointer.y : pt.y;
      if (pointer.hasPrev) {
        pointer.vx = Math.max(-420, Math.min(420, (pt.x - ax) * 28));
        pointer.vy = Math.max(-420, Math.min(420, (pt.y - ay) * 28));
      }
      pointer.prevX = ax;
      pointer.prevY = ay;
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.active = true;
      pointer.hasPrev = true;
      fractureCrossedShards(ax, ay, pt.x, pt.y, performance.now());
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
