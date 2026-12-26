"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { resolveAuroraMode } from "@/lib/sky-easter-egg";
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
  uniform float uScroll;
  uniform float uScrollPages;
  uniform float uAurora;
  uniform vec2 uWanderPan;
  uniform float uCloudSea;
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
      p = p * 2.05 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return value;
  }

  // Painted cauliflower contour density for a single sculpted cumulus cluster.
  float cumulusCluster(vec2 p, vec2 center, float size, float seed, float time) {
    vec2 q = (p - center) / max(size, 0.001);
    if (abs(q.x) > 2.2 || abs(q.y) > 1.7) return 0.0;

    float d = 0.0;
    vec2 l0 = q - vec2(-0.52, -0.08);
    vec2 l1 = q - vec2(0.0, 0.24 + (hash21(vec2(seed, 1.1)) - 0.5) * 0.22);
    vec2 l2 = q - vec2(0.48, -0.05 + (hash21(vec2(seed, 2.3)) - 0.5) * 0.2);
    vec2 l3 = q - vec2(-0.22 + (hash21(vec2(seed, 3.7)) - 0.5) * 0.2, 0.05);
    vec2 l4 = q - vec2(0.24, 0.14);

    float b0 = 0.88 - length(l0 * vec2(0.88, 1.35));
    float b1 = 0.96 - length(l1 * vec2(0.85, 1.18));
    float b2 = 0.86 - length(l2 * vec2(0.85, 1.32));
    float b3 = 0.92 - length(l3 * vec2(0.75, 1.15));
    float b4 = 0.84 - length(l4 * vec2(0.92, 1.25));
    d = max(max(max(b0, b1), max(b2, b3)), b4);

    float baseCut = smoothstep(-0.34, -0.10, q.y);
    d *= mix(0.28, 1.0, baseCut);

    float tex = fbm(q * vec2(3.6, 3.9) + vec2(seed * 7.3 + time * 0.014, seed * 3.1));
    float micro = fbm(q * vec2(8.5, 8.8) + vec2(seed * 13.7, -time * 0.01));
    return d + (tex - 0.48) * 0.58 + (micro - 0.5) * 0.20;
  }

  // Shades density using directional sun-offset sampling for crisp anime contours.
  vec4 shadeAnimeCloud(float density, float litDensity, float verticalBias, vec3 sunColor, vec3 midColor, vec3 shadowColor, vec3 deepColor) {
    float alpha = smoothstep(0.45, 0.515, density);
    if (alpha <= 0.001) return vec4(0.0);

    float relief = clamp((density - litDensity) * 4.4 + 0.5, 0.0, 1.0);
    float rimLight = smoothstep(0.42, 0.72, relief + verticalBias * 0.36);
    float deepCrevice = 1.0 - smoothstep(0.18, 0.46, relief + verticalBias * 0.22);
    float edgeHighlight = smoothstep(0.46, 0.58, density) * (1.0 - smoothstep(0.58, 0.74, density)) * smoothstep(0.35, 0.85, verticalBias + 0.4);

    vec3 col = mix(shadowColor, midColor, smoothstep(0.22, 0.54, rimLight));
    col = mix(col, sunColor, smoothstep(0.54, 0.80, rimLight));
    col = mix(col, deepColor, deepCrevice * 0.62);
    col = mix(col, sunColor, edgeHighlight * 0.42);
    return vec4(col, alpha);
  }

  // World-space 2D tiled cloud spawning anchored strictly to vertical altitude.
  vec4 anchoredCloudLayer(
    vec2 worldP,
    float time,
    float cellW,
    float cellH,
    float baseSize,
    float minWorldY,
    float maxWorldY,
    float spawnThreshold,
    float seedBase,
    float densityScale,
    vec3 sunColor,
    vec3 midColor,
    vec3 shadowColor,
    vec3 deepColor
  ) {
    float baseCellX = floor(worldP.x / cellW);
    float baseCellY = floor(worldP.y / cellH);
    vec2 sunDir = normalize(vec2(0.45, 0.88));
    vec4 accum = vec4(0.0);

    for (int ky = -1; ky <= 1; ky++) {
      for (int kx = -1; kx <= 1; kx++) {
        float ci = baseCellX + float(kx);
        float cj = baseCellY + float(ky);
        float exists = hash21(vec2(ci * 1.17 + seedBase, cj * 2.31 + seedBase * 1.93));
        if (exists < spawnThreshold) continue;

        float seed = ci * 17.3 + cj * 43.7 + seedBase * 31.1;
        float cx = (ci + 0.18 + 0.64 * hash21(vec2(seed, 0.5))) * cellW;
        float cy = (cj + 0.18 + 0.64 * hash21(vec2(seed, 1.7))) * cellH;
        if (cy > maxWorldY + 0.05 || cy < minWorldY) continue;

        float topFade = 1.0 - smoothstep(maxWorldY - 0.16, maxWorldY + 0.04, cy);
        if (topFade <= 0.01) continue;

        float sz = baseSize * (0.68 + 0.62 * hash21(vec2(seed, 3.3)));
        float d = cumulusCluster(worldP, vec2(cx, cy), sz, seed, time);
        if (d > 0.44) {
          float dLit = cumulusCluster(worldP + sunDir * (sz * 0.16), vec2(cx, cy), sz, seed, time);
          float vBias = clamp((worldP.y - cy) / max(sz * 0.65, 0.001) + 0.15, -0.5, 1.0);
          vec4 c = shadeAnimeCloud(d, dLit, vBias, sunColor, midColor, shadowColor, deepColor);
          c.a *= densityScale * topFade;
          accum.rgb = mix(accum.rgb, c.rgb, c.a);
          accum.a = max(accum.a, c.a);
        }
      }
    }
    return accum;
  }

  // Sweeping asymmetric bottom horizon echoing a planetary stratosphere limb.
  float limbHeight(float x, float time) {
    float dxL = (x - 0.14) * 3.1;
    float leftCrest = 0.165 * exp(-(dxL * dxL));
    float dxS = (x - 0.30) * 4.5;
    float leftShoulder = 0.055 * exp(-(dxS * dxS));
    float earthArc = 0.115 + 0.038 * sin(clamp(x, 0.0, 1.0) * 3.14159);
    float dxR = (x - 0.86) * 3.6;
    float rightSwell = 0.042 * exp(-(dxR * dxR));
    float ridgeNoise = (fbm(vec2(x * 3.6 + time * 0.022, 1.7 + sin(time * 0.03) * 0.15)) - 0.45) * 0.115
      + (fbm(vec2(x * 8.4 - time * 0.03, 4.1)) - 0.5) * 0.042;
    return earthArc + leftCrest + leftShoulder + rightSwell + ridgeNoise;
  }

  // Crisp multi-layer outer-space starfield with subtle twinkle.
  vec3 starfieldLayer(vec2 sUv, float time, float heroDamp) {
    vec3 stars = vec3(0.0);
    vec2 g1 = sUv * 64.0;
    vec2 c1 = floor(g1);
    vec2 f1 = fract(g1);
    float s1 = hash21(c1);
    if (s1 > 0.86) {
      vec2 pos1 = vec2(0.18 + 0.64 * hash21(c1 + 3.1), 0.18 + 0.64 * hash21(c1 + 7.7));
      float d1 = length(f1 - pos1);
      float tw1 = 0.70 + 0.30 * sin(time * (1.2 + s1 * 2.0) + s1 * 62.8);
      float core1 = smoothstep(0.18, 0.03, d1) * tw1;
      float t1 = hash21(c1 + 17.3);
      vec3 col1 = mix(vec3(0.76, 0.87, 1.0), vec3(1.0, 0.96, 0.84), smoothstep(0.55, 0.95, t1));
      stars += col1 * core1 * 0.72;
    }

    vec2 g2 = sUv * 22.0;
    vec2 c2 = floor(g2);
    vec2 f2 = fract(g2);
    float s2 = hash21(c2 + 41.7);
    if (s2 > 0.93) {
      vec2 pos2 = vec2(0.20 + 0.60 * hash21(c2 + 12.5), 0.20 + 0.60 * hash21(c2 + 23.9));
      float d2 = length(f2 - pos2);
      float tw2 = 0.76 + 0.24 * sin(time * (0.9 + s2 * 1.4) + s2 * 45.2);
      float core2 = (smoothstep(0.10, 0.015, d2) + smoothstep(0.20, 0.03, d2) * 0.16) * tw2;
      float t2 = hash21(c2 + 53.1);
      vec3 col2 = mix(vec3(0.84, 0.93, 1.0), vec3(1.0, 0.95, 0.80), smoothstep(0.65, 1.0, t2));
      stars += col2 * core2 * 0.92 * heroDamp;
    }
    return stars;
  }

  // Flowing vertical polar aurora curtain launched directly from the stratosphere limb.
  vec3 auroraCurtain(vec2 p, float baseH, float amp, float freq, float phase, float decay, float time) {
    float wave = sin(p.x * freq + phase + time * 0.16) * amp
      + (fbm(vec2(p.x * 2.1 + phase * 0.4 - time * 0.04, baseH * 5.0)) - 0.5) * 0.065;
    float dy = p.y - (baseH + wave);
    if (dy < -0.04 || dy > 0.68) return vec3(0.0);

    float lowerEdge = smoothstep(-0.032, 0.018, dy);
    float upperFade = exp(-max(dy, 0.0) * decay) * (1.0 - smoothstep(0.30, 0.58, dy));
    float rays = 0.48 + 0.52 * sin(p.x * 16.0 + fbm(vec2(p.x * 3.4 + time * 0.06, dy * 1.4 + phase)) * 6.8 + time * 0.48);
    float shimmer = 0.68 + 0.32 * noise(vec2(p.x * 20.0 - time * 0.07 + phase * 3.0, p.y * 2.2));
    float band = lowerEdge * upperFade * rays * shimmer;

    vec3 emerald = vec3(0.20, 0.94, 0.68);
    vec3 cyan = vec3(0.14, 0.78, 0.92);
    vec3 violet = vec3(0.48, 0.32, 0.92);
    vec3 grad = mix(emerald, cyan, smoothstep(0.02, 0.14, dy));
    grad = mix(grad, violet, smoothstep(0.12, 0.30, dy));
    return grad * band;
  }

  vec3 auroraLimbLayer(float uvX, float limbY, float limbH, float time) {
    float dxA = (uvX - 0.16) * 2.9;
    float leftBoost = 1.0 + 0.78 * exp(-(dxA * dxA));
    vec2 p = vec2(uvX, limbY);
    vec3 c0 = auroraCurtain(p, limbH - 0.018, 0.024, 5.8, 0.2, 8.8 / leftBoost, time);
    vec3 c1 = auroraCurtain(p, limbH + 0.016, 0.028, 7.6, 2.1, 7.2 / leftBoost, time * 1.08);
    vec3 c2 = auroraCurtain(p, limbH + 0.044, 0.022, 9.4, 4.3, 9.6 / leftBoost, time * 0.92);
    return clamp(c0 * 0.85 + c1 * 0.92 + c2 * 0.58, 0.0, 1.0);
  }

  // Asymmetric dynamic sculpted anime cumulus range behind the footer (not mirrored).
  float footerCumulusRange(vec2 footUv, float aspect, float time) {
    float swayR = sin(time * 0.08) * 0.04 - time * 0.008;
    float swayL = sin(time * 0.065 + 1.4) * 0.03 + time * 0.006;
    vec2 p = vec2(footUv.x * aspect, footUv.y);

    // Dominant towering sunlit right massif.
    float r0 = cumulusCluster(p, vec2(0.88 * aspect + swayR, 0.34), 0.44, 9.4, time);
    float r1 = cumulusCluster(p, vec2(0.73 * aspect + swayR * 0.8, 0.20), 0.33, 17.8, time);
    float r2 = cumulusCluster(p, vec2(0.60 * aspect + swayR * 0.55, 0.07), 0.23, 27.3, time);
    float r3 = cumulusCluster(p, vec2(1.00 * aspect + swayR * 1.05, 0.45), 0.42, 31.7, time);
    float rightMassif = max(max(r0, r1), max(r2, r3));

    // Distinct lower stepped left bank with receding mid-left spire.
    float l0 = cumulusCluster(p, vec2(0.05 * aspect + swayL * 0.7, 0.17), 0.35, 4.2, time);
    float l1 = cumulusCluster(p, vec2(0.20 * aspect + swayL * 0.5, 0.10), 0.25, 11.1, time);
    float lSpire = cumulusCluster(p, vec2(0.29 * aspect + swayL, 0.24), 0.20, 21.5, time);
    float leftBank = max(max(l0, l1), lSpire);

    // Off-center sculpted low horizon shelf dipping into a sunlit valley at x = 0.44.
    float vx = (footUv.x - 0.44) * 3.1;
    float ridgeH = 0.14 + 0.15 * smoothstep(0.48, 0.96, footUv.x)
      + 0.07 * (1.0 - smoothstep(0.0, 0.36, footUv.x))
      - 0.08 * exp(-(vx * vx));
    float tex = fbm(p * vec2(4.6, 5.2) + vec2(-time * 0.014, 2.2));
    float fine = fbm(p * vec2(10.8, 11.4) + vec2(time * 0.011, 5.4));
    float baseShelf = (ridgeH - footUv.y) * 2.4 + 0.46 + (tex - 0.48) * 0.58 + (fine - 0.5) * 0.22;

    // Drifting low valley cloud wisp gliding left-to-right across the warm valley gap.
    float wispX = mod(time * 0.032 + 0.35, aspect + 0.9) - 0.45;
    float wisp = cumulusCluster(p, vec2(wispX, 0.05 + sin(time * 0.22) * 0.02), 0.16, 39.2, time);

    return max(max(rightMassif, leftBank), max(baseShelf, wisp));
  }

  void main() {
    vec2 uv = vUv;
    vec2 parallax = uPointer * 0.01;
    float sc = clamp(uScroll, 0.0, 1.0);
    float entry = smoothstep(0.12, 0.58, sc);
    float tropo = smoothstep(0.42, 0.98, sc);

    // Outer space (sc = 0) descends into stratosphere (entry) then bright summer troposphere (tropo).
    vec3 spaceZenith = vec3(0.004, 0.006, 0.018);
    vec3 spaceMid = vec3(0.007, 0.012, 0.032);
    vec3 spaceLow = vec3(0.012, 0.022, 0.062);

    vec3 stratoZenith = mix(vec3(0.016, 0.065, 0.22), vec3(0.008, 0.028, 0.11), uAurora);
    vec3 stratoMid = mix(vec3(0.042, 0.17, 0.46), vec3(0.016, 0.068, 0.23), uAurora);
    vec3 stratoLow = mix(vec3(0.10, 0.34, 0.72), vec3(0.036, 0.145, 0.38), uAurora);

    vec3 tropoZenith = vec3(0.042, 0.20, 0.57);
    vec3 tropoMid = vec3(0.105, 0.38, 0.78);
    vec3 tropoLow = vec3(0.39, 0.68, 0.90);

    vec3 baseZenith = mix(mix(spaceZenith, stratoZenith, entry), tropoZenith, tropo);
    vec3 baseMid = mix(mix(spaceMid, stratoMid, entry), tropoMid, tropo);
    vec3 baseHorizon = mix(mix(spaceLow, stratoLow, entry), tropoLow, tropo);

    float wanderWarm = clamp(uWanderPan.y * 0.45 + 0.5, 0.0, 1.0);
    vec3 seaZenith = mix(vec3(0.032, 0.165, 0.50), vec3(0.055, 0.245, 0.65), wanderWarm);
    vec3 seaMid = mix(vec3(0.09, 0.34, 0.74), vec3(0.15, 0.46, 0.85), wanderWarm);
    vec3 seaHorizon = mix(vec3(0.28, 0.58, 0.87), vec3(0.46, 0.74, 0.94), wanderWarm);

    vec3 zenithTop = mix(baseZenith, seaZenith, uCloudSea);
    vec3 midTop = mix(baseMid, seaMid, uCloudSea);
    vec3 horizonTop = mix(baseHorizon, seaHorizon, uCloudSea);

    vec3 sky = mix(horizonTop, midTop, smoothstep(0.02, 0.48, uv.y));
    sky = mix(sky, zenithTop, smoothstep(0.42, 0.98, uv.y));

    // Sweeping bottom stratosphere limb geometry anchored to scroll descent.
    float limbActive = (1.0 - smoothstep(0.34, 0.68, sc)) * (1.0 - uCloudSea);
    float limbY = uv.y - uScrollPages * 0.52;
    float limbH = limbHeight(uv.x + parallax.x * 0.25, uTime);
    float limbDy = limbY - limbH;

    // Crisp multi-layer starfield strictly in dark outer space above the atmosphere.
    float starVis = (1.0 - smoothstep(0.10, 0.48, sc)) * (1.0 - uCloudSea);
    if (starVis > 0.005) {
      vec2 sUv = vec2(uv.x * uAspect + parallax.x * 0.15, uv.y - uScrollPages * 0.10);
      float heroTextZone = smoothstep(0.20, 0.34, uv.x) * (1.0 - smoothstep(0.66, 0.80, uv.x))
        * smoothstep(0.42, 0.52, uv.y) * (1.0 - smoothstep(0.76, 0.88, uv.y));
      float heroDamp = mix(1.0, 0.45, heroTextZone);
      float starLimbMask = mix(1.0, smoothstep(-0.02, 0.14, limbDy), limbActive);
      sky += starfieldLayer(sUv, uTime, heroDamp) * starVis * starLimbMask;
    }

    // Velvety obsidian space transitioning into painterly atmosphere grain.
    float brush = fbm(vec2(uv.x * uAspect * 5.2 + uv.y * 1.8 + uTime * 0.004, uv.y * 3.1));
    sky += (brush - 0.5) * mix(0.006, 0.044, entry) * smoothstep(0.12, 0.95, uv.y);

    // Off-center warm sunlit horizon bloom emerging inside the troposphere and footer valley.
    float footerReveal = smoothstep(0.48, 0.98, sc) * (1.0 - uCloudSea);
    vec2 sunPos = vec2(0.44 + sin(uTime * 0.06) * 0.03 + parallax.x * 0.35, mix(-0.18, 0.04, footerReveal));
    vec2 sunDelta = (uv - sunPos) * vec2(uAspect * 0.58, 1.42);
    float sunGlow = exp(-dot(sunDelta, sunDelta) * mix(5.5, 3.8, footerReveal));
    float sunMix = mix(mix(0.24, 0.85, footerReveal) * entry, 0.36, uCloudSea);
    sky = mix(sky, vec3(1.0, 0.93, 0.73), sunGlow * sunMix);

    // High cirrus streaks appear once descending into the stratosphere.
    float cirrusWorldY = uv.y - (uScrollPages + uWanderPan.y) * 0.24;
    float cirrusVis = mix(entry, 1.0, uCloudSea) * (1.0 - uAurora) * mix(1.0, 0.45, uCloudSea);
    if (cirrusVis > 0.01) {
      float sideQuiet = smoothstep(0.24, 0.82, uv.x);
      vec2 cUvL = vec2(uv.x * uAspect + uTime * 0.008 + parallax.x + uWanderPan.x * 0.22, cirrusWorldY);
      float streakMaskL = smoothstep(0.56, 0.92, cirrusWorldY) * sideQuiet * (1.0 - smoothstep(0.58, 0.94, uv.x));
      float cirrusL = fbm(vec2(cUvL.x * 3.8 + cUvL.y * 5.5, cUvL.y * 12.2 - cUvL.x * 4.6));
      float cAlphaL = smoothstep(0.60, 0.82, cirrusL) * streakMaskL * 0.28;

      vec2 cUvR = vec2(uv.x * uAspect - uTime * 0.007 + parallax.x + uWanderPan.x * 0.22, cirrusWorldY);
      float streakMaskR = smoothstep(0.52, 0.90, cirrusWorldY) * smoothstep(0.42, 0.94, uv.x);
      float cirrusR = fbm(vec2(cUvR.x * 3.8 - cUvR.y * 5.5, cUvR.y * 12.2 + cUvR.x * 4.6));
      float cAlphaR = smoothstep(0.60, 0.82, cirrusR) * streakMaskR * 0.30;

      sky = mix(sky, vec3(0.76, 0.86, 0.98), clamp(cAlphaL + cAlphaR, 0.0, 0.32) * cirrusVis);
    }

    // Sweeping bottom dithered stratosphere rim with randomized polar aurora plumes.
    vec3 color = sky;
    if (limbActive > 0.005) {
      float body = 1.0 - smoothstep(-0.02, 0.08, limbDy);
      float rimNoise = 0.68 + 0.32 * fbm(vec2(uv.x * 7.5 + uTime * 0.03, limbY * 6.0));
      float airglow = exp(-max(limbDy, 0.0) * 9.5) * rimNoise;

      float depthT = clamp(limbY / max(limbH, 0.08), 0.0, 1.0);
      vec3 stdBodyCol = mix(vec3(0.05, 0.22, 0.64), vec3(0.14, 0.54, 0.92), smoothstep(0.15, 0.88, depthT));
      vec3 stdRimCol = vec3(0.42, 0.84, 1.0);
      vec3 stdLimb = mix(stdBodyCol, stdRimCol, smoothstep(-0.05, 0.015, limbDy));
      float stdAlpha = clamp(body * 0.96 + airglow * 0.72, 0.0, 1.0);

      vec3 aurBodyCol = mix(vec3(0.03, 0.16, 0.34), vec3(0.08, 0.42, 0.52), smoothstep(0.12, 0.92, depthT));
      vec3 aurCurtains = auroraLimbLayer(uv.x + parallax.x * 0.25, limbY, limbH, uTime);
      vec3 aurCombined = aurBodyCol * body + aurCurtains * 0.96 + vec3(0.20, 0.92, 0.68) * airglow * 0.22;
      float aurAlpha = clamp(body * 0.94 + airglow * 0.26 + max(aurCurtains.g, max(aurCurtains.b, aurCurtains.r)) * 0.95, 0.0, 1.0);

      vec3 limbRgb = mix(stdLimb * stdAlpha, clamp(aurCombined, 0.0, 1.0), uAurora);
      float limbA = mix(stdAlpha, aurAlpha, uAurora) * limbActive;
      color = color * (1.0 - limbA) + limbRgb * limbActive;
    }

    // High-contrast anime cumulus palette matching sculpted sunlit rims and indigo shadows.
    float stratoTint = (1.0 - smoothstep(0.0, 0.45, sc)) * (1.0 - uCloudSea);
    vec3 cloudSun = mix(vec3(1.0, 0.97, 0.85), vec3(0.84, 0.90, 0.98), stratoTint * 0.45);
    vec3 cloudMid = mix(vec3(0.92, 0.92, 0.90), vec3(0.76, 0.84, 0.96), stratoTint * 0.45);
    vec3 cloudShadow = vec3(0.45, 0.62, 0.87);
    vec3 cloudDeep = vec3(0.22, 0.39, 0.72);

    // Three world-anchored sculpted anime cloud layers revealed on scroll descent (always full in Gallery).
    float cloudEntry = mix(smoothstep(0.12, 0.36, sc), 1.0, uCloudSea);
    if (cloudEntry > 0.005) {
      vec2 worldFar = vec2(uv.x * uAspect + uTime * 0.008 + parallax.x * 0.30 + uWanderPan.x * 0.28, uv.y - (uScrollPages + uWanderPan.y) * 0.28);
      vec4 farLayer = anchoredCloudLayer(
        worldFar, uTime,
        0.88, 0.40,
        mix(0.115, 0.145, uCloudSea),
        mix(-4.5, -8.0, uCloudSea),
        mix(mix(0.62, -0.04, uAurora), 8.0, uCloudSea),
        mix(0.46, 0.20, uCloudSea),
        1.7,
        mix(0.88, 0.92, uCloudSea) * cloudEntry,
        cloudSun, cloudMid, cloudShadow, cloudDeep
      );
      color = mix(color, farLayer.rgb, farLayer.a);

      vec2 worldMid = vec2(uv.x * uAspect + uTime * 0.014 + parallax.x * 0.56 + uWanderPan.x * 0.56, uv.y - (uScrollPages + uWanderPan.y) * 0.56);
      vec4 midLayer = anchoredCloudLayer(
        worldMid, uTime,
        1.08, 0.46,
        mix(0.155, 0.195, uCloudSea),
        mix(-4.5, -8.0, uCloudSea),
        mix(mix(0.32, -0.12, uAurora), 8.0, uCloudSea),
        mix(0.50, 0.26, uCloudSea),
        5.9,
        mix(0.94, 0.96, uCloudSea) * cloudEntry,
        cloudSun, cloudMid, cloudShadow, cloudDeep
      );
      color = mix(color, midLayer.rgb, midLayer.a);

      vec2 worldNear = vec2(uv.x * uAspect + uTime * 0.020 + parallax.x * 0.84 + uWanderPan.x * 0.84, uv.y - (uScrollPages + uWanderPan.y) * 0.84);
      vec4 nearLayer = anchoredCloudLayer(
        worldNear, uTime,
        1.32, 0.56,
        mix(0.195, 0.230, uCloudSea),
        mix(-4.5, -8.0, uCloudSea),
        mix(mix(0.08, -0.20, uAurora), 8.0, uCloudSea),
        mix(0.56, 0.35, uCloudSea),
        11.4,
        0.97 * cloudEntry,
        cloudSun, cloudMid, cloudShadow, cloudDeep
      );
      color = mix(color, nearLayer.rgb, nearLayer.a);
    }

    // Asymmetric dynamic sculpted anime cumulus horizon range rising behind the footer.
    if (footerReveal > 0.005) {
      float riseOffset = (1.0 - footerReveal) * 0.48;
      vec2 footUv = vec2(uv.x + parallax.x * 0.6, uv.y + riseOffset);
      float dBank = footerCumulusRange(footUv, uAspect, uTime);
      float dBankLit = footerCumulusRange(footUv + vec2((0.44 - footUv.x) * 0.055, 0.032), uAspect, uTime);
      vec4 footCloud = shadeAnimeCloud(
        dBank,
        dBankLit,
        clamp(footUv.y * 1.8 - 0.05 + sunGlow * 0.35, -0.4, 1.0),
        vec3(1.0, 0.97, 0.85),
        vec3(0.94, 0.93, 0.90),
        vec3(0.46, 0.63, 0.88),
        vec3(0.21, 0.38, 0.72)
      );
      vec3 valleyGlow = mix(footCloud.rgb, vec3(1.0, 0.94, 0.76), (1.0 - smoothstep(0.0, 0.16, footUv.y)) * sunGlow * 0.72);
      color = mix(color, valleyGlow, footCloud.a * smoothstep(0.0, 0.25, footerReveal));
    }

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
    float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
    float levels = 7.0;
    float stepSize = 1.0 / (levels - 1.0);
    float spread = stepSize * mix(0.0, 0.84, smoothstep(0.015, 0.08, luma));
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
  const vertices = new Float32Array([
    0.0, 0.0042, 0, 0.008, 0.0, 0, 0.0, -0.0042, 0,
    -0.2, 0.0, 0, 0.0, 0.0032, 0, 0.0, -0.0032, 0,
  ]);
  const colors = new Float32Array([
    1.0, 0.99, 0.92, 1.0, 1.0, 0.98, 1.0, 0.97, 0.85,
    0.16, 0.45, 0.85, 1.0, 0.94, 0.72, 1.0, 0.9, 0.65,
  ]);
  geo.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

function computeScrollMetrics(): { ratio: number; pages: number } {
  const vh = Math.max(window.innerHeight, 1);
  const maxScroll = Math.max(document.documentElement.scrollHeight - vh, 0);
  const y = Math.max(window.scrollY, 0);
  return {
    ratio: maxScroll <= 1 ? 0 : Math.min(1, y / maxScroll),
    pages: y / vh,
  };
}

function computeLayerName(scroll: number, auroraOn: boolean): string {
  if (scroll < 0.18) return auroraOn ? "Orbital Aurora" : "Outer Space";
  if (scroll < 0.44) return auroraOn ? "Polar Stratosphere" : "Stratosphere";
  if (scroll < 0.78) return "Troposphere";
  return "Cumulus Horizon";
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function computePlanePosition(
  t: number,
  aspect: number,
  scrollRatio: number,
  wanderActive: boolean,
  panY: number,
): { x: number; y: number; visible: boolean } {
  const progress = ((t + 8.0) % PLANE_CYCLE_SECONDS) / PLANE_CYCLE_SECONDS;
  const span = aspect + 0.9;
  const x = -span + progress * (span * 2.0);
  const y = wanderActive
    ? 0.38 + progress * 0.18 + panY * 0.68
    : 0.32 + progress * 0.14 + (scrollRatio - 0.42) * 1.15;
  return { x, y, visible: progress > 0.02 && progress < 0.94 };
}

function computeMeteorState(t: number, aspect: number, scrollPages: number) {
  const cycle = (t + METEOR_PHASE_OFFSET) % METEOR_PERIOD_SECONDS;
  if (cycle > METEOR_DURATION_SECONDS) {
    return { active: false, progress: 0, x: 0, y: 0 };
  }
  const p = cycle / METEOR_DURATION_SECONDS;
  const startX = aspect * 0.55;
  const endX = -aspect * 0.68;
  const startY = 0.94 + scrollPages * 0.28 * 2.0;
  const endY = 0.50 + scrollPages * 0.28 * 2.0;
  return {
    active: true,
    progress: p,
    x: startX + (endX - startX) * p,
    y: startY + (endY - startY) * p,
  };
}

export function DitherSkyCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const {
    paused,
    reducedMotion,
    wanderStateRef,
    setCue,
    setWebglFailed,
    setAtmosphere,
    setAuroraActive,
  } = useSky();
  const motionRef = useRef({ paused, reducedMotion });

  useEffect(() => {
    motionRef.current = { paused, reducedMotion };
  }, [paused, reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const auroraOn = resolveAuroraMode(window.location.search);
    setAuroraActive(auroraOn);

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
    renderer.domElement.dataset.renderer = "webgl";
    renderer.domElement.setAttribute("aria-hidden", "true");
    container.appendChild(renderer.domElement);

    const disposables: Array<{ dispose: () => void }> = [];
    const width0 = Math.max(container.clientWidth || 1, 1);
    const height0 = Math.max(container.clientHeight || 1, 1);
    const aspect0 = width0 / height0;

    const getTargetSize = (w: number, h: number) => {
      const targetW = Math.max(
        280,
        Math.min(BASE_DITHER_WIDTH, Math.round(w * 0.45) || BASE_DITHER_WIDTH),
      );
      const targetH = Math.max(180, Math.round(targetW * (h / Math.max(w, 1))));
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

    const initialScroll = computeScrollMetrics();
    let scrollTarget = initialScroll.ratio;
    let scrollCurrent = initialScroll.ratio;
    let scrollPagesTarget = initialScroll.pages;
    let scrollPagesCurrent = initialScroll.pages;

    const skyUniforms = {
      uTime: { value: INITIAL_SCENE_TIME },
      uAspect: { value: aspect0 },
      uScroll: { value: scrollCurrent },
      uScrollPages: { value: scrollPagesCurrent },
      uAurora: { value: auroraOn ? 1.0 : 0.0 },
      uWanderPan: { value: new THREE.Vector2(0, 0) },
      uCloudSea: { value: 0.0 },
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
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthTest: false,
    });
    disposables.push(leftWingGeo, rightWingGeo, birdMat);

    const birdConfigs = [
      { baseY: 0.34, speed: 0.072, offset: 0.15, flapFreq: 6.2, flapPhase: 0.0, ampY: 0.018, scale: 0.52 },
      { baseY: 0.22, speed: 0.066, offset: 0.21, flapFreq: 5.8, flapPhase: 1.4, ampY: 0.016, scale: 0.44 },
      { baseY: -0.02, speed: 0.078, offset: 0.28, flapFreq: 6.6, flapPhase: 2.7, ampY: 0.015, scale: 0.38 },
      { baseY: -0.18, speed: 0.06, offset: 0.74, flapFreq: 5.1, flapPhase: 0.9, ampY: 0.014, scale: 0.34 },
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
      transparent: true,
      opacity: 1,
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
    meteorMesh.rotation.z = Math.atan2(0.50 - 0.94, -aspect0 * 1.23);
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
    let lastAtmoAlt = -1;
    let lastAtmoMs = 0;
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

    const syncAtmosphere = (scrollVal: number, force = false) => {
      if (wanderStateRef.current.active) {
        return;
      }
      const now = performance.now();
      const alt = Number((85.0 - scrollVal * 83.0).toFixed(1));
      if (!force && now - lastAtmoMs < 180 && Math.abs(alt - lastAtmoAlt) < 0.4) {
        return;
      }
      lastAtmoMs = now;
      lastAtmoAlt = alt;
      setAtmosphere(alt, computeLayerName(scrollVal, auroraOn));
    };

    const updateScene = (t: number) => {
      const wander = wanderStateRef.current;
      const vh = Math.max(window.innerHeight, 1);
      const panX = wander.active ? wander.camX / vh : 0;
      const panY = wander.active ? wander.camY / vh : 0;

      skyUniforms.uTime.value = t;
      skyUniforms.uScroll.value = scrollCurrent;
      skyUniforms.uScrollPages.value = scrollPagesCurrent;
      skyUniforms.uWanderPan.value.set(panX, panY);
      skyUniforms.uCloudSea.value = wander.active ? wander.cloudDensity : 0;
      pointerCurrent.lerp(pointerTarget, 0.04);
      skyUniforms.uPointer.value.copy(pointerCurrent);

      // Birds appear strictly around the cumulus horizon (never in outer space, upper sky, or gallery).
      const birdVis = wander.active ? 0 : smoothstep(0.65, 0.78, scrollCurrent);
      const horizonT = Math.max(0, Math.min(1, (scrollCurrent - 0.65) / 0.35));
      const horizonRise = (1.0 - horizonT) * -0.95;
      birdMat.opacity = birdVis;
      const showBirds = birdVis > 0.01;
      let birdInView = false;
      for (const bird of birds) {
        bird.group.visible = showBirds;
        if (!showBirds) continue;
        const span = currentAspect + 0.35;
        const wrapRange = span * 2.0;
        const progress = (t * bird.speed * 0.45 + bird.offset) % 1;
        const rawX = -span + progress * wrapRange - panX * 0.52 * 2.0;
        const x = -span + ((((rawX + span) % wrapRange) + wrapRange) % wrapRange);
        const y = bird.baseY + horizonRise + Math.sin(t * 0.65 + bird.flapPhase) * bird.ampY;
        const flap = Math.sin(t * bird.flapFreq + bird.flapPhase) * 0.58;
        bird.group.position.set(x, y, 0);
        bird.leftWing.rotation.z = -flap;
        bird.rightWing.rotation.z = flap;
        if (Math.abs(x) < currentAspect * 0.85 && Math.abs(y) < 0.95) {
          birdInView = true;
        }
      }

      // Plane cruises strictly above the cumulus horizon and below outer space (or across the gallery sky).
      const plane = computePlanePosition(t, currentAspect, scrollCurrent, wander.active, panY);
      const planeX = plane.x - panX * 0.34 * 2.0;
      const planeY = plane.y;
      const planeBand = wander.active
        ? 1.0
        : smoothstep(0.16, 0.28, scrollCurrent) * (1.0 - smoothstep(0.64, 0.76, scrollCurrent));
      const showPlane = plane.visible && planeBand > 0.01;
      planeMesh.visible = showPlane;
      trailLine.visible = showPlane;
      planeMat.opacity = planeBand;
      trailMat.opacity = 0.5 * planeBand;
      if (showPlane) {
        planeMesh.position.set(planeX, planeY, 0);
        const posAttr = trailGeo.getAttribute("position") as THREE.BufferAttribute;
        const colAttr = trailGeo.getAttribute("color") as THREE.BufferAttribute;
        for (let i = 0; i < TRAIL_POINTS; i++) {
          const back = (i / (TRAIL_POINTS - 1)) * 0.46;
          const fade = 1.0 - i / (TRAIL_POINTS - 1);
          posAttr.setXYZ(i, planeX - 0.015 - back, planeY - back * 0.055, -0.05);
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

      const meteor = computeMeteorState(t, currentAspect, scrollPagesCurrent);
      meteorMesh.visible = !wander.active && meteor.active;
      if (meteorMesh.visible) {
        meteorMesh.position.set(meteor.x, meteor.y, 0.05);
        meteorMat.opacity = Math.sin(meteor.progress * Math.PI);
        const dx = -currentAspect * 1.23;
        const dy = 0.50 - 0.94;
        meteorMesh.rotation.z = Math.atan2(dy, dx);
      }

      if (!wander.active && Math.abs(t - lastCueUpdate) > 0.9) {
        lastCueUpdate = t;
        const nextCue =
          scrollCurrent >= 0.78
            ? birdInView && birdVis > 0.25
              ? "Birds passing"
              : "Cumulus horizon"
            : meteor.active
              ? "Meteor streak"
              : scrollCurrent < 0.18
                ? auroraOn
                  ? "Stratospheric aurora limb"
                  : "Starfield & stratosphere limb"
                : auroraOn && scrollCurrent < 0.44
                  ? "Stratospheric aurora"
                  : showPlane && planeBand > 0.25 && Math.abs(planeX) < currentAspect * 0.9 && Math.abs(planeY) < 0.95
                    ? "Distant plane"
                    : birdInView && birdVis > 0.25
                      ? "Birds passing"
                      : scrollCurrent < 0.44
                        ? "Stratospheric cirrus"
                        : "Drifting cumulus";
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
      scrollCurrent = scrollTarget;
      scrollPagesCurrent = scrollPagesTarget;
      updateScene(sceneTime);
      syncAtmosphere(scrollCurrent);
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
    syncAtmosphere(scrollCurrent, true);
    renderFrame();
    syncLoop();

    wanderStateRef.current.onManualMove = () => {
      updateScene(sceneTime);
      renderFrame();
    };

    const syncScrollNow = (forceRender: boolean) => {
      const metrics = computeScrollMetrics();
      scrollTarget = metrics.ratio;
      scrollPagesTarget = metrics.pages;
      scrollCurrent = scrollTarget;
      scrollPagesCurrent = scrollPagesTarget;
      if (forceRender || !shouldRun()) {
        updateScene(sceneTime);
        syncAtmosphere(scrollCurrent, true);
        renderFrame();
      }
    };

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      resize(rect.width, rect.height);
      syncScrollNow(true);
    });
    ro.observe(container);

    const bodyRo = new ResizeObserver(() => {
      syncScrollNow(false);
    });
    bodyRo.observe(document.body);

    const onScroll = () => {
      syncScrollNow(false);
    };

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

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionPrefChange = () => syncLoop();
    mq.addEventListener("change", onMotionPrefChange);

    const onPauseSync = () => syncLoop();
    window.addEventListener("sky-motion-sync", onPauseSync);

    return () => {
      wanderStateRef.current.onManualMove = null;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      bodyRo.disconnect();
      window.removeEventListener("scroll", onScroll);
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
  }, [setCue, setWebglFailed, setAtmosphere, setAuroraActive, wanderStateRef]);

  useEffect(() => {
    window.dispatchEvent(new Event("sky-motion-sync"));
  }, [paused, reducedMotion]);

  return <div ref={containerRef} className="sky-backdrop" aria-hidden="true" />;
}
