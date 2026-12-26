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

  float hash31(vec3 p) {
    p = fract(p * vec3(443.897, 441.423, 437.195));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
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

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
    float nx00 = mix(n000, n100, u.x);
    float nx10 = mix(n010, n110, u.x);
    float nx01 = mix(n001, n101, u.x);
    float nx11 = mix(n011, n111, u.x);
    float nxy0 = mix(nx00, nx10, u.y);
    float nxy1 = mix(nx01, nx11, u.y);
    return mix(nxy0, nxy1, u.z);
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

  // 3D billowing cumulus turbulence (3 octaves for primary march).
  float billow3(vec3 p) {
    float value = 0.0;
    float amp = 0.54;
    for (int i = 0; i < 3; i++) {
      float n = noise3(p);
      float puff = mix(n, 1.0 - abs(n * 2.0 - 1.0), 0.55);
      value += amp * puff;
      p = p * 2.07 + vec3(13.4, 7.1, 19.3);
      amp *= 0.48;
    }
    return value;
  }

  // 2-octave fast variant for volumetric sun shadow rays.
  float billow3Fast(vec3 p) {
    float value = 0.0;
    float amp = 0.54;
    for (int i = 0; i < 2; i++) {
      float n = noise3(p);
      float puff = mix(n, 1.0 - abs(n * 2.0 - 1.0), 0.55);
      value += amp * puff;
      p = p * 2.07 + vec3(13.4, 7.1, 19.3);
      amp *= 0.48;
    }
    return value;
  }

  float hgPhase(float cosTheta, float g) {
    float g2 = g * g;
    return (1.0 - g2) / (12.56637 * pow(max(1.0 + g2 - 2.0 * g * cosTheta, 0.001), 1.5));
  }

  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.001), 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  float smax(float a, float b, float k) {
    return -smin(-a, -b, k);
  }

  float cloudLobe3(vec3 p, vec3 c, vec3 r) {
    return 1.0 - length((p - c) / r);
  }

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

  // World-anchored 3D multi-height cloud field rising naturally as camera descends.
  float sampleSkyCloudDensity(vec3 p, float time, float cloudSea, float aurora, float detailPass) {
    vec3 wind = vec3(time * 0.075, -time * 0.015, time * 0.012);
    float shelfWave = 0.5 + 0.5 * sin(p.y * 2.1 + noise3(p * 0.32 + vec3(wind.x * 0.25, 0.0, 0.0)) * 2.4);
    float macro = noise3((p + vec3(wind.x, 0.0, wind.z)) * vec3(0.55, 0.92, 0.52)) * (0.62 + 0.38 * shelfWave) - mix(0.55, 0.41, cloudSea);
    if (macro <= -0.14) return 0.0;

    float maxY = mix(0.28, -0.45, aurora);
    float topFade = mix(1.0 - smoothstep(maxY - 0.45, maxY + 0.25, p.y), 1.0, cloudSea);
    if (topFade <= 0.005) return 0.0;

    vec3 q = (p + wind) * vec3(1.45, 1.65, 1.45);
    float b = detailPass > 0.5 ? billow3(q) : billow3Fast(q);
    float d = smoothstep(0.0, 0.42, macro + (b - 0.45) * 0.52);
    return d * topFade * mix(1.15, 1.35, cloudSea);
  }

  vec4 marchSkyClouds(
    vec3 ro,
    vec3 rd,
    float time,
    float cloudSea,
    float aurora,
    float jitter,
    vec3 sunCol,
    vec3 midCol,
    vec3 shadowCol,
    vec3 deepCol,
    vec3 horizonCol
  ) {
    vec3 sunDir = normalize(vec3(0.42, 0.74, 0.52));
    float cosTheta = dot(rd, sunDir);
    float phase = mix(hgPhase(cosTheta, -0.22), hgPhase(cosTheta, 0.72), 0.70);

    float dt = 0.30;
    float t = 1.4 + jitter * dt;
    vec3 accumLight = vec3(0.0);
    float trans = 1.0;

    for (int i = 0; i < 16; i++) {
      vec3 p = ro + rd * t;
      float d = sampleSkyCloudDensity(p, time, cloudSea, aurora, 1.0);
      if (d > 0.015) {
        float sunOd = 0.0;
        sunOd += sampleSkyCloudDensity(p + sunDir * 0.14, time, cloudSea, aurora, 0.0) * 0.24;
        sunOd += sampleSkyCloudDensity(p + sunDir * 0.34, time, cloudSea, aurora, 0.0) * 0.32;
        sunOd += sampleSkyCloudDensity(p + sunDir * 0.65, time, cloudSea, aurora, 0.0) * 0.42;

        float beer = max(exp(-sunOd * 1.45), exp(-sunOd * 0.38) * 0.65);
        float powder = 1.0 - 0.52 * exp(-d * 3.4);
        float lit = clamp(beer * powder * (0.68 + phase * 1.25), 0.0, 1.0);
        float hGrad = clamp((p.y - ro.y) * 0.35 + 0.55, 0.0, 1.0);

        vec3 baseCol = mix(deepCol, shadowCol, smoothstep(0.08, 0.56, hGrad));
        vec3 stepCol = mix(baseCol, midCol, smoothstep(0.18, 0.54, lit));
        stepCol = mix(stepCol, sunCol, smoothstep(0.50, 0.90, lit));
        stepCol = mix(stepCol, horizonCol, smoothstep(3.6, 6.2, t) * 0.38);

        float stepTrans = exp(-d * dt * 2.35);
        accumLight += trans * stepCol * (1.0 - stepTrans);
        trans *= stepTrans;
        if (trans < 0.03) break;
      }
      t += dt;
    }
    return vec4(accumLight, 1.0 - trans);
  }

  // Flowing vertical polar aurora curtain anchored in stratospheric world space.
  vec3 auroraCurtain(vec2 p, float baseHeight, float amp, float freq, float phase, float decay, float time) {
    float wave = sin(p.x * freq + phase + time * 0.14) * amp
      + (fbm(vec2(p.x * 1.15 + phase * 0.3 - time * 0.03, baseHeight * 4.0)) - 0.5) * 0.22;
    float ridgeY = baseHeight + wave;
    float dy = p.y - ridgeY;
    if (dy < -0.05 || dy > 0.62) return vec3(0.0);

    float lowerEdge = smoothstep(-0.04, 0.018, dy);
    float upperFade = exp(-max(dy, 0.0) * decay);
    float rays = 0.52 + 0.48 * sin(p.x * 13.0 + fbm(vec2(p.x * 2.8 + time * 0.05, dy * 1.1 + phase)) * 7.2 + time * 0.45);
    float shimmer = 0.68 + 0.32 * noise(vec2(p.x * 18.0 - time * 0.06 + phase * 3.0, p.y * 1.8));
    float band = lowerEdge * upperFade * rays * shimmer;

    vec3 emerald = vec3(0.18, 0.92, 0.64);
    vec3 cyan = vec3(0.14, 0.76, 0.88);
    vec3 violet = vec3(0.55, 0.34, 0.92);
    vec3 grad = mix(emerald, cyan, smoothstep(0.02, 0.18, dy));
    grad = mix(grad, violet, smoothstep(0.15, 0.42, dy));
    return grad * band;
  }

  vec3 auroraLayer(vec2 p, float time) {
    vec3 c0 = auroraCurtain(p, 0.42, 0.065, 2.2, 0.0, 4.6, time);
    vec3 c1 = auroraCurtain(p, 0.58, 0.055, 2.8, 2.1, 4.2, time * 1.08);
    vec3 c2 = auroraCurtain(p, 0.72, 0.048, 3.3, 4.4, 5.4, time * 0.92);
    return clamp(c0 * 0.72 + c1 * 0.88 + c2 * 0.68, 0.0, 0.95);
  }

  // Asymmetric dynamic 3D cumulus massif flanking an off-center sunlit valley.
  float sampleFooterCloudDensity(vec3 p, float time, float detailPass) {
    float swayFar = sin(time * 0.055) * 0.09;
    float swayMid = sin(time * 0.075 + 1.2) * 0.12;
    float swayNear = sin(time * 0.095 + 2.5) * 0.16;

    // Dominant towering sunlit right massif.
    float rBase = cloudLobe3(p, vec3(1.52 + swayMid, -0.14, 2.75), vec3(1.22, 0.80, 0.95));
    float rTurret = cloudLobe3(p, vec3(1.16 + swayMid * 1.15, 0.34, 2.58), vec3(0.72, 0.60, 0.68));
    float rCrown = cloudLobe3(p, vec3(0.84 + swayNear * 0.6, 0.56, 2.66), vec3(0.46, 0.40, 0.46));
    float rShoulder = cloudLobe3(p, vec3(1.94 + swayNear, -0.28, 1.95), vec3(0.92, 0.62, 0.65));
    float rightMassif = smax(smax(rBase, rTurret, 0.22), smax(rCrown, rShoulder, 0.22), 0.22);

    // Distinct lower stepped left bank with receding mid-left spire (not mirrored).
    float lShelf = cloudLobe3(p, vec3(-1.52 + swayNear * 0.85, -0.28, 2.05), vec3(1.12, 0.54, 0.72));
    float lShoulder = cloudLobe3(p, vec3(-1.00 + swayMid * 0.9, 0.05, 2.58), vec3(0.66, 0.46, 0.60));
    float lSpire = cloudLobe3(p, vec3(-0.60 + swayFar, 0.22, 3.62), vec3(0.84, 0.54, 0.74));
    float leftBank = smax(smax(lShelf, lShoulder, 0.22), lSpire, 0.22);

    // Low undulating horizon shelf with off-center valley dip around x = -0.08.
    float vx = (p.x + 0.08) * 1.35;
    float valleyDip = 0.16 * exp(-(vx * vx));
    float baseShelf = (-0.32 - valleyDip - p.y + sin(p.x * 0.85 + time * 0.08) * 0.06) * 1.55;

    // Drifting low foreground cloud wisp cruising across the sunlit valley.
    float wispX = mod(time * 0.12 + 1.4, 5.4) - 2.7;
    float wisp = cloudLobe3(p, vec3(wispX, -0.36 + sin(time * 0.15) * 0.04, 1.82), vec3(0.66, 0.22, 0.34));

    float macro = smax(smax(rightMassif, leftBank, 0.22), smax(baseShelf, wisp, 0.18), 0.22);
    if (macro <= -0.32) return 0.0;

    // Continuous wind advection plus upward thermal boiling for living motion.
    vec3 q = p * vec3(1.15, 1.28, 1.15) + vec3(-time * 0.055, -time * 0.042, time * 0.015);
    float b = detailPass > 0.5 ? billow3(q) : billow3Fast(q);
    float micro = detailPass > 0.5 ? noise3(q * 2.5 + vec3(3.1, -time * 0.05, 7.4)) : 0.5;
    return smoothstep(0.0, 0.66, macro + (b - 0.46) * 0.76 + (micro - 0.5) * 0.22) * 1.45;
  }

  vec4 marchFooterClouds(vec3 ro, vec3 rd, float time, float jitter, vec3 horizonCol, float sunGlow) {
    vec3 sunDir = normalize(vec3(-0.08 + sin(time * 0.08) * 0.06, 0.32, 0.94));
    float cosTheta = dot(rd, sunDir);
    float phase = mix(hgPhase(cosTheta, -0.20), hgPhase(cosTheta, 0.76), 0.72);

    vec3 sunCol = vec3(1.0, 0.96, 0.84);
    vec3 midCol = vec3(0.92, 0.91, 0.90);
    vec3 shadowCol = vec3(0.42, 0.58, 0.84);
    vec3 deepCol = vec3(0.20, 0.36, 0.68);

    float dt = 4.0 / 18.0;
    float t = 1.0 + jitter * dt;
    vec3 accumLight = vec3(0.0);
    float trans = 1.0;

    for (int i = 0; i < 18; i++) {
      vec3 p = ro + rd * t;
      float d = sampleFooterCloudDensity(p, time, 1.0);
      if (d > 0.012) {
        float sunOd = 0.0;
        sunOd += sampleFooterCloudDensity(p + sunDir * 0.12, time, 0.0) * 0.20;
        sunOd += sampleFooterCloudDensity(p + sunDir * 0.30, time, 0.0) * 0.30;
        sunOd += sampleFooterCloudDensity(p + sunDir * 0.60, time, 0.0) * 0.42;

        float beer = max(exp(-sunOd * 1.5), exp(-sunOd * 0.34) * 0.68);
        float powder = 1.0 - 0.54 * exp(-d * 3.1);
        float lit = clamp(beer * powder * (0.62 + phase * 1.35 + sunGlow * 0.18), 0.0, 1.0);
        float hGrad = clamp((p.y + 0.42) * 0.95, 0.0, 1.0);

        vec3 baseCol = mix(deepCol, shadowCol, smoothstep(0.08, 0.62, hGrad));
        vec3 stepCol = mix(baseCol, midCol, smoothstep(0.18, 0.54, lit));
        stepCol = mix(stepCol, sunCol, smoothstep(0.46, 0.88, lit));
        stepCol = mix(stepCol, horizonCol, smoothstep(3.2, 5.0, t) * 0.42);

        float stepTrans = exp(-d * dt * 2.95);
        accumLight += trans * stepCol * (1.0 - stepTrans);
        trans *= stepTrans;
        if (trans < 0.025) break;
      }
      t += dt;
    }
    return vec4(accumLight, 1.0 - trans);
  }

  void main() {
    vec2 uv = vUv;
    vec2 parallax = uPointer * 0.01;
    float sc = clamp(uScroll, 0.0, 1.0);
    float jitter = bayer4x4(gl_FragCoord.xy) - 0.5;

    // Deeper, calmer stratosphere zenith (sc = 0) descending into bright summer troposphere (sc = 1).
    vec3 stdZenith = mix(vec3(0.010, 0.036, 0.140), vec3(0.042, 0.20, 0.57), sc);
    vec3 stdMid = mix(vec3(0.022, 0.095, 0.305), vec3(0.105, 0.38, 0.78), sc);
    vec3 stdHorizon = mix(vec3(0.052, 0.195, 0.510), vec3(0.39, 0.68, 0.90), sc);

    vec3 aurZenith = mix(vec3(0.008, 0.028, 0.11), vec3(0.042, 0.20, 0.57), sc);
    vec3 aurMid = mix(vec3(0.016, 0.068, 0.23), vec3(0.105, 0.38, 0.78), sc);
    vec3 aurHorizon = mix(vec3(0.036, 0.145, 0.38), vec3(0.39, 0.68, 0.90), sc);

    float wanderWarm = clamp(uWanderPan.y * 0.45 + 0.5, 0.0, 1.0);
    vec3 seaZenith = mix(vec3(0.032, 0.165, 0.50), vec3(0.055, 0.245, 0.65), wanderWarm);
    vec3 seaMid = mix(vec3(0.09, 0.34, 0.74), vec3(0.15, 0.46, 0.85), wanderWarm);
    vec3 seaHorizon = mix(vec3(0.28, 0.58, 0.87), vec3(0.46, 0.74, 0.94), wanderWarm);

    vec3 zenithTop = mix(mix(stdZenith, aurZenith, uAurora), seaZenith, uCloudSea);
    vec3 midTop = mix(mix(stdMid, aurMid, uAurora), seaMid, uCloudSea);
    vec3 horizonTop = mix(mix(stdHorizon, aurHorizon, uAurora), seaHorizon, uCloudSea);

    vec3 sky = mix(horizonTop, midTop, smoothstep(0.02, 0.48, uv.y));
    sky = mix(sky, zenithTop, smoothstep(0.42, 0.98, uv.y));

    // Scattered stratospheric pinprick stars near top edge, fading as we descend.
    float starVis = (1.0 - smoothstep(0.05, 0.48, sc)) * smoothstep(0.58, 0.98, uv.y) * (1.0 - uCloudSea);
    if (starVis > 0.01) {
      vec2 sp = floor(gl_FragCoord.xy);
      float h1 = fract(sin(dot(sp, vec2(12.9898, 78.233))) * 43758.5453123);
      float h2 = fract(sin(dot(sp, vec2(39.3468, 11.135))) * 24634.6345321);
      float twinkle = 0.65 + 0.35 * sin(uTime * 1.4 + h2 * 62.8);
      float star = step(0.9978, h1) * step(0.75, h2) * twinkle * starVis;
      float starBoost = mix(1.0, 1.45, uAurora);
      sky += vec3(0.92, 0.96, 1.0) * star * 0.62 * starBoost;
    }

    // Subtle upper sky brush grain, softened in stratosphere for clean text contrast.
    float brush = fbm(vec2(uv.x * uAspect * 5.2 + uv.y * 1.8 + uTime * 0.004, uv.y * 3.1));
    sky += (brush - 0.5) * mix(0.024, 0.042, sc) * smoothstep(0.12, 0.95, uv.y);

    // Off-center warm sunlit horizon bloom framed inside the footer valley gap.
    float footerReveal = smoothstep(0.48, 0.98, sc) * (1.0 - uCloudSea);
    vec2 sunPos = vec2(0.45 + sin(uTime * 0.06) * 0.03 + parallax.x * 0.35, mix(-0.18, 0.04, footerReveal));
    vec2 sunDelta = (uv - sunPos) * vec2(uAspect * 0.58, 1.42);
    float sunGlow = exp(-dot(sunDelta, sunDelta) * mix(5.5, 3.8, footerReveal));
    sky = mix(sky, vec3(1.0, 0.93, 0.73), sunGlow * mix(mix(0.24, 0.85, footerReveal), 0.36, uCloudSea));

    // Subdued high cirrus streaks weighted away from the top-left hero text lane.
    float cirrusWorldY = uv.y - (uScrollPages + uWanderPan.y) * 0.24;
    float cirrusVis = (1.0 - uAurora) * mix(1.0, 0.45, uCloudSea);
    if (cirrusVis > 0.01) {
      float sideQuiet = smoothstep(0.24, 0.82, uv.x);
      vec2 cUvL = vec2(uv.x * uAspect + uTime * 0.008 + parallax.x + uWanderPan.x * 0.22, cirrusWorldY);
      float streakMaskL = smoothstep(0.56, 0.92, cirrusWorldY) * sideQuiet * (1.0 - smoothstep(0.58, 0.94, uv.x));
      float cirrusL = fbm(vec2(cUvL.x * 3.8 + cUvL.y * 5.5, cUvL.y * 12.2 - cUvL.x * 4.6));
      float cAlphaL = smoothstep(0.60, 0.82, cirrusL) * streakMaskL * 0.24;

      vec2 cUvR = vec2(uv.x * uAspect - uTime * 0.007 + parallax.x + uWanderPan.x * 0.22, cirrusWorldY);
      float streakMaskR = smoothstep(0.52, 0.90, cirrusWorldY) * smoothstep(0.42, 0.94, uv.x);
      float cirrusR = fbm(vec2(cUvR.x * 3.8 - cUvR.y * 5.5, cUvR.y * 12.2 + cUvR.x * 4.6));
      float cAlphaR = smoothstep(0.60, 0.82, cirrusR) * streakMaskR * 0.26;

      sky = mix(sky, vec3(0.62, 0.76, 0.96), clamp(cAlphaL + cAlphaR, 0.0, 0.26) * cirrusVis);
    }

    // Quiet reading lane over left hero copy at top of stratosphere.
    float heroQuiet = (1.0 - smoothstep(0.0, 0.32, sc))
      * (1.0 - uCloudSea)
      * (1.0 - smoothstep(0.42, 0.80, uv.x))
      * smoothstep(0.18, 0.52, uv.y);

    // Polar aurora easter egg curtains replacing stratosphere clouds before Bayer dither.
    float auroraVis = uAurora * (1.0 - smoothstep(0.16, 0.62, sc)) * (1.0 - uCloudSea);
    if (auroraVis > 0.005) {
      vec2 aCoord = vec2(uv.x * uAspect + parallax.x * 0.35, uv.y - uScrollPages * 0.26);
      sky += auroraLayer(aCoord, uTime) * auroraVis * 0.78 * (1.0 - heroQuiet * 0.35);
      sky = clamp(sky, 0.0, 1.0);
    }

    // Volumetric sky cloud palette tuned for depth and contrast.
    float stratoTint = (1.0 - smoothstep(0.0, 0.45, sc)) * (1.0 - uCloudSea);
    vec3 cloudSun = mix(vec3(1.0, 0.97, 0.86), vec3(0.84, 0.90, 0.98), stratoTint * 0.45);
    vec3 cloudMid = mix(vec3(0.92, 0.92, 0.91), vec3(0.74, 0.83, 0.95), stratoTint * 0.45);
    vec3 cloudShadow = vec3(0.44, 0.60, 0.85);
    vec3 cloudDeep = vec3(0.22, 0.38, 0.70);

    vec3 color = sky;

    // World-anchored 3D volumetric sky clouds (scroll descends ro.y smoothly with zero lag).
    vec3 skyRo = vec3(uWanderPan.x * 2.3 + parallax.x * 0.7, -(uScrollPages + uWanderPan.y) * 1.55, 0.0);
    vec3 skyRd = normalize(vec3((uv.x * 2.0 - 1.0) * uAspect * 0.72, (uv.y * 2.0 - 1.0) * 0.72, 1.35));
    vec4 skyVol = marchSkyClouds(
      skyRo, skyRd, uTime, uCloudSea, uAurora, jitter,
      cloudSun, cloudMid, cloudShadow, cloudDeep, horizonTop
    );
    float quietScale = 1.0 - heroQuiet * 0.82;
    color = color * (1.0 - skyVol.a * quietScale) + skyVol.rgb * quietScale;

    // Dynamic asymmetric volumetric cumulus horizon range rising behind the footer.
    if (footerReveal > 0.005 && uv.y < 0.78) {
      float riseOffset = (1.0 - footerReveal) * 0.88;
      vec3 fRo = vec3(parallax.x * 0.85, -riseOffset + parallax.y * 0.22, 0.0);
      vec3 fRd = normalize(vec3((uv.x * 2.0 - 1.0) * uAspect * 0.78, (uv.y - 0.24) * 1.15, 1.38));
      vec4 footVol = marchFooterClouds(fRo, fRd, uTime, jitter, horizonTop, sunGlow);
      float footMask = smoothstep(0.0, 0.28, footerReveal);
      vec3 valleyLight = mix(footVol.rgb, footVol.rgb + vec3(1.0, 0.92, 0.72) * sunGlow * 0.22 * footVol.a, 1.0 - smoothstep(0.0, 0.24, uv.y));
      color = color * (1.0 - footVol.a * footMask) + valleyLight * footMask;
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
    float levels = 8.0;
    float stepSize = 1.0 / (levels - 1.0);
    float spread = stepSize * mix(0.46, 0.72, smoothstep(0.06, 0.34, luma));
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
  if (auroraOn && scroll < 0.38) return "Polar Stratosphere";
  if (scroll < 0.35) return "Stratosphere";
  if (scroll < 0.78) return "Troposphere";
  return "Cumulus Horizon";
}

function computePlanePosition(
  t: number,
  aspect: number,
  scrollPages: number,
): { x: number; y: number; visible: boolean } {
  const progress = ((t + 8.0) % PLANE_CYCLE_SECONDS) / PLANE_CYCLE_SECONDS;
  const span = aspect + 0.9;
  const x = -span + progress * (span * 2.0);
  const y = 0.38 + progress * 0.18 + scrollPages * 0.34 * 2.0;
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
      side: THREE.DoubleSide,
      depthTest: false,
    });
    disposables.push(leftWingGeo, rightWingGeo, birdMat);

    const birdConfigs = [
      { baseY: 0.12, speed: 0.072, offset: 0.15, flapFreq: 6.2, flapPhase: 0.0, ampY: 0.018, scale: 0.52 },
      { baseY: 0.04, speed: 0.066, offset: 0.21, flapFreq: 5.8, flapPhase: 1.4, ampY: 0.016, scale: 0.44 },
      { baseY: -0.72, speed: 0.078, offset: 0.28, flapFreq: 6.6, flapPhase: 2.7, ampY: 0.015, scale: 0.38 },
      { baseY: -0.84, speed: 0.06, offset: 0.74, flapFreq: 5.1, flapPhase: 0.9, ampY: 0.014, scale: 0.34 },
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
      const alt = Number((34.0 - scrollVal * 32.0).toFixed(1));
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

      // Birds sit at distinct troposphere altitudes and track 2D wander camera.
      const birdParallax = (scrollPagesCurrent + panY) * 0.52 * 2.0;
      let birdInView = false;
      for (const bird of birds) {
        const span = currentAspect + 0.35;
        const wrapRange = span * 2.0;
        const progress = (t * bird.speed * 0.45 + bird.offset) % 1;
        const rawX = -span + progress * wrapRange - panX * 0.52 * 2.0;
        const x = -span + ((((rawX + span) % wrapRange) + wrapRange) % wrapRange);
        const y = bird.baseY + birdParallax + Math.sin(t * 0.65 + bird.flapPhase) * bird.ampY;
        const flap = Math.sin(t * bird.flapFreq + bird.flapPhase) * 0.58;
        bird.group.position.set(x, y, 0);
        bird.leftWing.rotation.z = -flap;
        bird.rightWing.rotation.z = flap;
        if (Math.abs(x) < currentAspect * 0.85 && Math.abs(y) < 0.95) {
          birdInView = true;
        }
      }

      const plane = computePlanePosition(t, currentAspect, scrollPagesCurrent + panY);
      const planeX = plane.x - panX * 0.34 * 2.0;
      planeMesh.visible = plane.visible;
      trailLine.visible = plane.visible;
      if (plane.visible) {
        planeMesh.position.set(planeX, plane.y, 0);
        const posAttr = trailGeo.getAttribute("position") as THREE.BufferAttribute;
        const colAttr = trailGeo.getAttribute("color") as THREE.BufferAttribute;
        for (let i = 0; i < TRAIL_POINTS; i++) {
          const back = (i / (TRAIL_POINTS - 1)) * 0.46;
          const fade = 1.0 - i / (TRAIL_POINTS - 1);
          posAttr.setXYZ(i, planeX - 0.015 - back, plane.y - back * 0.055, -0.05);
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
            ? "Cumulus horizon"
            : meteor.active
              ? "Meteor streak"
              : auroraOn && scrollCurrent < 0.42
                ? "Stratospheric aurora"
                : plane.visible && Math.abs(planeX) < currentAspect * 0.9
                  ? "Distant plane"
                  : birdInView
                    ? "Birds passing"
                    : scrollCurrent < 0.35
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
