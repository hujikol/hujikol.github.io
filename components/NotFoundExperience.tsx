"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useSky } from "./SkyContext";
import { SmoothNavLink } from "./SmoothNavLink";

interface DebrisShard {
  ox: number;
  oy: number;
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
  color: THREE.Color;
}

type DebrisPhase = "idle" | "scattered" | "lingering" | "reassembling";

const REASSEMBLE_DELAY_MS = 1650;
const DEBRIS_PALETTE = [
  0xfff1c9,
  0xdbe5f4,
  0x9ba9c2,
  0x69768f,
  0xcfe8ff,
  0xd7b68a,
  0x8493ab,
] as const;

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

export function NotFoundExperience() {
  const { paused, reducedMotion, setNotFoundActive } = useSky();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dissolving, setDissolving] = useState(false);

  // Guarantee the Dashboard meadow footer stays removed while on the 404 page.
  useEffect(() => {
    setNotFoundActive(true);
    return () => setNotFoundActive(false);
  }, [setNotFoundActive]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    if (paused || reducedMotion) {
      setDissolving(false);
      return;
    }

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

    // 3-point cosmic lighting: sunlit rim, cool earth-shine fill, subtle deep-space ambient.
    const sunLight = new THREE.DirectionalLight(0xfff4d8, 2.75);
    sunLight.position.set(220, 260, 340);
    scene.add(sunLight);

    const earthRim = new THREE.DirectionalLight(0x7cc8ff, 1.5);
    earthRim.position.set(-240, -180, 140);
    scene.add(earthRim);

    const hemiLight = new THREE.HemisphereLight(0xb5d6ff, 0x162447, 1.05);
    scene.add(hemiLight);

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
      size: 2.1,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    let instancedMesh: THREE.InstancedMesh | null = null;
    let shards: DebrisShard[] = [];
    let dustPositions: Float32Array = new Float32Array(0);
    let stageW = 360;
    let stageH = 140;
    let canvasW = 684;
    let canvasH = 350;

    let phase: DebrisPhase = "idle";
    let leaveStartMs = 0;
    let reassembleStartMs = 0;
    let meshOpacity = 0;
    let rafId = 0;
    let lastTs = performance.now();
    let disposed = false;

    const pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false };
    const dummy = new THREE.Object3D();

    const setDissolvingSafe = (next: boolean) => {
      setDissolving((prev) => (prev === next ? prev : next));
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

    const buildDebrisFromGlyph = () => {
      syncViewportAndCamera();

      const off = document.createElement("canvas");
      off.width = stageW;
      off.height = stageH;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;

      const rootStyle = getComputedStyle(document.documentElement);
      const serifVar = rootStyle.getPropertyValue("--font-editorial-serif").trim();
      const serifFont = [serifVar, '"Crimson Text"', "Georgia", "serif"]
        .filter(Boolean)
        .join(", ");

      const fontSize = Math.min(stageH * 0.88, stageW * 0.36);
      octx.clearRect(0, 0, stageW, stageH);
      octx.fillStyle = "#fff1c9";
      octx.font = `600 ${Math.round(fontSize)}px ${serifFont}`;
      octx.textAlign = "center";
      octx.textBaseline = "middle";
      octx.fillText("404", stageW * 0.5, stageH * 0.54);

      const img = octx.getImageData(0, 0, stageW, stageH).data;
      const step = stageW < 340 ? 4 : 5;
      const nextShards: DebrisShard[] = [];

      for (let py = 0; py < stageH; py += step) {
        for (let px = 0; px < stageW; px += step) {
          const alpha = img[(py * stageW + px) * 4 + 3];
          if (alpha > 105) {
            const ox = px - stageW * 0.5;
            const oy = stageH * 0.5 - py;
            const seed = Math.random();
            const baseScale = 1.65 + Math.pow(Math.random(), 1.6) * 3.1;
            nextShards.push({
              ox,
              oy,
              x: ox,
              y: oy,
              z: 0,
              vx: 0,
              vy: 0,
              vz: 0,
              rx: 0,
              ry: 0,
              rz: 0,
              vrx: (Math.random() - 0.5) * 4.4,
              vry: (Math.random() - 0.5) * 4.4,
              vrz: (Math.random() - 0.5) * 3.4,
              sx: baseScale * (0.78 + Math.random() * 0.65),
              sy: baseScale * (0.68 + Math.random() * 0.55),
              sz: baseScale * (0.55 + Math.random() * 0.55),
              seed: seed * Math.PI * 2,
              reassembleDelay: Math.random() * 480,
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
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(s.rx, s.ry, s.rz);
        dummy.scale.set(s.sx, s.sy, s.sz);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(i, dummy.matrix);
        instancedMesh.setColorAt(i, s.color);
        dustPositions[i * 3] = s.x;
        dustPositions[i * 3 + 1] = s.y;
        dustPositions[i * 3 + 2] = s.z;
      }
      instancedMesh.instanceMatrix.needsUpdate = true;
      if (instancedMesh.instanceColor) {
        instancedMesh.instanceColor.needsUpdate = true;
      }
      scene.add(instancedMesh);

      dustGeo.setAttribute(
        "position",
        new THREE.BufferAttribute(dustPositions, 3),
      );
      if (phase === "idle") {
        renderer?.clear();
      }
    };

    const impulseFracture = () => {
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        const distFromCenter = Math.hypot(s.ox, s.oy) + 18;
        const dirX = s.ox / distFromCenter;
        const dirY = s.oy / distFromCenter;
        const burst = 28 + Math.random() * 88;
        const swirlAngle = s.seed + 0.65;
        s.vx += dirX * burst + Math.cos(swirlAngle) * 24 + (Math.random() - 0.5) * 26;
        s.vy += dirY * burst + Math.sin(swirlAngle) * 20 + (Math.random() - 0.5) * 24;
        s.vz += (Math.random() - 0.42) * 185;
        s.vrx = (Math.random() - 0.5) * 5.2;
        s.vry = (Math.random() - 0.5) * 5.2;
        s.vrz = (Math.random() - 0.5) * 4.0;
      }
    };

    const renderFrame = (now: number) => {
      rafId = 0;
      if (disposed || !renderer || !instancedMesh) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const tSec = now * 0.001;

      if (phase === "lingering" && now - leaveStartMs >= REASSEMBLE_DELAY_MS) {
        phase = "reassembling";
        reassembleStartMs = now;
      }

      if (phase === "scattered" || phase === "lingering") {
        meshOpacity = Math.min(1, meshOpacity + dt * 5.2);
      }

      let maxOffset = 0;
      let totalSpeed = 0;
      const drag = phase === "lingering" ? Math.exp(-1.15 * dt) : Math.exp(-0.92 * dt);

      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];

        if (phase === "scattered" || phase === "lingering") {
          // Subtle zero-gravity micro-drift and vacuum inertia.
          const driftMag = phase === "scattered" ? 13 : 5.5;
          s.vx += Math.cos(s.seed + tSec * 0.55) * driftMag * dt;
          s.vy += Math.sin(s.seed * 1.3 + tSec * 0.48) * driftMag * dt;
          s.vz += Math.cos(s.seed * 0.8 + tSec * 0.35) * 9 * dt;

          // Physical 3D wake impulse when cursor sweeps through suspended debris.
          if (phase === "scattered" && pointer.active) {
            const dx = s.x - pointer.x;
            const dy = s.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1 && dist < 118) {
              const falloff = 1 - dist / 118;
              const push = falloff * falloff * 260;
              s.vx += ((dx / dist) * push + pointer.vx * 0.14) * dt;
              s.vy += ((dy / dist) * push + pointer.vy * 0.14) * dt;
              s.vz += (Math.sin(s.seed + tSec * 3) * 140 * falloff) * dt;
              s.vrx += (Math.random() - 0.5) * 4.5 * falloff * dt;
              s.vry += (Math.random() - 0.5) * 4.5 * falloff * dt;
            }
          }

          s.vx *= drag;
          s.vy *= drag;
          s.vz *= drag;

          // Soft boundary tether so debris stays gracefully framed near the 404 zone.
          const distO = Math.hypot(s.x - s.ox, s.y - s.oy);
          if (distO > 155) {
            const pull = (distO - 155) * 0.55 * dt;
            s.vx -= ((s.x - s.ox) / distO) * pull;
            s.vy -= ((s.y - s.oy) / distO) * pull;
          }
          if (Math.abs(s.z) > 170) {
            s.vz -= Math.sign(s.z) * (Math.abs(s.z) - 170) * 1.1 * dt;
          }

          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.z += s.vz * dt;
          s.rx += s.vrx * dt;
          s.ry += s.vry * dt;
          s.rz += s.vrz * dt;
        } else if (phase === "reassembling") {
          const elapsed = now - reassembleStartMs - s.reassembleDelay;
          if (elapsed < 0) {
            // Trailing fragments keep gently drifting until their gravitational pull begins.
            s.vx *= Math.exp(-1.2 * dt);
            s.vy *= Math.exp(-1.2 * dt);
            s.vz *= Math.exp(-1.2 * dt);
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.z += s.vz * dt;
            s.rx += s.vrx * dt * 0.7;
            s.ry += s.vry * dt * 0.7;
            s.rz += s.vrz * dt * 0.7;
          } else {
            const ramp = Math.min(1, elapsed / 720);
            const spring = 5.2 + ramp * 13.5;
            const damp = Math.exp(-(4.6 + ramp * 3.8) * dt);
            const dx = s.ox - s.x;
            const dy = s.oy - s.y;
            const dz = -s.z;

            // Slight curved orbital arc while pulling back into the letterform.
            const arc = (1 - ramp) * 1.4;
            s.vx = s.vx * damp + (dx * spring - dy * arc) * dt;
            s.vy = s.vy * damp + (dy * spring + dx * arc) * dt;
            s.vz = s.vz * damp + dz * spring * dt;

            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.z += s.vz * dt;

            const rotDamp = Math.exp(-6.5 * dt);
            s.rx *= rotDamp;
            s.ry *= rotDamp;
            s.rz *= rotDamp;
          }
        }

        const offDist = Math.hypot(s.x - s.ox, s.y - s.oy, s.z * 0.5);
        if (offDist > maxOffset) maxOffset = offDist;
        totalSpeed += Math.hypot(s.vx, s.vy, s.vz);

        // Scale shrinks subtly right at rest so cross-fade to crisp serif 404 is seamless.
        const travelFactor = Math.min(1, offDist / 18);
        const scalePulse = 0.72 + 0.34 * travelFactor;
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(s.rx, s.ry, s.rz);
        dummy.scale.set(s.sx * scalePulse, s.sy * scalePulse, s.sz * scalePulse);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(i, dummy.matrix);

        dustPositions[i * 3] = s.x + Math.cos(s.seed + tSec * 1.4) * 5;
        dustPositions[i * 3 + 1] = s.y + Math.sin(s.seed + tSec * 1.2) * 5;
        dustPositions[i * 3 + 2] = s.z - 6;
      }

      instancedMesh.instanceMatrix.needsUpdate = true;
      const dustPosAttr = dustGeo.getAttribute("position");
      if (dustPosAttr) {
        dustPosAttr.needsUpdate = true;
      }

      if (phase === "reassembling") {
        const avgSpeed = shards.length ? totalSpeed / shards.length : 0;
        if (maxOffset < 7.5 && avgSpeed < 18) {
          setDissolvingSafe(false);
          meshOpacity = Math.max(0, meshOpacity - dt * 4.4);
          if (meshOpacity <= 0.01) {
            phase = "idle";
            for (let i = 0; i < shards.length; i++) {
              const s = shards[i];
              s.x = s.ox;
              s.y = s.oy;
              s.z = 0;
              s.vx = 0;
              s.vy = 0;
              s.vz = 0;
              s.rx = 0;
              s.ry = 0;
              s.rz = 0;
            }
            renderer.clear();
            return;
          }
        }
      }

      debrisMat.opacity = meshOpacity;
      dustMat.opacity = meshOpacity * (phase === "reassembling" ? 0.28 : 0.52);

      renderer.render(scene, camera);

      pointer.vx *= 0.82;
      pointer.vy *= 0.82;

      if (phase !== "idle") {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const wake = () => {
      if (disposed || rafId !== 0) return;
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

    buildDebrisFromGlyph();
    if ("fonts" in document) {
      document.fonts.ready.then(() => {
        if (!disposed && phase === "idle") buildDebrisFromGlyph();
      });
    }

    const ro = new ResizeObserver(() => {
      if (phase === "idle") {
        buildDebrisFromGlyph();
      } else {
        syncViewportAndCamera();
      }
    });
    ro.observe(stage);

    const onEnter = (event: PointerEvent) => {
      if (!shards.length) buildDebrisFromGlyph();
      const pt = mapClientToWorld(event.clientX, event.clientY);
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.active = true;
      const wasIdle = phase === "idle";
      phase = "scattered";
      setDissolvingSafe(true);
      if (wasIdle) {
        meshOpacity = 1;
        impulseFracture();
      }
      wake();
    };

    const onMove = (event: PointerEvent) => {
      if (!shards.length) buildDebrisFromGlyph();
      const pt = mapClientToWorld(event.clientX, event.clientY);
      if (pointer.active) {
        pointer.vx = Math.max(-420, Math.min(420, (pt.x - pointer.x) * 30));
        pointer.vy = Math.max(-420, Math.min(420, (pt.y - pointer.y) * 30));
      }
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.active = true;
      if (phase !== "scattered") {
        const wasIdle = phase === "idle";
        phase = "scattered";
        setDissolvingSafe(true);
        if (wasIdle) {
          meshOpacity = 1;
          impulseFracture();
        }
      }
      wake();
    };

    const onLeave = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
      if (phase === "scattered") {
        phase = "lingering";
        leaveStartMs = performance.now();
        wake();
      }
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
      if (instancedMesh) {
        scene.remove(instancedMesh);
        instancedMesh.dispose();
      }
      debrisGeo.dispose();
      debrisMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer?.dispose();
    };
  }, [paused, reducedMotion]);

  return (
    <div className="not-found-wrap">
      <section className="not-found-open" aria-labelledby="not-found-heading">
        <div
          ref={stageRef}
          className={
            dissolving && !paused && !reducedMotion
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
