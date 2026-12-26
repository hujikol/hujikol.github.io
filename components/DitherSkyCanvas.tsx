"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useSky } from "./SkyContext";

const BASE_DITHER_WIDTH = 560;
const INITIAL_SCENE_TIME = 4.2;
const PLANE_CYCLE_SECONDS = 54;
const METEOR_PERIOD_SECONDS = 10;
const METEOR_DURATION_SECONDS = 0.85;
const METEOR_PHASE_OFFSET = 7.0;
const TRAIL_POINTS = 28;

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uAspect;
  uniform vec2 uPointer;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
      value += amp * noise(p);
      p = p * 2.04 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return value;
  }

  void main() {
    vec2 uv = vUv;
    vec2 parallax = uPointer * 0.01;

    // Deep cobalt zenith blending through royal azure into warm horizon light.
    vec3 zenith = vec3(0.07, 0.25, 0.68);
    vec3 midSky = vec3(0.16, 0.48, 0.85);
    vec3 horizon = vec3(0.64, 0.83, 0.96);
    vec3 sky = mix(horizon, midSky, smoothstep(0.02, 0.42, uv.y));
    sky = mix(sky, zenith, smoothstep(0.36, 0.98, uv.y));

    // Sunlit glow sitting near the bottom center horizon.
    vec2 sunPos = vec2(0.5 + parallax.x * 0.4, 0.01);
    vec2 sunDelta = (uv - sunPos) * vec2(uAspect * 0.62, 1.5);
    float sunGlow = exp(-dot(sunDelta, sunDelta) * 5.8);
    sky = mix(sky, vec3(0.99, 0.92, 0.72), sunGlow * 0.72);

    // Subtle painterly vertical brush grain in upper sky.
    float brush = fbm(vec2(uv.x * uAspect * 5.2 + uTime * 0.005, uv.y * 2.6));
    sky += (brush - 0.5) * 0.04 * smoothstep(0.2, 0.95, uv.y);

    // Fine distant diagonal cirrus streaks high in the upper corners.
    vec2 cUvL = vec2(uv.x * uAspect + uTime * 0.008 + parallax.x, uv.y);
    float streakMaskL = smoothstep(0.62, 0.92, uv.y) * (1.0 - smoothstep(0.06, 0.78, uv.x));
    float cirrusL = fbm(vec2(cUvL.x * 4.2 + cUvL.y * 5.8, cUvL.y * 13.0 - cUvL.x * 5.0));
    float cirrusAlphaL = smoothstep(0.59, 0.79, cirrusL) * streakMaskL * 0.38;

    vec2 cUvR = vec2(uv.x * uAspect - uTime * 0.007 + parallax.x, uv.y);
    float streakMaskR = smoothstep(0.60, 0.92, uv.y) * smoothstep(0.24, 0.96, uv.x);
    float cirrusR = fbm(vec2(cUvR.x * 4.2 - cUvR.y * 5.8, cUvR.y * 13.0 + cUvR.x * 5.0));
    float cirrusAlphaR = smoothstep(0.60, 0.80, cirrusR) * streakMaskR * 0.38;

    float cirrusAlpha = clamp(cirrusAlphaL + cirrusAlphaR, 0.0, 0.45);
    sky = mix(sky, vec3(0.86, 0.93, 0.99), cirrusAlpha);

    // Distant smaller billowing cumulus cloud banks along the lower horizon.
    float driftSlow = uTime * 0.011;
    vec2 pL = vec2((uv.x + 0.02) * uAspect + driftSlow + parallax.x * 1.2, uv.y + parallax.y * 0.3);
    float billowL = fbm(pL * vec2(4.4, 5.8) + vec2(0.0, 1.3));
    float envelopeL =
      (1.0 - smoothstep(0.02, 0.44, uv.x)) * 0.24 +
      (1.0 - smoothstep(0.0, 0.14, uv.x)) * 0.08 +
      0.03;
    float edgeL = envelopeL + (billowL - 0.46) * 0.21;
    float maskL = 1.0 - smoothstep(edgeL - 0.018, edgeL + 0.014, uv.y);

    vec2 pR = vec2((uv.x - 1.0) * uAspect + driftSlow * 0.85 + parallax.x * 1.2, uv.y + parallax.y * 0.3);
    float billowR = fbm(pR * vec2(4.4, 5.8) + vec2(7.1, 2.4));
    float envelopeR =
      smoothstep(0.54, 0.98, uv.x) * 0.26 +
      smoothstep(0.84, 1.0, uv.x) * 0.08 +
      0.03;
    float edgeR = envelopeR + (billowR - 0.46) * 0.21;
    float maskR = 1.0 - smoothstep(edgeR - 0.018, edgeR + 0.014, uv.y);

    float lowEdge = 0.095 + (billowL - 0.5) * 0.07;
    float lowBand = 1.0 - smoothstep(0.015, max(lowEdge, 0.03), uv.y);
    float cloudMask = clamp(max(max(maskL, maskR), lowBand), 0.0, 1.0);

    float litL = smoothstep(0.01, 0.15, uv.y + (billowL - 0.5) * 0.16);
    float litR = smoothstep(0.01, 0.15, uv.y + (billowR - 0.5) * 0.16);
    float cloudLit = mix(litL, litR, smoothstep(0.3, 0.7, uv.x));
    float highlightRim = smoothstep(0.32, 0.90, cloudLit + sunGlow * 0.22);

    vec3 cloudShadow = vec3(0.45, 0.61, 0.84);
    vec3 cloudMid = vec3(0.83, 0.88, 0.95);
    vec3 cloudSun = vec3(0.99, 0.96, 0.86);
    vec3 cloudColor = mix(cloudShadow, cloudMid, smoothstep(0.08, 0.52, highlightRim));
    cloudColor = mix(cloudColor, cloudSun, smoothstep(0.48, 0.9, highlightRim));

    // Distant horizon haze blends the bottom seam.
    cloudColor = mix(cloudColor, vec3(0.99, 0.93, 0.79), (1.0 - smoothstep(0.0, 0.09, uv.y)) * sunGlow * 0.65);

    vec3 color = mix(sky, cloudColor, cloudMask);
    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

const BAYER_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tDiffuse;
  uniform vec2 uResolution;

  float bayer4x4(vec2 coord) {
    int x = int(mod(coord.x, 4.0));
    int y = int(mod(coord.y, 4.0));
    int idx = x + y * 4;
    if (idx == 0) return 0.0 / 16.0;
    if (idx == 1) return 8.0 / 16.0;
    if (idx == 2) return 2.0 / 16.0;
    if (idx == 3) return 10.0 / 16.0;
    if (idx == 4) return 12.0 / 16.0;
    if (idx == 5) return 4.0 / 16.0;
    if (idx == 6) return 14.0 / 16.0;
    if (idx == 7) return 6.0 / 16.0;
    if (idx == 8) return 3.0 / 16.0;
    if (idx == 9) return 11.0 / 16.0;
    if (idx == 10) return 1.0 / 16.0;
    if (idx == 11) return 9.0 / 16.0;
    if (idx == 12) return 15.0 / 16.0;
    if (idx == 13) return 7.0 / 16.0;
    if (idx == 14) return 13.0 / 16.0;
    return 5.0 / 16.0;
  }

  void main() {
    vec4 tex = texture2D(tDiffuse, vUv);
    vec2 pixel = floor(vUv * uResolution);
    float threshold = bayer4x4(pixel) - 0.5;
    float levels = 5.0;
    float stepSize = 1.0 / (levels - 1.0);
    float spread = stepSize * 0.85;
    vec3 dithered = clamp(tex.rgb + threshold * spread, 0.0, 1.0);
    vec3 quantized = floor(dithered * (levels - 1.0) + 0.5) / (levels - 1.0);
    gl_FragColor = vec4(quantized, 1.0);
  }
`;

interface BirdSpec {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  baseY: number;
  speed: number;
  offset: number;
  flapFreq: number;
  flapPhase: number;
  ampY: number;
  scale: number;
}

function createWingGeometry(side: -1 | 1): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    0, 0.004, 0,
    side * 0.022, 0.012, 0,
    side * 0.044, -0.004, 0,
    0, -0.004, 0,
    side * 0.02, 0.003, 0,
    side * 0.044, -0.004, 0,
  ]);
  geo.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  return geo;
}

function createPlaneGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  // Compact right-facing high-altitude jet silhouette.
  const vertices = new Float32Array([
    -0.026, 0.0, 0, 0.032, 0.0, 0, 0.024, 0.007, 0,
    -0.026, 0.0, 0, 0.024, 0.007, 0, -0.024, 0.006, 0,
    -0.002, 0.004, 0, 0.01, 0.004, 0, -0.014, 0.022, 0,
    -0.002, -0.001, 0, 0.009, -0.001, 0, -0.014, -0.018, 0,
    -0.026, 0.003, 0, -0.018, 0.003, 0, -0.029, 0.016, 0,
  ]);
  geo.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  return geo;
}

function createMeteorGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  // Tapered streak oriented along +X (head at origin, tail trailing to -X).
  const vertices = new Float32Array([
    0.0, 0.0042, 0, 0.008, 0.0, 0, 0.0, -0.0042, 0,
    -0.20, 0.0, 0, 0.0, 0.0032, 0, 0.0, -0.0032, 0,
  ]);
  const colors = new Float32Array([
    1.0, 0.99, 0.92, 1.0, 1.0, 0.98, 1.0, 0.97, 0.85,
    0.16, 0.45, 0.85, 1.0, 0.94, 0.72, 1.0, 0.9, 0.65,
  ]);
  geo.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

function computePlanePosition(t: number, aspect: number): { x: number; y: number; visible: boolean } {
  const progress = ((t + 8.0) % PLANE_CYCLE_SECONDS) / PLANE_CYCLE_SECONDS;
  const span = aspect + 0.9;
  const x = -span + progress * (span * 2.0);
  const y = 0.56 + progress * 0.20;
  return { x, y, visible: progress > 0.02 && progress < 0.94 };
}

function computeMeteorState(t: number, aspect: number) {
  const cycle = (t + METEOR_PHASE_OFFSET) % METEOR_PERIOD_SECONDS;
  if (cycle > METEOR_DURATION_SECONDS) {
    return { active: false, progress: 0, x: 0, y: 0 };
  }
  const p = cycle / METEOR_DURATION_SECONDS;
  const startX = aspect * 0.55;
  const endX = -aspect * 0.68;
  const startY = 0.94;
  const endY = 0.52;
  return {
    active: true,
    progress: p,
    x: startX + (endX - startX) * p,
    y: startY + (endY - startY) * p,
  };
}

export function DitherSkyCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { paused, reducedMotion, setCue, setWebglFailed } = useSky();
  const motionRef = useRef({ paused, reducedMotion });

  useEffect(() => {
    motionRef.current = { paused, reducedMotion };
  }, [paused, reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: "low-power",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setPixelRatio(1);
    renderer.domElement.className = "sky-canvas";
    renderer.domElement.setAttribute("aria-hidden", "true");
    container.appendChild(renderer.domElement);

    const disposables: Array<{ dispose: () => void }> = [];
    const width0 = Math.max(container.clientWidth || 1, 1);
    const height0 = Math.max(container.clientHeight || 1, 1);
    const aspect0 = width0 / height0;

    const getTargetSize = (w: number, h: number) => {
      const targetW = Math.max(240, Math.min(BASE_DITHER_WIDTH, Math.round(w * 0.45) || BASE_DITHER_WIDTH));
      const targetH = Math.max(160, Math.round(targetW * (h / Math.max(w, 1))));
      return { targetW, targetH };
    };

    const { targetW: initTW, targetH: initTH } = getTargetSize(width0, height0);
    const renderTarget = new THREE.WebGLRenderTarget(initTW, initTH, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    disposables.push(renderTarget);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-aspect0, aspect0, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const skyUniforms = {
      uTime: { value: INITIAL_SCENE_TIME },
      uAspect: { value: aspect0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    };

    const skyGeo = new THREE.PlaneGeometry(2, 2);
    const skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      uniforms: skyUniforms,
      depthWrite: false,
      depthTest: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    skyMesh.position.z = -1;
    skyMesh.frustumCulled = false;
    scene.add(skyMesh);
    disposables.push(skyGeo, skyMat);

    const leftWingGeo = createWingGeometry(-1);
    const rightWingGeo = createWingGeometry(1);
    const birdMat = new THREE.MeshBasicMaterial({
      color: 0x223868,
      side: THREE.DoubleSide,
      depthTest: false,
    });
    disposables.push(leftWingGeo, rightWingGeo, birdMat);

    const birdConfigs = [
      { baseY: 0.34, speed: 0.072, offset: 0.15, flapFreq: 6.2, flapPhase: 0.0, ampY: 0.018, scale: 0.52 },
      { baseY: 0.39, speed: 0.066, offset: 0.21, flapFreq: 5.8, flapPhase: 1.4, ampY: 0.016, scale: 0.44 },
      { baseY: 0.30, speed: 0.078, offset: 0.28, flapFreq: 6.6, flapPhase: 2.7, ampY: 0.015, scale: 0.38 },
      { baseY: 0.46, speed: 0.06, offset: 0.74, flapFreq: 5.1, flapPhase: 0.9, ampY: 0.014, scale: 0.34 },
    ];

    const birds: BirdSpec[] = birdConfigs.map((cfg) => {
      const group = new THREE.Group();
      const leftWing = new THREE.Mesh(leftWingGeo, birdMat);
      const rightWing = new THREE.Mesh(rightWingGeo, birdMat);
      group.add(leftWing, rightWing);
      group.scale.setScalar(cfg.scale);
      scene.add(group);
      return { ...cfg, group, leftWing, rightWing };
    });

    const planeGeo = createPlaneGeometry();
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0xf7f9ff,
      side: THREE.DoubleSide,
      depthTest: false,
    });
    const planeMesh = new THREE.Mesh(planeGeo, planeMat);
    planeMesh.rotation.z = 0.06;
    planeMesh.scale.setScalar(0.5);
    scene.add(planeMesh);
    disposables.push(planeGeo, planeMat);

    const trailPositions = new Float32Array(TRAIL_POINTS * 3);
    const trailColors = new Float32Array(TRAIL_POINTS * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute("position", new THREE.BufferAttribute(trailPositions, 3));
    trailGeo.setAttribute("color", new THREE.BufferAttribute(trailColors, 3));
    const trailMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.5,
      depthTest: false,
    });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    scene.add(trailLine);
    disposables.push(trailGeo, trailMat);

    const meteorGeo = createMeteorGeometry();
    const meteorMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthTest: false,
    });
    const meteorMesh = new THREE.Mesh(meteorGeo, meteorMat);
    meteorMesh.rotation.z = Math.atan2(0.52 - 0.94, -aspect0 * 1.23);
    meteorMesh.visible = false;
    scene.add(meteorMesh);
    disposables.push(meteorGeo, meteorMat);

    const postScene = new THREE.Scene();
    const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const postUniforms = {
      tDiffuse: { value: renderTarget.texture },
      uResolution: { value: new THREE.Vector2(initTW, initTH) },
    };
    const postGeo = new THREE.PlaneGeometry(2, 2);
    const postMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: BAYER_FRAGMENT_SHADER,
      uniforms: postUniforms,
      depthWrite: false,
      depthTest: false,
    });
    const postMesh = new THREE.Mesh(postGeo, postMat);
    postScene.add(postMesh);
    disposables.push(postGeo, postMat);

    let currentAspect = aspect0;
    let sceneTime = INITIAL_SCENE_TIME;
    let lastCueUpdate = -1;
    let lastCue = "";
    let contextLost = false;
    const pointerTarget = new THREE.Vector2(0, 0);
    const pointerCurrent = new THREE.Vector2(0, 0);

    const timer = new THREE.Timer();
    timer.connect(document);

    const resize = (w: number, h: number) => {
      const safeW = Math.max(w, 1);
      const safeH = Math.max(h, 1);
      currentAspect = safeW / safeH;
      camera.left = -currentAspect;
      camera.right = currentAspect;
      camera.top = 1;
      camera.bottom = -1;
      camera.updateProjectionMatrix();

      skyUniforms.uAspect.value = currentAspect;
      const { targetW, targetH } = getTargetSize(safeW, safeH);
      renderTarget.setSize(targetW, targetH);
      postUniforms.uResolution.value.set(targetW, targetH);
      renderer.setSize(safeW, safeH, false);
    };

    const updateScene = (t: number) => {
      skyUniforms.uTime.value = t;
      pointerCurrent.lerp(pointerTarget, 0.04);
      skyUniforms.uPointer.value.copy(pointerCurrent);

      let birdInView = false;
      for (const bird of birds) {
        const span = currentAspect + 0.35;
        const progress = (t * bird.speed * 0.45 + bird.offset) % 1;
        const x = -span + progress * (span * 2.0);
        const y = bird.baseY + Math.sin(t * 0.65 + bird.flapPhase) * bird.ampY;
        const flap = Math.sin(t * bird.flapFreq + bird.flapPhase) * 0.58;
        bird.group.position.set(x, y, 0);
        bird.leftWing.rotation.z = -flap;
        bird.rightWing.rotation.z = flap;
        if (Math.abs(x) < currentAspect * 0.85) {
          birdInView = true;
        }
      }

      const plane = computePlanePosition(t, currentAspect);
      planeMesh.visible = plane.visible;
      trailLine.visible = plane.visible;
      if (plane.visible) {
        planeMesh.position.set(plane.x, plane.y, 0);
        const posAttr = trailGeo.getAttribute("position") as THREE.BufferAttribute;
        const colAttr = trailGeo.getAttribute("color") as THREE.BufferAttribute;
        for (let i = 0; i < TRAIL_POINTS; i++) {
          const back = (i / (TRAIL_POINTS - 1)) * 0.46;
          const fade = 1.0 - i / (TRAIL_POINTS - 1);
          posAttr.setXYZ(i, plane.x - 0.015 - back, plane.y - back * 0.055, -0.05);
          colAttr.setXYZ(
            i,
            0.22 + 0.76 * fade,
            0.52 + 0.46 * fade,
            0.86 + 0.13 * fade,
          );
        }
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
      }

      const meteor = computeMeteorState(t, currentAspect);
      meteorMesh.visible = meteor.active;
      if (meteor.active) {
        meteorMesh.position.set(meteor.x, meteor.y, 0.05);
        meteorMat.opacity = Math.sin(meteor.progress * Math.PI);
        const dx = -currentAspect * 1.23;
        const dy = 0.52 - 0.94;
        meteorMesh.rotation.z = Math.atan2(dy, dx);
      }

      if (Math.abs(t - lastCueUpdate) > 0.9) {
        lastCueUpdate = t;
        const nextCue = meteor.active
          ? "Meteor streak"
          : plane.visible && Math.abs(plane.x) < currentAspect * 0.9
            ? "Distant plane"
            : birdInView
              ? "Birds passing"
              : "Cumulus drift";
        if (nextCue !== lastCue) {
          lastCue = nextCue;
          setCue(nextCue);
        }
      }
    };

    const renderFrame = () => {
      if (contextLost) return;
      renderer.setRenderTarget(renderTarget);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);
    };

    const shouldRun = () =>
      !document.hidden &&
      !contextLost &&
      !motionRef.current.paused &&
      !motionRef.current.reducedMotion;

    const animate = (timestamp: number) => {
      timer.update(timestamp);
      const dt = Math.min(timer.getDelta(), 0.05);
      sceneTime += dt;
      updateScene(sceneTime);
      renderFrame();
    };

    const syncLoop = () => {
      if (shouldRun()) {
        renderer.setAnimationLoop(animate);
      } else {
        renderer.setAnimationLoop(null);
      }
    };

    resize(width0, height0);
    updateScene(sceneTime);
    renderFrame();
    syncLoop();

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      resize(rect.width, rect.height);
      renderFrame();
    });
    ro.observe(container);

    const onVisibility = () => syncLoop();
    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerTarget.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
    };
    const onContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      setWebglFailed(true);
      syncLoop();
    };
    const onContextRestored = () => {
      contextLost = false;
      setWebglFailed(false);
      renderFrame();
      syncLoop();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionPrefChange = () => syncLoop();
    mq.addEventListener("change", onMotionPrefChange);

    // Expose a minimal sync hook so pause/play toggles stop/resume immediately.
    const onPauseSync = () => syncLoop();
    window.addEventListener("sky-motion-sync", onPauseSync);

    return () => {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
      mq.removeEventListener("change", onMotionPrefChange);
      window.removeEventListener("sky-motion-sync", onPauseSync);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      timer.dispose();
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [setCue, setWebglFailed]);

  useEffect(() => {
    window.dispatchEvent(new Event("sky-motion-sync"));
  }, [paused, reducedMotion]);

  return <div ref={containerRef} className="sky-backdrop" aria-hidden="true" />;
}
