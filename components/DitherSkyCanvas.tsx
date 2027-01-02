"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import {
  IMAGINATION_CYCLE_DURATION_SEC,
  IMAGINATION_LETTER_COUNT,
  IMAGINATION_RETRIGGER_MIN_SEC,
  buildDefaultLetterBounds,
  buildHeroWordmarkAtlas,
  clientToHeroLocalUv,
  computeHeroBoxRect,
  computeLetterHoverTargets,
  evaluateImaginationLetterCycle,
  uvBoundsToClientRect,
  type UvBounds,
} from "@/lib/hero-wordmark";
import { resolveAuroraMode } from "@/lib/sky-easter-egg";
import {
  ATMOSPHERE_CAM_POS,
  DEFAULT_DASHBOARD_PAGES,
  GROUND_CAM_POS,
  HANDOFF_PAN_START_DELAY_MS,
  LAND_SEAMLESS_THRESHOLD,
  PAN_START_DELAY_MS,
  PENDING_SKY_PAN_STORAGE_KEY,
  computeFooterLandingCamera,
  computePanEnvelope,
  getRealmCamPages,
  getRealmCamPos,
  normalizeRoutePath,
  resolveCameraPanPlan,
  resolveRouteRealm,
  writePendingSkyPan,
  type SkyRouteRealm,
} from "@/lib/sky-transitions";
import { useSky } from "./SkyContext";

const TRAIL_W = 256;
const TRAIL_H = 128;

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
  uniform float uCamPos;
  uniform float uCamPages;
  uniform float uHorizonTarget;
  uniform float uPaused;
  uniform float uSunBloom;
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

  // Smooth maximum for organic billowing cloud lobe fusion.
  float smax(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / max(k, 0.0001);
    return max(a, b) + h * h * k * 0.25;
  }

  // 3-octave domain-rotated billow FBM producing crisp cauliflower cumulus tufts at Bayer resolution.
  float billowFbm(vec2 p) {
    float value = 0.0;
    float amp = 0.56;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      float n = noise(p);
      float b = 1.0 - abs(n * 2.0 - 1.0);
      b = b * b * (1.5 - 0.5 * b);
      value += amp * b;
      p = rot * p * 2.12 + vec2(3.1, 7.4);
      amp *= 0.46;
    }
    return value;
  }

  // Diverse realistic cumulus formation with flat condensation base, wind shear, and cauliflower billows.
  float cumulusCluster(vec2 p, vec2 center, float size, float seed, float time) {
    vec2 rawQ = (p - center) / max(size, 0.001);
    if (abs(rawQ.x) > 2.55 || abs(rawQ.y) > 1.65) return 0.0;

    float stretch = 0.90 + 0.52 * hash21(vec2(seed, 4.1));
    float windShear = (hash21(vec2(seed, 5.7)) - 0.34) * 0.22;
    vec2 q = vec2((rawQ.x - max(0.0, rawQ.y + 0.12) * windShear) / stretch, rawQ.y);
    if (abs(q.x) > 2.15 || abs(q.y) > 1.45) return 0.0;

    float peakX = (hash21(vec2(seed, 1.3)) - 0.5) * 0.46;
    float peakH = 0.20 + hash21(vec2(seed, 1.9)) * 0.22;
    float leftH = -0.02 + hash21(vec2(seed, 2.7)) * 0.15;
    float rightH = -0.04 + hash21(vec2(seed, 3.5)) * 0.17;
    float midX = -peakX * 0.48 + (hash21(vec2(seed, 6.3)) - 0.5) * 0.26;
    float tailSign = hash21(vec2(seed, 7.9)) > 0.5 ? 1.0 : -1.0;

    // 6-lobe smooth-fused cumulus silhouette: flat shelf + towering turret + shoulders + leeward wisp.
    float bBase = 0.84 - length((q - vec2(0.0, -0.06)) * vec2(0.68, 1.55));
    float bCrown = 0.92 - length((q - vec2(peakX, peakH)) * vec2(0.92, 1.08));
    float bLeft = 0.84 - length((q - vec2(-0.56, leftH)) * vec2(0.92, 1.30));
    float bRight = 0.83 - length((q - vec2(0.56, rightH)) * vec2(0.90, 1.28));
    float bMid = 0.86 - length((q - vec2(midX, 0.11)) * vec2(0.86, 1.18));
    float bTail = 0.72 - length((q - vec2(tailSign * 0.94, -0.08)) * vec2(0.98, 1.65));

    float d = smax(bBase, bCrown, 0.22);
    d = smax(d, bLeft, 0.20);
    d = smax(d, bRight, 0.20);
    d = smax(d, bMid, 0.18);
    d = smax(d, bTail, 0.16);

    // Early reject empty sky pixels before evaluating any turbulence noise.
    if (d < 0.08) return 0.0;

    // Lightweight 1-octave convective curl warp + flat LCL condensation base.
    vec2 drift = vec2(seed * 6.7 + time * 0.010, seed * 2.9 - time * 0.004);
    float warpA = noise(q * vec2(2.4, 2.6) + drift);
    float warpB = noise(q * vec2(2.6, 2.4) - drift * 0.6 + vec2(5.2, 1.3));
    vec2 wq = q + vec2(warpA - 0.5, (warpB - 0.5) * 0.7) * 0.15;

    float basePlane = smoothstep(-0.30, -0.02, q.y + (warpA - 0.5) * 0.09);
    d *= mix(0.24, 1.0, basePlane);

    float billow = billowFbm(wq * vec2(2.9, 3.2) + drift);
    float micro = noise(wq * vec2(7.6, 8.0) + vec2(seed * 13.7, -time * 0.009));
    float topWeight = mix(0.26, 0.56, smoothstep(-0.18, 0.36, q.y));
    return d + (billow - 0.52) * topWeight + (micro - 0.50) * 0.14;
  }

  // Realistic volumetric cumulus shading with crisp sunlit contours and aerial perspective.
  vec4 shadeRealisticCloud(
    float density,
    float dLit,
    float verticalBias,
    float hazeMix,
    vec3 skyHazeCol,
    vec3 sunColor,
    vec3 midColor,
    vec3 shadowColor,
    vec3 deepColor
  ) {
    float edgeSoft = mix(0.115, 0.052, smoothstep(-0.18, 0.68, verticalBias));
    float alpha = smoothstep(0.415, 0.415 + edgeSoft, density);
    if (alpha <= 0.002) return vec4(0.0);

    // Sculpted billow normal contour + Beer-Lambert self-shadowing + powder forward scattering.
    float contourRelief = clamp((density - dLit) * 4.8 + 0.50, 0.0, 1.0);
    float sunOcc = clamp((dLit - 0.32) * 1.48 + (1.0 - clamp(verticalBias + 0.35, 0.0, 1.0)) * 0.25, 0.0, 1.35);
    float transmittance = exp(-sunOcc * 1.45);
    float thickness = max(density - 0.39, 0.0);
    float powder = 0.56 + 0.44 * (1.0 - exp(-thickness * 6.4));

    float heightLit = smoothstep(-0.26, 0.72, verticalBias);
    float directSun = clamp(
      contourRelief * 0.54 + transmittance * 0.34 + heightLit * 0.28 - 0.14,
      0.0,
      1.0
    ) * powder;

    // Distinct tonal contour transitions so volumetric billows stay sculpted under Bayer dithering.
    float bandShadow = smoothstep(0.18, 0.46, directSun);
    float bandMid = smoothstep(0.44, 0.70, directSun);
    float bandCrown = smoothstep(0.68, 0.90, directSun);

    float baseAO = (1.0 - smoothstep(-0.28, 0.16, verticalBias)) * smoothstep(0.44, 0.76, density);
    float creviceAO = (1.0 - smoothstep(0.14, 0.42, contourRelief)) * smoothstep(0.48, 0.78, density);

    vec3 col = mix(deepColor, shadowColor, clamp(0.30 + bandShadow * 0.70 - baseAO * 0.34, 0.0, 1.0));
    col = mix(col, midColor, bandMid);
    col = mix(col, sunColor, bandCrown);
    col = mix(col, deepColor, creviceAO * 0.30 + baseAO * 0.24);

    // Subtle sunlit silver-lining contour rim along upper billow edges.
    float rimEdge = smoothstep(0.415, 0.505, density) * (1.0 - smoothstep(0.515, 0.68, density));
    float silverLining = rimEdge * smoothstep(0.32, 0.84, contourRelief) * smoothstep(-0.06, 0.52, verticalBias);
    col = mix(col, sunColor, silverLining * 0.56);

    // Integrate distant cloud shadows into atmospheric sky haze.
    col = mix(col, skyHazeCol, hazeMix * (1.0 - bandCrown * 0.55));
    return vec4(clamp(col, 0.0, 1.0), alpha);
  }

  // World-space 2D tiled cloud spawning anchored to real altitude bounds (returns premultiplied RGBA).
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
    float hazeMix,
    vec3 skyHazeCol,
    vec3 sunColor,
    vec3 midColor,
    vec3 shadowColor,
    vec3 deepColor
  ) {
    // Early reject entire layer when pixel altitude is outside this cloud deck's vertical bounds.
    float padY = max(cellH * 1.1, baseSize * 2.2);
    if (worldP.y < minWorldY - padY || worldP.y > maxWorldY + padY) {
      return vec4(0.0);
    }

    float baseCellX = floor(worldP.x / cellW);
    float baseCellY = floor(worldP.y / cellH);
    vec2 sunDir = normalize(vec2(0.44, 0.90));
    vec4 accum = vec4(0.0);

    for (int ky = -1; ky <= 1; ky++) {
      for (int kx = -1; kx <= 1; kx++) {
        float ci = baseCellX + float(kx);
        float cj = baseCellY + float(ky);
        float exists = hash21(vec2(ci * 1.17 + seedBase, cj * 2.31 + seedBase * 1.93));
        if (exists < spawnThreshold) continue;

        float seed = ci * 17.3 + cj * 43.7 + seedBase * 31.1;
        float cx = (ci + 0.16 + 0.68 * hash21(vec2(seed, 0.5))) * cellW;
        float cy = (cj + 0.18 + 0.64 * hash21(vec2(seed, 1.7))) * cellH;
        if (cy > maxWorldY + 0.06 || cy < minWorldY - 0.06) continue;

        float topFade = 1.0 - smoothstep(maxWorldY - 0.16, maxWorldY + 0.05, cy);
        float botFade = smoothstep(minWorldY - 0.06, minWorldY + 0.18, cy);
        float altFade = topFade * botFade;
        if (altFade <= 0.01) continue;

        float sz = baseSize * (0.72 + 0.58 * hash21(vec2(seed, 3.3)));
        float d = cumulusCluster(worldP, vec2(cx, cy), sz, seed, time);
        if (d > 0.41) {
          float dLit = cumulusCluster(worldP + sunDir * (sz * 0.14), vec2(cx, cy), sz, seed, time);
          float vBias = clamp((worldP.y - cy) / max(sz * 0.62, 0.001) + 0.12, -0.45, 1.0);
          vec4 c = shadeRealisticCloud(
            d,
            dLit,
            vBias,
            hazeMix,
            skyHazeCol,
            sunColor,
            midColor,
            shadowColor,
            deepColor
          );
          float a = clamp(c.a * densityScale * altFade, 0.0, 1.0);
          // Premultiplied Porter-Duff over compositing prevents dark halo artifacts at partial opacity.
          accum.rgb = c.rgb * a + accum.rgb * (1.0 - a);
          accum.a = a + accum.a * (1.0 - a);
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

  // Asymmetric dynamic sculpted cumulus horizon range for the /gallery cloud sea.
  float footerCumulusRange(vec2 footUv, float aspect, float time) {
    float swayR = sin(time * 0.08) * 0.04 - time * 0.008;
    float swayL = sin(time * 0.065 + 1.4) * 0.03 + time * 0.006;
    vec2 p = vec2(footUv.x * aspect, footUv.y);

    // Dominant towering sunlit right massif.
    float r0 = cumulusCluster(p, vec2(0.88 * aspect + swayR, 0.34), 0.44, 9.4, time);
    float r1 = cumulusCluster(p, vec2(0.73 * aspect + swayR * 0.8, 0.20), 0.33, 17.8, time);
    float r2 = cumulusCluster(p, vec2(0.60 * aspect + swayR * 0.55, 0.07), 0.23, 27.3, time);
    float r3 = cumulusCluster(p, vec2(1.00 * aspect + swayR * 1.05, 0.45), 0.42, 31.7, time);
    float rightMassif = smax(smax(r0, r1, 0.14), smax(r2, r3, 0.14), 0.14);

    // Distinct lower stepped left bank with receding mid-left spire.
    float l0 = cumulusCluster(p, vec2(0.05 * aspect + swayL * 0.7, 0.17), 0.35, 4.2, time);
    float l1 = cumulusCluster(p, vec2(0.20 * aspect + swayL * 0.5, 0.10), 0.25, 11.1, time);
    float lSpire = cumulusCluster(p, vec2(0.29 * aspect + swayL, 0.24), 0.20, 21.5, time);
    float leftBank = smax(smax(l0, l1, 0.14), lSpire, 0.14);

    // Off-center sculpted low horizon shelf dipping into a sunlit valley at x = 0.44.
    float vx = (footUv.x - 0.44) * 3.1;
    float ridgeH = 0.14 + 0.15 * smoothstep(0.48, 0.96, footUv.x)
      + 0.07 * (1.0 - smoothstep(0.0, 0.36, footUv.x))
      - 0.08 * exp(-(vx * vx));
    float tex = billowFbm(p * vec2(3.8, 4.4) + vec2(-time * 0.012, 2.2));
    float fine = fbm(p * vec2(10.2, 10.8) + vec2(time * 0.010, 5.4));
    float baseShelf = (ridgeH - footUv.y) * 2.4 + 0.45 + (tex - 0.50) * 0.52 + (fine - 0.5) * 0.18;

    // Drifting low valley cloud wisp gliding left-to-right across the warm valley gap.
    float wispX = mod(time * 0.032 + 0.35, aspect + 0.9) - 0.45;
    float wisp = cumulusCluster(p, vec2(wispX, 0.05 + sin(time * 0.22) * 0.02), 0.16, 39.2, time);

    return smax(smax(rightMassif, leftBank, 0.12), max(baseShelf, wisp), 0.10);
  }

  // High fair-weather cumulus clusters floating serenely ABOVE the meadow ridge line (never behind hills).
  float meadowCumulusFormation(vec2 mUv, float aspect, float time) {
    if (mUv.y < 0.42 || mUv.y > 1.05) return 0.0;
    float driftSlow = sin(time * 0.045) * 0.045;
    float driftAlt = sin(time * 0.038 + 1.9) * 0.035;
    vec2 p = vec2(mUv.x * aspect, mUv.y);

    // Sunlit right-sky fair-weather cumulus massif hovering clearly above the right hillside.
    float c0 = cumulusCluster(p, vec2(0.80 * aspect + driftSlow, 0.65), 0.21, 14.6, time);
    float c1 = cumulusCluster(p, vec2(0.95 * aspect + driftSlow * 0.8, 0.61), 0.17, 23.2, time);
    float c2 = cumulusCluster(p, vec2(0.65 * aspect + driftSlow * 1.1, 0.72), 0.135, 34.8, time);
    float rightGroup = smax(smax(c0, c1, 0.15), c2, 0.14);

    // Subtle high-altitude fair-weather puffs balancing the upper-left and upper-mid sky.
    float cLeft = cumulusCluster(p, vec2(0.14 * aspect + driftAlt, 0.84), 0.115, 7.3, time);
    float cFar = cumulusCluster(p, vec2(0.45 * aspect - driftAlt * 0.7, 0.86), 0.095, 42.1, time);

    float combined = max(rightGroup, max(cLeft, cFar));
    // Softly keep fair-weather bases cleanly above the distant meadow horizon line.
    float horizonClear = smoothstep(0.44, 0.54, mUv.y);
    return combined * mix(0.25, 1.0, horizonClear);
  }

  // Deep outer space galaxy band, off-center spiral galaxy, layered nebulas, and 3-tier stars.
  vec3 deepSpaceLayer(vec2 rawUv, float aspect, float deepPanY, vec2 parallax, vec2 wanderPan, float time) {
    vec2 uv = rawUv;
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
    vec2 sp = p + parallax * 0.22 + vec2(wanderPan.x * 0.26, -wanderPan.y * 0.26 - deepPanY);

    // Rich cosmic obsidian-indigo void.
    vec3 col = mix(vec3(0.008, 0.009, 0.032), vec3(0.003, 0.005, 0.016), smoothstep(0.0, 0.95, length(p * vec2(0.8, 1.15))));

    // Diagonal Milky Way galactic band with dust lanes and warm core glow.
    float ang = -0.46;
    float ca = cos(ang);
    float sa = sin(ang);
    vec2 rot = vec2(sp.x * ca - sp.y * sa, sp.x * sa + sp.y * ca);
    float bandEnv = exp(-(rot.y * rot.y) * 9.5);
    float bandWarp = fbm(rot * vec2(2.6, 5.2) + vec2(time * 0.005, 3.1));
    float dustLane = smoothstep(0.42, 0.72, fbm(rot * vec2(4.8, 9.2) - vec2(time * 0.004, 1.7)));
    float mwCore = exp(-dot(rot - vec2(-0.18, 0.02), rot - vec2(-0.18, 0.02)) * 5.2);

    vec3 mwOuter = vec3(0.07, 0.14, 0.36);
    vec3 mwInner = vec3(0.24, 0.16, 0.44);
    vec3 mwCoreCol = vec3(0.76, 0.64, 0.52);
    float mwDensity = bandEnv * (0.36 + 0.64 * bandWarp) * mix(1.0, 0.42, dustLane * 0.75);
    col += mix(mwOuter, mwInner, smoothstep(0.35, 0.75, bandWarp)) * mwDensity * 0.55;
    col += mwCoreCol * mwCore * bandEnv * 0.24;

    // Domain-warped cosmic nebulas capped for crisp foreground card legibility.
    vec2 nebUv = sp * 1.65 + vec2(time * 0.006, -time * 0.004);
    float w1 = fbm(nebUv * 1.45 + vec2(2.4, 5.1));
    float w2 = fbm(nebUv * 1.75 - vec2(w1 * 1.2, 1.9));
    vec2 q = nebUv + vec2(w1 - 0.5, w2 - 0.5) * 0.78;

    float nebMag = smoothstep(0.42, 0.80, fbm(q * 1.6 + vec2(1.2, 4.3)))
      * exp(-dot(sp - vec2(-0.34, 0.14), sp - vec2(-0.34, 0.14)) * 2.1);
    float nebTeal = smoothstep(0.44, 0.82, fbm(q * 1.9 - vec2(3.7, 0.8)))
      * exp(-dot(sp - vec2(0.38, -0.18), sp - vec2(0.38, -0.18)) * 2.3);
    float nebCobalt = smoothstep(0.36, 0.78, fbm(q * 1.35 + vec2(6.1, -2.5)));

    col += vec3(0.36, 0.11, 0.46) * nebMag * 0.48;
    col += vec3(0.06, 0.30, 0.38) * nebTeal * 0.44;
    col += vec3(0.06, 0.16, 0.42) * nebCobalt * bandEnv * 0.40;

    // Distinct distant spiral galaxy nestled in the upper-right sky.
    vec2 gPos = (sp - vec2(0.42 * min(aspect, 1.65) * 0.62, 0.23)) * vec2(1.0, 1.75);
    float gR = length(gPos);
    if (gR < 0.45) {
      float gAng = atan(gPos.y, gPos.x);
      float spiral = 0.5 + 0.5 * sin(gAng * 2.0 - gR * 22.0 + time * 0.08 + fbm(gPos * 8.0) * 1.4);
      float gArm = pow(spiral, 2.2) * exp(-gR * 9.5) * smoothstep(0.01, 0.08, gR);
      float gCore = exp(-gR * gR * 260.0);
      col += mix(vec3(0.28, 0.52, 0.96), vec3(0.76, 0.48, 0.95), gR * 3.0) * gArm * 0.62;
      col += vec3(1.0, 0.94, 0.82) * gCore * 0.92;
    }

    // Center quiet vignette so star-map labels and galaxy beacons stay readable.
    float cardQuiet = exp(-dot(p * vec2(0.75, 1.05), p * vec2(0.75, 1.05)) * 2.8);
    col *= mix(1.0, 0.78, cardQuiet);

    // 3-tier twinkling starfield + dense dust along the Milky Way band.
    vec2 sCoord = vec2(uv.x * aspect + parallax.x * 0.32 + wanderPan.x * 0.48, uv.y - deepPanY * 0.36 - wanderPan.y * 0.48);
    col += starfieldLayer(sCoord * 1.05, time, 1.0) * 0.95;

    vec2 gDust = sCoord * 108.0;
    vec2 cDust = floor(gDust);
    vec2 fDust = fract(gDust);
    float sd = hash21(cDust + 19.3);
    if (sd > mix(0.93, 0.72, bandEnv)) {
      vec2 pd = vec2(0.2 + 0.6 * hash21(cDust + 4.1), 0.2 + 0.6 * hash21(cDust + 8.9));
      float dd = length(fDust - pd);
      float tw = 0.68 + 0.32 * sin(time * (1.1 + sd * 2.5) + sd * 50.0);
      vec3 dCol = mix(vec3(0.68, 0.82, 1.0), vec3(1.0, 0.92, 0.82), hash21(cDust + 29.7));
      col += dCol * smoothstep(0.22, 0.04, dd) * tw * (0.28 + 0.42 * bandEnv);
    }

    // Rare bright beacon stars with subtle cross glints.
    vec2 gBright = sCoord * 9.0;
    vec2 cB = floor(gBright);
    vec2 fB = fract(gBright);
    float sb = hash21(cB + 71.1);
    if (sb > 0.92) {
      vec2 pb = vec2(0.22 + 0.56 * hash21(cB + 1.9), 0.22 + 0.56 * hash21(cB + 6.3));
      vec2 delta = fB - pb;
      float db = length(delta);
      float cellMask = smoothstep(0.22, 0.04, db);
      float glint = (exp(-abs(delta.x) * 38.0) * exp(-abs(delta.y) * 9.0)
        + exp(-abs(delta.y) * 38.0) * exp(-abs(delta.x) * 9.0)) * cellMask;
      float twB = 0.8 + 0.2 * sin(time * (1.3 + sb) + sb * 31.4);
      vec3 bCol = mix(vec3(0.76, 0.92, 1.0), vec3(1.0, 0.95, 0.82), hash21(cB + 83.5));
      col += bCol * (smoothstep(0.10, 0.015, db) + glint * 0.28) * twB * 0.72;
    }

    return clamp(col, 0.0, 0.88);
  }

  float segDist(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
    return length(pa - ba * h);
  }

  float farHillHeight(float x) {
    return 0.305 + 0.055 * sin(x * 3.1 - 1.55) + 0.015 * cos(x * 6.0);
  }

  float midHillHeight(float x) {
    float dx = x - 0.77;
    return 0.255 + 0.115 * exp(-(dx * dx) * 14.0) + 0.018 * sin(x * 3.6 - 0.4);
  }

  float mainHillHeight(float x) {
    float dx = x - 0.44;
    return 0.18 + 0.232 * exp(-(dx * dx) * 4.9) + 0.014 * sin(x * 3.2 + 0.5) + 0.008 * cos(x * 6.8 - 0.3);
  }

  float foreHillHeight(float x) {
    // Sweeping warm golden-amber foreground slope sloping diagonally down-right from lower-left.
    return max(-0.05, 0.215 - x * 0.36 + 0.018 * sin(x * 5.2 + 0.3));
  }

  float taperedBranch(vec2 p, vec2 a, vec2 b, float rA, float rB) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.00001), 0.0, 1.0);
    return length(pa - ba * h) - mix(rA, rB, h);
  }

  float realisticTreeWood(vec2 p, float sway) {
    float d = 1.0;
    // Grounded root flare anchoring into the grassy crest
    d = min(d, taperedBranch(p, vec2(-0.0046, -0.0038), vec2(-0.0008, 0.0052), 0.0012, 0.0023));
    d = min(d, taperedBranch(p, vec2(0.0049, -0.0035), vec2(0.0010, 0.0052), 0.0012, 0.0023));
    // Organic subtly curved main trunk
    vec2 midT = vec2(-0.0006 + sway * 0.28, 0.0145);
    vec2 topT = vec2(0.0008 + sway * 0.65, 0.0265);
    d = min(d, taperedBranch(p, vec2(0.0, -0.0042), midT, 0.0035, 0.0024));
    d = min(d, taperedBranch(p, midT, topT, 0.0024, 0.00185));
    // Primary and secondary forked boughs reaching into the broadleaf crown
    vec2 lFork = vec2(-0.0085 + sway * 0.80, 0.0300);
    vec2 rFork = vec2(0.0095 + sway * 0.84, 0.0305);
    d = min(d, taperedBranch(p, vec2(0.0002 + sway * 0.52, 0.0215), lFork, 0.00155, 0.00105));
    d = min(d, taperedBranch(p, lFork, vec2(-0.0165 + sway * 1.02, 0.0385), 0.00102, 0.00048));
    d = min(d, taperedBranch(p, lFork, vec2(-0.0235 + sway * 1.06, 0.0315), 0.00088, 0.00035));
    d = min(d, taperedBranch(p, vec2(0.0008 + sway * 0.58, 0.0222), rFork, 0.00152, 0.00102));
    d = min(d, taperedBranch(p, rFork, vec2(0.0175 + sway * 1.05, 0.0390), 0.00098, 0.00046));
    d = min(d, taperedBranch(p, rFork, vec2(0.0245 + sway * 1.12, 0.0320), 0.00085, 0.00034));
    // Central leader and upper sunlit fork
    vec2 cMid = vec2(-0.0004 + sway * 0.90, 0.0355);
    d = min(d, taperedBranch(p, topT, cMid, 0.00135, 0.00088));
    d = min(d, taperedBranch(p, cMid, vec2(-0.0038 + sway * 1.18, 0.0465), 0.00082, 0.00038));
    d = min(d, taperedBranch(p, cMid, vec2(0.0078 + sway * 1.24, 0.0470), 0.00078, 0.00035));
    return d;
  }

  float smallTreeCanopy(vec2 pa, float time, float alive) {
    float sway = alive * (sin(time * 1.55) * 0.0018 + sin(time * 2.85) * 0.0006);
    vec2 windShift = vec2(sway * smoothstep(0.020, 0.062, pa.y), 0.0);
    vec2 p = pa - windShift;
    float d = 0.0;
    // 11 asymmetric broadleaf foliage clusters creating a natural mature meadow crown
    d = max(d, 1.0 - length((p - vec2(-0.0245, 0.0320)) / vec2(0.0138, 0.0094)));
    d = max(d, 1.0 - length((p - vec2(-0.0175, 0.0422)) / vec2(0.0155, 0.0124)));
    d = max(d, 1.0 - length((p - vec2(-0.0095, 0.0338)) / vec2(0.0118, 0.0088)));
    d = max(d, 1.0 - length((p - vec2(0.0248, 0.0324)) / vec2(0.0142, 0.0098)));
    d = max(d, 1.0 - length((p - vec2(0.0172, 0.0430)) / vec2(0.0158, 0.0128)));
    d = max(d, 1.0 - length((p - vec2(0.0102, 0.0342)) / vec2(0.0120, 0.0090)));
    d = max(d, 1.0 - length((p - vec2(0.0004, 0.0428)) / vec2(0.0176, 0.0144)));
    d = max(d, 1.0 - length((p - vec2(-0.0098, 0.0528)) / vec2(0.0142, 0.0114)));
    d = max(d, 1.0 - length((p - vec2(0.0096, 0.0538)) / vec2(0.0148, 0.0118)));
    d = max(d, 1.0 - length((p - vec2(-0.0008, 0.0602)) / vec2(0.0124, 0.0098)));
    d = max(d, 1.0 - length((p - vec2(0.0290, 0.0388)) / vec2(0.0084, 0.0066)));
    // Multi-scale serrated leafy fringe breakup and subtle dappled sky-peek holes
    float leafMacro = fbm(p * 82.0 - vec2(time * 0.24 * alive, 1.3));
    float leafMicro = fbm(p * 192.0 + vec2(3.7 - time * 0.40 * alive, 2.1));
    float fringe = (leafMacro - 0.48) * 0.28 + (leafMicro - 0.50) * 0.20;
    float lowerGapZone = smoothstep(0.025, 0.033, p.y) * smoothstep(0.048, 0.037, p.y) * (1.0 - smoothstep(0.004, 0.020, abs(p.x)));
    float skyPeek = smoothstep(0.62, 0.78, 1.0 - leafMicro) * lowerGapZone * 0.34;
    return d + fringe - skyPeek;
  }

  vec4 meadowWildflowers(
    vec2 worldP,
    float aspect,
    float hillDepth,
    float gridDensity,
    float patchThreshold,
    float bloomThreshold,
    float time,
    float alive
  ) {
    vec2 sp = vec2(worldP.x * aspect, worldP.y) * gridDensity;
    vec2 cellId = floor(sp);
    vec2 f = fract(sp);
    float patchN = fbm(cellId * 0.21 + vec2(3.17, 7.43));
    float hExist = hash21(cellId + vec2(17.3, 9.1));
    if (patchN < patchThreshold || hExist < bloomThreshold) {
      return vec4(0.0);
    }
    vec2 jitter = vec2(
      0.24 + 0.52 * hash21(cellId + vec2(1.7, 4.9)),
      0.24 + 0.52 * hash21(cellId + vec2(8.3, 2.6))
    );
    float sway = sin(time * 1.85 * alive + cellId.x * 1.37 + cellId.y * 0.91) * 0.085;
    vec2 d = f - (jitter + vec2(sway, 0.0));
    float dist = length(d);
    float hCol = hash21(cellId + vec2(53.1, 29.7));
    float hSize = hash21(cellId + vec2(11.9, 61.3));
    float depthScale = 1.0 - hillDepth * 0.22;
    float baseR = (0.15 + hSize * 0.095) * depthScale;
    float ang = atan(d.y, d.x);
    float petalR = baseR * (0.86 + 0.17 * cos(ang * 5.0 + hCol * 6.28318));
    float blossom = 1.0 - smoothstep(petalR * 0.52, petalR, dist);
    if (blossom <= 0.002) {
      return vec4(0.0);
    }
    float centerMask = 1.0 - smoothstep(baseR * 0.24, baseR * 0.44, dist);
    vec3 petalCol = vec3(1.0, 0.99, 0.94);
    vec3 coreCol = vec3(0.99, 0.78, 0.14);
    if (hCol > 0.36 && hCol <= 0.62) {
      petalCol = vec3(1.0, 0.87, 0.18);
      coreCol = vec3(0.94, 0.54, 0.08);
    } else if (hCol > 0.62 && hCol <= 0.82) {
      petalCol = vec3(0.58, 0.84, 1.0);
      coreCol = vec3(1.0, 0.93, 0.54);
    } else if (hCol > 0.82) {
      petalCol = vec3(1.0, 0.66, 0.76);
      coreCol = vec3(1.0, 0.88, 0.44);
    }
    vec3 flowerRgb = mix(petalCol, coreCol, centerMask * 0.85);
    flowerRgb = mix(flowerRgb, vec3(1.0, 0.97, 0.76), uSunBloom * 0.22);
    float alpha = blossom * (0.86 + 0.14 * (1.0 - hillDepth));
    return vec4(flowerRgb, alpha);
  }

  vec3 groundMeadowLayer(
    vec3 skyCol,
    vec2 uv,
    float aspect,
    float camPos,
    vec2 par,
    float time,
    float alive
  ) {
    // Linear continuous vertical rise across 1.00 -> 1.62 with zero dead pause zones.
    float panT = clamp((camPos - 1.00) / 0.62, 0.0, 1.0);
    float groundRise = (1.0 - panT) * 0.72;
    vec2 gUv = vec2(uv.x, uv.y + groundRise);
    vec3 col = skyCol;

    // 1. Far misty blue-green hills on the right horizon
    float fx = gUv.x + par.x * 0.22;
    float fh = farHillHeight(fx);
    if (gUv.y < fh + 0.008) {
      float fMask = 1.0 - smoothstep(fh - 0.003, fh + 0.003, gUv.y);
      float fDepth = clamp((fh - gUv.y) / 0.16, 0.0, 1.0);
      float fFurrow = 0.5 + 0.5 * sin((fh - gUv.y) * 185.0 + fx * 6.0);
      vec3 fCol = mix(vec3(0.20, 0.50, 0.42), vec3(0.08, 0.24, 0.26), smoothstep(0.0, 0.9, fDepth));
      fCol = mix(fCol, vec3(0.38, 0.64, 0.34), smoothstep(0.022, 0.0, fh - gUv.y) * 0.48 + fFurrow * 0.06);
      col = mix(col, fCol, fMask);
    }

    // 2. Mid-right golden-olive rolling hillside
    float mx = gUv.x + par.x * 0.38;
    float mh = midHillHeight(mx);
    if (gUv.y < mh + 0.008) {
      float mMask = 1.0 - smoothstep(mh - 0.003, mh + 0.003, gUv.y);
      float mDepth = clamp((mh - gUv.y) / 0.20, 0.0, 1.0);
      float mFurrow = pow(0.5 + 0.5 * sin((mh - gUv.y) * 195.0 - mx * 7.0), 2.0);
      float mSun = smoothstep(0.08, 0.0, mh - gUv.y) * smoothstep(0.56, 0.86, mx);
      vec3 mCol = mix(vec3(0.32, 0.52, 0.18), vec3(0.11, 0.23, 0.11), smoothstep(0.0, 0.9, mDepth));
      mCol = mix(mCol, vec3(0.76, 0.72, 0.24), mSun * 0.62 + mFurrow * 0.12 * (1.0 - mDepth));
      vec4 mFl = meadowWildflowers(vec2(mx, mh - gUv.y), aspect, mDepth, 84.0, 0.48, 0.74, time, alive);
      float mFlEdge = smoothstep(0.010, 0.032, mh - gUv.y);
      mCol = mix(mCol, mFl.rgb, mFl.a * mFlEdge * 0.58);
      col = mix(col, mCol, mMask);
    }

    // 3. Main sweeping golden-green hillside with contoured grass furrows and wildflowers
    float tx = 0.50;
    float gx = gUv.x + par.x * 0.58;
    float mainH = mainHillHeight(gx);
    float treeBaseY = mainHillHeight(tx);
    vec2 treeBase = vec2(tx - par.x * 0.58, treeBaseY - 0.005);

    if (gUv.y < mainH + 0.008) {
      float hMask = 1.0 - smoothstep(mainH - 0.003, mainH + 0.003, gUv.y);
      float hDepth = clamp((mainH - gUv.y) / 0.38, 0.0, 1.0);
      float slope = (mainHillHeight(gx + 0.02) - mainHillHeight(gx - 0.02)) * 25.0;
      // Iconic contoured parallel grass rows curving over the rolling hill.
      float furrowWave = 0.5 + 0.5 * sin((mainH - gUv.y) * 215.0 + gx * 9.5 + sin(gx * 4.5) * 1.4);
      float furrowSharp = smoothstep(0.60, 0.92, furrowWave);
      // Sunlight strikes the right-facing crest warmly while the left slope sits in deep mossy shadow.
      float sunSide = smoothstep(0.28, 0.66, gx) * (1.0 - smoothstep(0.0, 0.26, hDepth));
      float crestRim = smoothstep(0.045, 0.0, mainH - gUv.y) * smoothstep(0.20, 0.85, gx);
      float shadeSide = clamp((0.52 - gx) * 1.65 + hDepth * 0.85 - slope * 0.15, 0.0, 1.0);
      // Subtle rightward traveling wind shimmer across the sunlit grass rows.
      float windPass = pow(0.5 + 0.5 * sin(gx * 8.5 - time * 1.65 * alive + (mainH - gUv.y) * 18.0), 4.0);
      vec3 gGold = vec3(0.84, 0.72, 0.22);
      vec3 gOlive = vec3(0.46, 0.56, 0.16);
      vec3 gMoss = vec3(0.18, 0.31, 0.10);
      vec3 gDeep = vec3(0.07, 0.16, 0.08);
      vec3 gCol = mix(gOlive, gMoss, smoothstep(0.12, 0.68, shadeSide));
      gCol = mix(gCol, gDeep, smoothstep(0.62, 1.0, hDepth));
      gCol = mix(gCol, gGold, clamp(sunSide * 0.72 + crestRim * 0.65 + windPass * 0.16 * (1.0 - hDepth), 0.0, 0.92));
      // Warm sunlit wash across the rolling crest on contact hover (smooth, never repeating).
      gCol = mix(gCol, vec3(0.98, 0.91, 0.50), clamp((sunSide * 0.55 + crestRim * 0.72) * uSunBloom * 0.44, 0.0, 0.48));
      // Furrow ridge contrast + tiny warm sunlit grass tips
      gCol = mix(gCol * 0.78, gCol * 1.18 + vec3(0.05, 0.04, 0.0), furrowSharp);
      float seedCell = hash21(floor(vec2(gx * 165.0, (mainH - gUv.y) * 120.0)));
      float seedSpeck = step(0.962, seedCell) * (1.0 - hDepth * 0.8);
      gCol = mix(gCol, vec3(0.96, 0.92, 0.62), seedSpeck * 0.72);
      // Natural dappled tree shadow trailing LEFT downslope along the crest.
      vec2 shDelta = (vec2(gx, gUv.y) - vec2(tx - 0.058, treeBaseY - 0.011)) * vec2(aspect * 1.22, 11.0);
      float treeShadow = exp(-dot(shDelta, shDelta) * 26.0);
      float trunkContact = exp(-dot((vec2(gx, gUv.y) - vec2(tx - 0.006, treeBaseY - 0.004)) * vec2(aspect * 4.5, 28.0), (vec2(gx, gUv.y) - vec2(tx - 0.006, treeBaseY - 0.004)) * vec2(aspect * 4.5, 28.0)) * 22.0);
      gCol = mix(gCol, vec3(0.05, 0.13, 0.06), clamp(treeShadow * 0.54 + trunkContact * 0.42, 0.0, 0.68));
      // Clustered sunlit wildflowers swaying across the hillside below the ridge line
      vec4 hFl = meadowWildflowers(vec2(gx, mainH - gUv.y), aspect, hDepth, 52.0, 0.41, 0.60, time, alive);
      float hFlMask = smoothstep(0.012, 0.042, mainH - gUv.y) * smoothstep(0.008, 0.026, abs(gx - tx));
      vec3 hFlRgb = mix(hFl.rgb, hFl.rgb * 0.56, clamp(treeShadow * 0.72 + shadeSide * 0.22, 0.0, 0.75));
      gCol = mix(gCol, hFlRgb, hFl.a * hFlMask * 0.90);
      col = mix(col, gCol, hMask);
    }

    // 4. Realistic small lone broadleaf tree perched cleanly on the central crest
    vec2 tRel = vec2((gUv.x - treeBase.x) * aspect, gUv.y - treeBase.y);
    if (abs(tRel.x) < 0.068 && tRel.y > -0.008 && tRel.y < 0.092) {
      float sway = alive * (sin(time * 1.55) * 0.0014 + sin(time * 2.85) * 0.00045);
      // 4a. Tapered trunk, root flare, and forked boughs with sunlit bark shading
      float woodD = realisticTreeWood(tRel, sway);
      float woodMask = 1.0 - smoothstep(-0.0003, 0.0011, woodD);
      if (woodMask > 0.005) {
        float barkGrain = fbm(tRel * vec2(260.0, 68.0));
        float barkSun = smoothstep(-0.0022, 0.0024, tRel.x) * (1.0 - smoothstep(0.019, 0.032, tRel.y) * 0.65);
        vec3 barkShade = vec3(0.09, 0.065, 0.045);
        vec3 barkMid = vec3(0.20, 0.14, 0.09);
        vec3 barkLit = vec3(0.35, 0.25, 0.16);
        vec3 barkCol = mix(barkShade, barkMid, 0.42 + barkGrain * 0.55);
        barkCol = mix(barkCol, barkLit, barkSun * (0.65 + barkGrain * 0.35));
        col = mix(col, barkCol, woodMask);
      }

      // 4b. Multi-cluster broadleaf foliage with serrated fringe and directional sunlight
      float dCan = smallTreeCanopy(tRel, time, alive);
      if (dCan > 0.13) {
        float dCanUpRight = smallTreeCanopy(tRel + vec2(0.0044, 0.0054), time, alive);
        float cAlpha = smoothstep(0.13, 0.24, dCan);
        // Allow inner lower limbs to peek naturally through the crown crotch
        float branchPeek = woodMask * smoothstep(0.035, 0.022, tRel.y) * 0.52;
        cAlpha *= (1.0 - branchPeek);
        float leafStipple = fbm(tRel * 210.0 + vec2(1.9, 4.3));
        float crownAO = smoothstep(0.022, 0.042, tRel.y) * 0.68 + 0.32;
        float sunSlope = (dCan - dCanUpRight) * 3.4;
        float litVal = clamp(
          sunSlope + (tRel.y - 0.035) * 18.0 + tRel.x * 16.0 + (leafStipple - 0.5) * 0.46,
          -0.55,
          1.05
        );
        vec3 leafDeep = vec3(0.045, 0.145, 0.075);
        vec3 leafShadow = vec3(0.10, 0.27, 0.11);
        vec3 leafMid = vec3(0.24, 0.47, 0.15);
        vec3 leafSun = vec3(0.64, 0.69, 0.21);
        vec3 leafRim = vec3(0.92, 0.88, 0.38);
        vec3 leafCol = mix(leafDeep, leafShadow, smoothstep(-0.42, -0.04, litVal) * crownAO);
        leafCol = mix(leafCol, leafMid, smoothstep(-0.08, 0.28, litVal));
        leafCol = mix(leafCol, leafSun, smoothstep(0.28, 0.64, litVal));
        leafCol = mix(leafCol, leafRim, smoothstep(0.68, 0.96, litVal));
        // Warm sunlit rim bloom on interactive meadow hover
        leafCol = mix(leafCol, vec3(1.0, 0.96, 0.66), smoothstep(0.45, 0.92, litVal) * uSunBloom * 0.40);
        col = mix(col, leafCol, cAlpha);
      }
    }

    // 5. Foreground lower-left warm golden-amber grass slope with bright grass-seed tips and close wildflowers
    float bx = gUv.x + par.x * 0.84;
    float foreH = foreHillHeight(bx);
    if (gUv.y < foreH + 0.03) {
      float fMask = 1.0 - smoothstep(foreH - 0.004, foreH + 0.006, gUv.y);
      float fDepth = clamp((foreH - gUv.y) / 0.22, 0.0, 1.0);
      vec3 fCol = mix(vec3(0.76, 0.56, 0.14), vec3(0.28, 0.22, 0.06), smoothstep(0.0, 0.92, fDepth));
      float bladeN = hash21(floor(vec2(bx * 210.0, gUv.y * 95.0)));
      float tip = step(0.89, bladeN) * (1.0 - fDepth * 0.65);
      fCol = mix(fCol, vec3(0.95, 0.86, 0.42), tip * 0.62);
      vec4 foreFl = meadowWildflowers(vec2(bx, foreH - gUv.y), aspect, fDepth, 32.0, 0.36, 0.54, time, alive);
      float foreFlMask = smoothstep(0.008, 0.032, foreH - gUv.y);
      fCol = mix(fCol, foreFl.rgb, foreFl.a * foreFlMask * 0.95);
      col = mix(col, fCol, fMask);
    }

    // 6. Realistic aerodynamic wind ribbons sweeping over the rolling hills with organic laminar waves, gust breathing, and soft curled tails
    float windVis = smoothstep(0.22, 0.92, panT);
    if (windVis > 0.01) {
      float hillLift = mainHillHeight(clamp(gUv.x + 0.14, 0.0, 1.0));
      for (int k = 0; k < 7; k++) {
        float fk = float(k);
        float layerDepth = fract(fk * 0.37 + 0.19);
        float speed = mix(0.11, 0.22, layerDepth);
        float period = 1.95 + mod(fk, 3.0) * 0.42;
        float gustPhase = time * 0.38 * alive + fk * 1.9;
        float drift = time * speed * alive + sin(gustPhase) * 0.032;
        float headX = mod(drift + fk * 0.39, period) - 0.38;

        float streakLen = mix(0.20, 0.38, fract(fk * 0.61 + 0.13));
        float relX = gUv.x - headX;
        float u = -relX / streakLen; // 0 at leading nose, 1 at trailing tail
        if (u < 0.0 || u > 1.0) continue;

        // Smooth aerodynamic streamline following the hill crest plus multi-harmonic flow turbulence.
        float baseY = 0.34 + fract(fk * 0.29 + 0.11) * 0.50;
        float crestFollow = (hillLift - 0.34) * mix(0.22, 0.56, 1.0 - layerDepth);
        float primaryWave = sin(gUv.x * (5.2 + mod(fk, 3.0) * 1.4) - time * (0.72 + layerDepth * 0.45) * alive + fk * 2.3) * 0.022;
        float secondaryWave = sin(gUv.x * 11.5 - time * 1.35 * alive + fk * 4.7) * 0.0075;
        float flowDrift = (fbm(vec2(gUv.x * 2.4 - time * 0.14 * alive + fk, fk * 3.1)) - 0.5) * 0.026;
        // Subtle upward curl at the trailing tail of alternating wind ribbons.
        float curlSign = mod(fk, 2.0) < 0.5 ? 1.0 : -0.65;
        float tailCurl = pow(smoothstep(0.58, 1.0, u), 2.1) * 0.024 * curlSign * (0.65 + 0.35 * sin(gustPhase + 1.1));
        float downslope = relX * (-0.11 - layerDepth * 0.07);

        float curveY = baseY + crestFollow + downslope + primaryWave + secondaryWave + flowDrift + tailCurl;
        float dy = abs(gUv.y - curveY);

        // Tapered aerodynamic profile: fine leading edge, fuller body, gossamer feathered tail.
        float noseTaper = smoothstep(0.0, 0.14, u);
        float tailTaper = pow(1.0 - smoothstep(0.28, 1.0, u), 1.35);
        float breath = 0.72 + 0.28 * sin(u * 6.2831 - time * 1.4 * alive + fk * 1.7);
        float profile = noseTaper * tailTaper * breath;

        float coreWidth = mix(0.00055, 0.00145, profile) * mix(0.75, 1.18, layerDepth);
        float core = 1.0 - smoothstep(coreWidth * 0.55, coreWidth * 1.65, dy);
        float halo = (1.0 - smoothstep(coreWidth * 1.1, coreWidth * 5.2, dy)) * 0.28;
        float strength = (core + halo) * profile * mix(0.42, 0.84, layerDepth) * windVis;

        vec3 windCol = mix(vec3(0.86, 0.95, 1.0), vec3(1.0, 1.0, 1.0), core);
        col = mix(col, windCol, clamp(strength, 0.0, 0.88));
      }
    }

    return col;
  }

  void main() {
    // Lock sky sampling cleanly to stationary screen coordinates so the Bayer dither never slips.
    float idleAlive = 1.0 - step(0.5, uPaused);
    vec2 uv = vUv;

    vec2 parallax = uPointer * 0.01;
    float camPos = uCamPos;
    float sc = clamp(camPos, 0.0, 1.0);
    // Continuous linear-weighted altitude blends avoid flat stalling zones between sky realms.
    float entry = clamp((camPos - 0.04) / 0.54, 0.0, 1.0);
    float tropo = clamp((camPos - 0.42) / 0.58, 0.0, 1.0);
    float spaceMix = clamp((-camPos) / 0.38, 0.0, 1.0);
    float groundActive = clamp((camPos - 0.96) / 0.08, 0.0, 1.0);
    float meadowSkyMix = clamp((camPos - 0.92) / 0.68, 0.0, 1.0);
    float horizonMode = clamp(uHorizonTarget, 0.0, 1.0) * clamp((sc - 0.38) / 0.60, 0.0, 1.0) * (1.0 - meadowSkyMix);

    // Outer space (sc = 0) descends into stratosphere (entry), troposphere (tropo), then open meadow sky.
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

    // Rich saturated cobalt-cerulean sky matching the reference meadow horizon.
    zenithTop = mix(zenithTop, vec3(0.00, 0.25, 0.66), meadowSkyMix);
    midTop = mix(midTop, vec3(0.02, 0.39, 0.80), meadowSkyMix);
    horizonTop = mix(horizonTop, vec3(0.09, 0.50, 0.88), meadowSkyMix);

    vec3 sky = mix(horizonTop, midTop, smoothstep(0.02, 0.48, uv.y));
    sky = mix(sky, zenithTop, smoothstep(0.42, 0.98, uv.y));

    // Sweeping bottom stratosphere limb pans smoothly down off screen when ascending to space,
    // and up off screen when descending toward the cumulus horizon.
    float limbActive = (1.0 - clamp((sc - 0.16) / 0.56, 0.0, 1.0)) * (1.0 - uCloudSea);
    float limbY = uv.y - uCamPages * 0.52;
    float limbH = limbHeight(uv.x + parallax.x * 0.25, uTime);
    float limbDy = limbY - limbH;

    // Crisp multi-layer starfield strictly in dark outer space above the atmosphere.
    float starVis = (1.0 - clamp((sc - 0.06) / 0.42, 0.0, 1.0)) * (1.0 - uCloudSea) * (1.0 - spaceMix * 0.65);
    if (starVis > 0.005) {
      vec2 sUv = vec2(uv.x * uAspect + parallax.x * 0.15, uv.y - uCamPages * 0.18);
      float heroTextZone = smoothstep(0.20, 0.34, uv.x) * (1.0 - smoothstep(0.66, 0.80, uv.x))
        * smoothstep(0.48, 0.58, uv.y) * (1.0 - smoothstep(0.76, 0.88, uv.y));
      float heroDamp = mix(1.0, 0.45, heroTextZone);
      float starLimbMask = mix(1.0, smoothstep(-0.02, 0.14, limbDy), limbActive);
      sky += starfieldLayer(sUv, uTime, heroDamp) * starVis * starLimbMask;
    }

    // Velvety obsidian space transitioning into painterly atmosphere grain.
    float brush = fbm(vec2(uv.x * uAspect * 5.2 + uv.y * 1.8 + uTime * 0.004, uv.y * 3.1));
    sky += (brush - 0.5) * mix(0.006, 0.044, entry) * smoothstep(0.12, 0.95, uv.y) * (1.0 - meadowSkyMix * 0.65);

    // Off-center warm sunlit horizon bloom emerging inside troposphere/footer and warming softly on meadow link hover.
    float footerReveal = clamp((sc - 0.36) / 0.64, 0.0, 1.0);
    float horizonBankReveal = max(footerReveal, horizonMode) * (1.0 - spaceMix);
    vec2 sunPos = mix(
      vec2(0.44 + sin(uTime * 0.06) * 0.03 + parallax.x * 0.35 - uWanderPan.x * 0.08, mix(-0.18, 0.06, horizonBankReveal)),
      vec2(0.74 + parallax.x * 0.18, 0.52),
      meadowSkyMix
    );
    vec2 sunDelta = (uv - sunPos) * vec2(uAspect * 0.58, 1.42);
    float sunGlow = exp(-dot(sunDelta, sunDelta) * mix(5.5, 3.4, max(horizonBankReveal * (1.0 - meadowSkyMix * 0.55), meadowSkyMix * uSunBloom)));
    float meadowSunStrength = 0.10 + uSunBloom * 0.24;
    float sunMix = mix(mix(mix(0.24, 0.85, footerReveal) * entry, 0.72, horizonMode), meadowSunStrength, meadowSkyMix);
    sky = mix(sky, vec3(1.0, 0.95, 0.78), sunGlow * sunMix * (1.0 - spaceMix));

    // Unified atmospheric vertical descent coordinate so all Dashboard cloud layers rise smoothly without stalling behind hills.
    float skyTravel = max(camPos, 0.0) * 2.55;
    float cloudPanY = mix(skyTravel, uCamPages + uWanderPan.y, uCloudSea);

    // High cirrus streaks appear once descending into the stratosphere.
    float cirrusWorldY = uv.y - cloudPanY * 0.22;
    float cirrusVis = mix(entry, 1.0, uCloudSea) * (1.0 - uAurora) * mix(1.0, 0.45, uCloudSea) * (1.0 - spaceMix) * (1.0 - meadowSkyMix * 0.55);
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

    // Gentle atmospheric slipstream ribbons drifting across the troposphere and cloud-sea sky.
    float skyWindVis = smoothstep(0.28, 0.72, max(tropo, uCloudSea)) * (1.0 - spaceMix) * (1.0 - groundActive * 0.85);
    if (skyWindVis > 0.01) {
      for (int w = 0; w < 4; w++) {
        float fw = float(w);
        float wSpeed = 0.09 + mod(fw, 2.0) * 0.045;
        float wPeriod = 2.15 + fw * 0.32;
        float wHead = mod(uTime * wSpeed * idleAlive + fw * 0.57 + uWanderPan.x * 0.14, wPeriod) - 0.45;
        float wLen = 0.28 + mod(fw, 3.0) * 0.07;
        float wU = -(uv.x - wHead) / wLen;
        if (wU < 0.0 || wU > 1.0) continue;

        float wBaseY = 0.18 + fw * 0.19 + sin(uTime * 0.24 * idleAlive + fw * 1.9) * 0.025;
        float wWave =
          sin(uv.x * (4.4 + fw * 0.9) - uTime * 0.62 * idleAlive + fw * 2.4) * 0.026 +
          sin(uv.x * 9.8 - uTime * 1.15 * idleAlive + fw * 5.1) * 0.008;
        float wCurl = pow(smoothstep(0.62, 1.0, wU), 2.0) * 0.022 * (mod(fw, 2.0) < 0.5 ? 1.0 : -1.0);
        float wDy = abs(uv.y - (wBaseY + wWave + wCurl));
        float wProf = smoothstep(0.0, 0.16, wU) * pow(1.0 - smoothstep(0.25, 1.0, wU), 1.4);
        float wThick = mix(0.0005, 0.0014, wProf);
        float wLine = (1.0 - smoothstep(wThick * 0.5, wThick * 2.0, wDy)) * wProf;
        float wHalo = (1.0 - smoothstep(wThick * 1.2, wThick * 5.5, wDy)) * wProf * 0.24;
        sky = mix(sky, vec3(0.95, 0.985, 1.0), clamp((wLine + wHalo) * 0.36 * skyWindVis, 0.0, 0.42));
      }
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

    // Realistic sunlit cumulus palette with warm ivory crowns, cool cerulean shadows, and atmospheric perspective.
    float stratoTint = (1.0 - smoothstep(0.0, 0.45, sc)) * (1.0 - uCloudSea);
    vec3 cloudSun = mix(vec3(1.0, 0.985, 0.93), vec3(0.88, 0.93, 1.0), stratoTint * 0.42);
    vec3 cloudMid = mix(vec3(0.92, 0.94, 0.96), vec3(0.78, 0.86, 0.97), stratoTint * 0.42);
    vec3 cloudShadow = vec3(0.49, 0.66, 0.89);
    vec3 cloudDeep = vec3(0.27, 0.45, 0.76);
    vec3 localSkyHaze = mix(horizonTop, midTop, smoothstep(0.10, 0.72, uv.y));

    // Three world-anchored realistic contoured cumulus layers with physical altitude floors above the meadow.
    // As you descend toward the meadow, near and mid decks pass smoothly UP overhead instead of hiding behind hills.
    float meadowPanT = clamp((camPos - 1.00) / 0.62, 0.0, 1.0);
    float cloudEntry = mix(smoothstep(0.08, 0.30, sc), 1.0, uCloudSea) * (1.0 - spaceMix);
    if (cloudEntry > 0.005) {
      vec2 worldFar = vec2(uv.x * uAspect + uTime * 0.007 + parallax.x * 0.28 + uWanderPan.x * 0.28, uv.y - cloudPanY * 0.28);
      vec4 farLayer = anchoredCloudLayer(
        worldFar, uTime,
        0.96, 0.42,
        mix(0.125, 0.150, uCloudSea),
        mix(-0.56, -8.0, uCloudSea),
        mix(mix(0.24, -0.14, uAurora), 8.0, uCloudSea),
        mix(0.42, 0.24, uCloudSea),
        1.7,
        mix(0.88, 0.90, uCloudSea) * cloudEntry * mix(1.0, 0.62, meadowPanT * (1.0 - uCloudSea)),
        mix(0.32, 0.20, uCloudSea),
        localSkyHaze,
        cloudSun, cloudMid, cloudShadow, cloudDeep
      );
      color = farLayer.rgb + color * (1.0 - farLayer.a);

      vec2 worldMid = vec2(uv.x * uAspect + uTime * 0.012 + parallax.x * 0.52 + uWanderPan.x * 0.52, uv.y - cloudPanY * 0.46);
      vec4 midLayer = anchoredCloudLayer(
        worldMid, uTime,
        1.16, 0.48,
        mix(0.165, 0.200, uCloudSea),
        mix(-1.06, -8.0, uCloudSea),
        mix(mix(-0.06, -0.24, uAurora), 8.0, uCloudSea),
        mix(0.48, 0.32, uCloudSea),
        5.9,
        mix(0.94, 0.95, uCloudSea) * cloudEntry,
        mix(0.16, 0.10, uCloudSea),
        localSkyHaze,
        cloudSun, cloudMid, cloudShadow, cloudDeep
      );
      color = midLayer.rgb + color * (1.0 - midLayer.a);

      vec2 worldNear = vec2(uv.x * uAspect + uTime * 0.018 + parallax.x * 0.78 + uWanderPan.x * 0.78, uv.y - cloudPanY * 0.68);
      vec4 nearLayer = anchoredCloudLayer(
        worldNear, uTime,
        1.38, 0.56,
        mix(0.205, 0.235, uCloudSea),
        mix(-1.44, -8.0, uCloudSea),
        mix(mix(-0.30, -0.44, uAurora), 8.0, uCloudSea),
        mix(0.54, 0.44, uCloudSea),
        11.4,
        0.96 * cloudEntry,
        0.05,
        localSkyHaze,
        cloudSun, cloudMid, cloudShadow, cloudDeep
      );
      color = nearLayer.rgb + color * (1.0 - nearLayer.a);
    }

    // Meadow sky: diagonal sunlit cirrus + realistic fair-weather cumulus rising cleanly WITH the sky above the hills.
    if (meadowSkyMix > 0.02 && horizonMode < 0.98) {
      float meadowSkyRise = (1.0 - meadowPanT) * 0.66;
      vec2 mUv = vec2(uv.x * uAspect - uTime * 0.024 + parallax.x * 0.18, uv.y + meadowSkyRise * 0.72);
      float diag1 = mUv.y + mUv.x * 0.24;
      float band1 = exp(-pow(abs(diag1 - 0.80) * 14.0, 1.8));
      float band2 = exp(-pow(abs(diag1 - 0.68) * 18.0, 1.8));
      float wispy = fbm(vec2(mUv.x * 3.6 + mUv.y * 1.4, mUv.y * 9.5 - mUv.x * 1.8));
      float wispyFine = fbm(vec2(mUv.x * 10.5 - 0.8, mUv.y * 22.0));
      float cShape = smoothstep(0.42, 0.78, wispy * 0.75 + wispyFine * 0.35) * clamp(band1 + band2 * 0.82, 0.0, 1.0);
      float cMask = smoothstep(0.18, 0.62, cShape) * smoothstep(0.36, 0.52, uv.y + meadowSkyRise * 0.72);
      vec3 cCol = mix(vec3(0.60, 0.82, 0.99), vec3(0.96, 0.985, 1.0), smoothstep(0.35, 0.82, cShape));
      color = mix(color, cCol, cMask * meadowSkyMix * (1.0 - horizonMode) * 0.72);

      // Fair-weather sunlit cumulus clusters rising in coherent parallax ABOVE the meadow hilltops.
      vec2 mcUv = vec2(uv.x + parallax.x * 0.26, uv.y + meadowSkyRise);
      float dMeadowC = meadowCumulusFormation(mcUv, uAspect, uTime);
      if (dMeadowC > 0.41) {
        vec2 mSunDir = normalize(vec2(0.40, 0.92));
        float dMeadowLit = meadowCumulusFormation(mcUv + vec2(mSunDir.x / max(uAspect, 0.5), mSunDir.y) * 0.024, uAspect, uTime);
        float mVbias = clamp((mcUv.y - 0.56) * 3.1, -0.35, 1.0);
        vec4 meadowCloud = shadeRealisticCloud(
          dMeadowC,
          dMeadowLit,
          mVbias,
          0.18,
          horizonTop,
          vec3(1.0, 0.99, 0.94),
          vec3(0.93, 0.96, 0.99),
          vec3(0.52, 0.72, 0.93),
          vec3(0.28, 0.50, 0.80)
        );
        float mCloudVis = smoothstep(0.18, 0.85, meadowSkyMix) * (1.0 - horizonMode);
        color = mix(color, meadowCloud.rgb, meadowCloud.a * mCloudVis * 0.92);
      }
    }

    // Panoramic contoured cumulus horizon sea strictly for /gallery (Cumulus Horizon realm).
    if (horizonMode > 0.005) {
      float riseOffset = (1.0 - horizonMode) * 0.58;
      vec2 footUv = vec2(uv.x + parallax.x * 0.6 + uWanderPan.x * 0.22 * horizonMode, uv.y + riseOffset + uWanderPan.y * 0.09 * horizonMode);
      float dBank = footerCumulusRange(footUv, uAspect, uTime);
      if (dBank > 0.41) {
        vec2 bankSunDir = vec2((0.44 - footUv.x) * 0.048, 0.028);
        float dBankLit = footerCumulusRange(footUv + bankSunDir, uAspect, uTime);
        vec4 footCloud = shadeRealisticCloud(
          dBank,
          dBankLit,
          clamp(footUv.y * 1.8 - 0.05 + sunGlow * 0.35, -0.4, 1.0),
          0.10,
          horizonTop,
          vec3(1.0, 0.985, 0.91),
          vec3(0.94, 0.95, 0.97),
          vec3(0.48, 0.66, 0.89),
          vec3(0.24, 0.42, 0.74)
        );
        vec3 valleyGlow = mix(footCloud.rgb, vec3(1.0, 0.95, 0.80), (1.0 - smoothstep(0.0, 0.16, footUv.y)) * sunGlow * 0.68);
        float cloudBankAlpha = footCloud.a * smoothstep(0.0, 0.25, horizonMode);
        color = mix(color, valleyGlow, cloudBankAlpha);
      }
    }

    // Open field of rolling green hills with lone wind-swaying tree rising physically when panning down into /contact.
    if (groundActive > 0.005) {
      color = groundMeadowLayer(color, uv, uAspect, camPos, parallax, uTime, idleAlive);
    }

    // Deep space galaxy & cosmic nebulas pan smoothly downward from above the hero limb into /projects.
    if (spaceMix > 0.005) {
      float deepPanY = (camPos + 0.38) * 1.25;
      vec3 deepSpace = deepSpaceLayer(uv, uAspect, deepPanY, parallax, uWanderPan, uTime);
      color = mix(color, deepSpace, spaceMix);
    }

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

const BAYER_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tDiffuse;
  uniform vec2 uResolution;
  uniform float uPanVel;
  uniform float uTime;

  float bayer4x4(vec2 coord) {
    int x = int(floor(mod(coord.x + 0.01, 4.0)));
    int y = int(floor(mod(coord.y + 0.01, 4.0)));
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
    // Subtle analog Bayer shimmer & stepped grain while panning camera (primero.com inspired).
    float spread = stepSize * mix(0.0, 0.84 + uPanVel * 0.30, smoothstep(0.012, 0.08, luma));
    float gStep = floor(uTime * 16.0);
    float grain = (fract(sin(dot(pixel + vec2(gStep * 13.7, gStep * 29.3), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * uPanVel * 0.032;
    vec3 dithered = clamp(tex.rgb + threshold * spread + grain, 0.0, 1.0);
    vec3 quantized = floor(dithered * (levels - 1.0) + 0.5) / (levels - 1.0);
    gl_FragColor = vec4(quantized, 1.0);
  }
`;

const TRAIL_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uPrevTrail;
  uniform vec2 uCursorUv;
  uniform vec2 uPrevCursorUv;
  uniform float uHoverImagination;
  uniform float uTime;
  uniform float uPaused;
  uniform vec2 uTexel;
  uniform float uBoxAspect;

  float capsuleDist(vec2 p, vec2 a, vec2 b, float aspect) {
    vec2 pa = vec2((p.x - a.x) * aspect, p.y - a.y);
    vec2 ba = vec2((b.x - a.x) * aspect, b.y - a.y);
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.00001), 0.0, 1.0);
    return length(pa - ba * h);
  }

  void main() {
    float segLen = length(vec2((uCursorUv.x - uPrevCursorUv.x) * uBoxAspect, uCursorUv.y - uPrevCursorUv.y));
    float d = capsuleDist(vUv, uPrevCursorUv, uCursorUv, uBoxAspect);
    float brushR = 0.065 + min(segLen * 0.35, 0.035);
    float stroke = smoothstep(brushR, 0.0, d);
    float breath = 0.80 + 0.20 * sin(uTime * 2.4);
    float stamp = stroke * uHoverImagination * clamp(0.65 * breath + segLen * 7.5, 0.0, 1.0);

    if (uPaused > 0.5) {
      float staticVal = smoothstep(0.11, 0.0, d) * uHoverImagination * 0.85;
      gl_FragColor = vec4(staticVal, 0.0, 0.0, 1.0);
      return;
    }

    float curl = sin(vUv.y * 15.0 + uTime * 2.0 + vUv.x * 6.5) * 0.0042
      + cos(vUv.y * 8.5 - uTime * 1.3) * 0.0022;
    vec2 advUv = clamp(vUv - vec2(curl, 0.0075), 0.0, 1.0);
    float c = texture2D(uPrevTrail, advUv).r * 0.48;
    float l = texture2D(uPrevTrail, clamp(advUv + vec2(-uTexel.x * 1.85, 0.0), 0.0, 1.0)).r * 0.13;
    float r = texture2D(uPrevTrail, clamp(advUv + vec2(uTexel.x * 1.85, 0.0), 0.0, 1.0)).r * 0.13;
    float dn = texture2D(uPrevTrail, clamp(advUv + vec2(0.0, -uTexel.y * 1.85), 0.0, 1.0)).r * 0.13;
    float up = texture2D(uPrevTrail, clamp(advUv + vec2(0.0, uTexel.y * 1.85), 0.0, 1.0)).r * 0.13;
    float decayed = max(0.0, (c + l + r + dn + up) * 0.945 - 0.004);
    float outVal = clamp(max(decayed, stamp), 0.0, 1.0);
    gl_FragColor = vec4(outVal, 0.0, 0.0, 1.0);
  }
`;

const HERO_TEXT_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uHeroTex;
  uniform sampler2D uTrailTex;
  uniform vec4 uHeroRect;
  uniform vec4 uImagBounds;
  uniform vec2 uCursorUv;
  uniform float uHoverImagination;
  uniform vec3 uLetterState[11];
  uniform vec2 uLetterRanges[11];
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uActive;
  uniform float uPaused;
  uniform float uOpacity;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm2(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise2(p);
      p = p * 2.06 + vec2(3.1, 7.4);
      amp *= 0.5;
    }
    return v;
  }

  float bayer4x4(vec2 coord) {
    int x = int(floor(mod(coord.x + 0.01, 4.0)));
    int y = int(floor(mod(coord.y + 0.01, 4.0)));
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

  float boxMask(vec2 p) {
    return step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  }

  void main() {
    if (uActive < 0.5 || uOpacity <= 0.002) discard;
    vec2 localUv = (vUv - uHeroRect.xy) / max(uHeroRect.zw, vec2(0.0001));
    if (localUv.x < -0.08 || localUv.x > 1.08 || localUv.y < -0.08 || localUv.y > 1.08) {
      discard;
    }

    // Strict spatial isolation around "imagination" only (zero bleed onto "your ", " is.", or line 1).
    float imagW = max(uImagBounds.z - uImagBounds.x, 0.10);
    float imagH = max(uImagBounds.w - uImagBounds.y, 0.08);
    float maskX = smoothstep(uImagBounds.x - 0.014, uImagBounds.x + 0.006, localUv.x)
      * (1.0 - smoothstep(uImagBounds.z - 0.006, uImagBounds.z + 0.014, localUv.x));
    float maskY = smoothstep(uImagBounds.y - 0.024, uImagBounds.y + 0.018, localUv.y)
      * (1.0 - smoothstep(uImagBounds.w - 0.010, uImagBounds.w + 0.072, localUv.y));
    float imagZone = maskX * maskY;

    // Keep surrounding copy and "sky" razor-sharp, unwarped, and untinted.
    vec4 mClean = texture2D(uHeroTex, clamp(localUv, 0.0, 1.0)) * boxMask(localUv);
    float skyM = mClean.g;
    float imagOrig = mClean.b;
    float baseM = clamp(mClean.r - mClean.g - mClean.b, 0.0, 1.0);
    float neighborM = clamp(baseM + skyM, 0.0, 1.0);

    // Organic turbulence driving each letter's plasma dissolution and rising aurora curtains.
    float turbN = fbm2(vec2(localUv.x * 16.0 + sin(uTime * 0.45) * 0.25, localUv.y * 9.0 - uTime * 1.15));
    float fineN = fbm2(vec2(localUv.x * 34.0 - cos(uTime * 0.35) * 0.2, localUv.y * 16.0 - uTime * 1.85));

    float relX = (localUv.x - uImagBounds.x) / imagW;
    float relY = (localUv.y - uImagBounds.y) / imagH;
    float nMix = clamp(turbN * 0.60 + fineN * 0.28 + clamp(relY, 0.0, 1.0) * 0.12, 0.0, 1.0);
    float edgeSoft = 0.22;

    // Per-letter 3-stage cycle: dissolve -> aurora fades out -> crisp letter fades back in.
    float glyphVis = 1.0;
    float dissolveTint = 0.0;
    float dissolveRim = 0.0;
    float auroraField = 0.0;
    float uxGlyph = localUv.x + (turbN - 0.5) * 0.0065;
    float uxAur = localUv.x + (turbN - 0.5) * 0.014;
    for (int k = 0; k < 11; k++) {
      vec3 st = uLetterState[k];
      vec2 span = uLetterRanges[k];
      float halfW = max((span.y - span.x) * 0.5, 0.004);
      float gFeather = min(0.0055, halfW * 0.5);
      float gMask = smoothstep(span.x - gFeather, span.x + gFeather * 0.35, uxGlyph)
        * (1.0 - smoothstep(span.y - gFeather * 0.35, span.y + gFeather, uxGlyph));

      float frontK = mix(-edgeSoft, 1.0 + edgeSoft, st.x);
      float keepK = smoothstep(frontK - edgeSoft, frontK + edgeSoft, nMix);
      float kVis = keepK * st.z;
      glyphVis = min(glyphVis, mix(1.0, kVis, gMask));

      float isDissolving = step(0.01, st.x) * (1.0 - smoothstep(0.84, 1.0, st.x)) * step(0.5, st.z);
      float bandK = (1.0 - smoothstep(0.02, 0.44, keepK)) * smoothstep(0.0, 0.28, keepK + 0.02) * isDissolving;
      dissolveRim = max(dissolveRim, bandK * gMask);
      dissolveTint = max(dissolveTint, (1.0 - keepK) * isDissolving * gMask);

      float aFeather = max(0.015, halfW * 1.25);
      float aMask = smoothstep(span.x - aFeather, span.x + halfW * 0.28, uxAur)
        * (1.0 - smoothstep(span.y - halfW * 0.28, span.y + aFeather, uxAur));
      auroraField = max(auroraField, st.y * aMask);
    }

    float imagSolid = imagOrig * glyphVis;
    float edgeSpark = imagOrig * dissolveRim * (0.76 + 0.58 * fineN);

    // Drop shadow stays crisp on neighboring text & solid letters, fading cleanly with each letter.
    vec2 shUv = localUv + vec2(0.0, 0.009);
    vec4 shSample = texture2D(uHeroTex, clamp(shUv, 0.0, 1.0)) * boxMask(shUv);
    float shOther = clamp(shSample.r - shSample.b, 0.0, 1.0);
    float shImag = shSample.b * glyphVis;
    float sh = clamp(shOther + shImag, 0.0, 1.0) * 0.72;

    // Pure procedural polar aurora ribbon localized smoothly over whichever letters are currently in stages 1-2.
    float trailVal = texture2D(uTrailTex, clamp(localUv, 0.0, 1.0)).r * boxMask(localUv) * imagZone;
    float easedAur = auroraField * auroraField * (3.0 - 2.0 * auroraField);

    float waveBase = 0.24 + 0.15 * sin(relX * 8.4 + uTime * 1.15 + turbN * 2.6)
      + 0.07 * cos(relX * 14.5 - uTime * 0.85) + (turbN - 0.5) * 0.20;
    float curtainH = 0.88 + 0.34 * sin(relX * 6.0 - uTime * 0.75 + fineN * 2.6);
    float yLocal = (relY - waveBase) / max(curtainH, 0.45);
    float lowerEdge = smoothstep(-0.08, 0.22, yLocal);
    float peakMod = 1.60 + 1.05 * (0.5 + 0.5 * sin(relX * 11.8 + uTime * 0.9 + fineN * 3.8));
    float upperFade = exp(-max(yLocal - 0.08, 0.0) * peakMod) * (1.0 - smoothstep(0.76, 1.28, relY));

    float rayShift = (trailVal * 0.45 + (turbN - 0.5) * 0.35) * (1.0 - uPaused * 0.6);
    float raysA = 0.5 + 0.5 * sin(relX * 30.0 + rayShift * 8.0 + uTime * 1.65);
    float raysB = 0.5 + 0.5 * sin(relX * 70.0 - uTime * 2.25 + fineN * 4.5);
    float rayDensity = mix(0.26, 1.48, pow(raysA * 0.58 + raysB * 0.42, 1.2));

    float foldY = (relY - (waveBase + 0.12 - 0.14 * cos(relX * 6.8 - uTime * 0.95))) / max(curtainH * 0.9, 0.42);
    float foldRibbon = smoothstep(-0.06, 0.20, foldY) * exp(-max(foldY - 0.10, 0.0) * 2.35) * mix(0.35, 1.15, raysB);

    float dither = 0.78 + 0.22 * (bayer4x4(floor(vUv * uResolution)) + 0.5);
    float auroraPresence = smoothstep(0.02, 0.86, easedAur);
    float curtainShape = (lowerEdge * upperFade * rayDensity + foldRibbon * 0.44) * (0.86 + 0.32 * trailVal);
    float softGlowHalo = mClean.a * auroraPresence * 0.36;
    float auroraAlpha = clamp((curtainShape * auroraPresence * 1.18 + edgeSpark * 1.26 + softGlowHalo) * imagZone * dither, 0.0, 0.98);

    float specT = clamp(yLocal * 0.92 + (turbN - 0.5) * 0.28, 0.0, 1.25);
    vec3 emerald = vec3(0.20, 1.0, 0.70);
    vec3 cyan = vec3(0.12, 0.88, 1.0);
    vec3 violet = vec3(0.64, 0.30, 1.0);
    vec3 starCore = vec3(1.0, 0.99, 0.90);
    vec3 aurCol = mix(emerald, cyan, smoothstep(0.06, 0.54, specT));
    aurCol = mix(aurCol, violet, smoothstep(0.50, 1.02, specT));
    float baseRim = smoothstep(-0.02, 0.16, yLocal) * (1.0 - smoothstep(0.16, 0.40, yLocal));
    vec3 auroraRgb = clamp(
      aurCol * mix(0.95, 1.38, raysA * 0.55 + fineN * 0.45) +
      starCore * (edgeSpark * 0.62 + baseRim * 0.30),
      0.0,
      1.0
    );

    vec3 baseCol = vec3(0.94, 0.96, 1.0);
    vec3 skyCol = vec3(1.0, 1.0, 1.0);
    vec3 imagCol = mix(vec3(0.99, 0.97, 0.92), clamp(aurCol + starCore * 0.28, 0.0, 1.0), smoothstep(0.12, 0.85, dissolveTint));

    float textA = clamp(baseM + skyM + imagSolid, 0.0, 1.0);
    float wSum = max(baseM + skyM + imagSolid, 0.0001);
    vec3 textCol = (baseCol * baseM + skyCol * skyM + imagCol * imagSolid) / wSum;

    vec3 layerCol = vec3(0.01, 0.02, 0.06);
    float layerA = sh;

    float midA = layerA + textA * (1.0 - layerA);
    layerCol = mix(layerCol, textCol, clamp(textA / max(midA, 0.0001), 0.0, 1.0));
    layerA = midA;

    float plumeA = auroraAlpha * (1.0 - neighborM);
    float outA = layerA + plumeA * (1.0 - layerA);
    if (outA < 0.002) discard;
    vec3 outRgb = mix(layerCol, auroraRgb, clamp(plumeA / max(outA, 0.0001), 0.0, 1.0));
    gl_FragColor = vec4(outRgb, outA * uOpacity);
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

interface LeafSpec {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  fromTree: boolean;
  startX: number;
  startY: number;
  speedX: number;
  speedY: number;
  swayFreq: number;
  swayAmp: number;
  spinSpeed: number;
  flutterFreq: number;
  phase: number;
  scale: number;
  baseOpacity: number;
}

function createLeafGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  // Crisp diamond-oval anime leaf silhouette with tapered tip and stem point.
  const vertices = new Float32Array([
    -0.020, 0.0, 0, -0.002, 0.011, 0, 0.022, 0.0, 0,
    -0.020, 0.0, 0, 0.022, 0.0, 0, -0.002, -0.011, 0,
  ]);
  geo.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  return geo;
}

interface MeadowSeedSpec {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  life: number;
  startX: number;
  startY: number;
  vx: number;
  vy: number;
  driftPhase: number;
  driftAmp: number;
  scale: number;
}

const MEADOW_SEED_POOL_COUNT = 16;

function createDandelionSeedGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  // Delicate soft diamond seed tuft + fine stem filament.
  const vertices = new Float32Array([
    0, 0.011, 0, -0.009, 0.003, 0, 0.009, 0.003, 0,
    -0.009, 0.003, 0, 0, -0.004, 0, 0.009, 0.003, 0,
    -0.0014, -0.003, 0, 0.0014, -0.003, 0, 0.0, -0.014, 0,
  ]);
  geo.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  return geo;
}

const PAPER_TRAIL_POINTS = 24;

function createPaperPlaneGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  // Crisp origami paper glider pointing along +X with sunlit white upper wing & sky-tinted fold crease.
  const vertices = new Float32Array([
    // Upper sunlit wing
    -0.048, 0.026, 0, 0.056, 0.0, 0, -0.036, 0.003, 0,
    // Center shaded fuselage fold
    -0.036, 0.003, 0, 0.056, 0.0, 0, -0.044, -0.015, 0,
    // Lower trailing wing fin
    -0.044, -0.015, 0, 0.056, 0.0, 0, -0.028, -0.028, 0,
  ]);
  const colors = new Float32Array([
    1.0, 1.0, 0.99, 1.0, 1.0, 1.0, 0.93, 0.96, 1.0,
    0.72, 0.84, 0.98, 0.94, 0.97, 1.0, 0.54, 0.72, 0.94,
    0.88, 0.94, 1.0, 1.0, 1.0, 1.0, 0.82, 0.90, 0.99,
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

function computeLayerName(camPos: number, auroraOn: boolean): string {
  if (camPos < -0.15) return "Deep Space";
  if (camPos < 0.18) return auroraOn ? "Orbital Aurora" : "Outer Space";
  if (camPos < 0.44) return auroraOn ? "Polar Stratosphere" : "Stratosphere";
  if (camPos < 0.78) return "Troposphere";
  if (camPos < 1.24) return "Cumulus Horizon";
  return "Open Meadow";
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

interface PendingOrigin {
  camPos: number;
  camPages: number;
  dashboardSpanPages: number;
  ts: number;
}

interface TransitionAnimState {
  active: boolean;
  startMs: number;
  durationMs: number;
  dir: -1 | 0 | 1;
  panDistance: number;
  fromRealm: SkyRouteRealm;
  toRealm: SkyRouteRealm;
  fromCamPos: number;
  toCamPos: number;
  fromCamPages: number;
  toCamPages: number;
  fromHorizonTarget: number;
  toHorizonTarget: number;
  camPosCurrent: number;
  camPagesCurrent: number;
  horizonTargetCurrent: number;
  heroOpacityCurrent: number;
  panVelCurrent: number;
  dashboardSpanPages: number;
  seamlessHoldUntil: number;
}

export function DitherSkyCanvas() {
  const rawPathname = usePathname();
  const pathname = normalizeRoutePath(rawPathname || "/");
  const {
    paused,
    reducedMotion,
    webglFailed,
    auroraActive,
    leavingPath,
    notFoundActive,
    isNotFoundActiveFor,
    consumeInitialSkyPan,
    currentCamPosRef,
    currentCamPagesRef,
    currentSceneTimeRef,
    currentDashboardSpanRef,
    wanderStateRef,
    meadowEffectRef,
    setCue,
    setWebglFailed,
    setAtmosphere,
    setAuroraActive,
    setTransitionState,
  } = useSky();
  const isNotFoundHere = isNotFoundActiveFor(pathname);
  const effectivePath =
    isNotFoundHere && resolveRouteRealm(pathname) !== "atmosphere"
      ? "/__404__"
      : pathname;
  const initialRealm = resolveRouteRealm(effectivePath);
  const initialCamPos = getRealmCamPos(initialRealm);
  const initialCamPages = getRealmCamPages(initialRealm, DEFAULT_DASHBOARD_PAGES);
  const initialHorizonTarget = initialRealm === "horizon" ? 1 : 0;
  const isDashboardRef = useRef(effectivePath === "/");
  const notFoundRef = useRef(isNotFoundHere);
  const prevPathRef = useRef(effectivePath);
  const pendingOriginRef = useRef<PendingOrigin | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const motionRef = useRef({ paused, reducedMotion });
  const auroraTargetRef = useRef<number>(auroraActive ? 1 : 0);
  const transRef = useRef<TransitionAnimState>({
    active: false,
    startMs: 0,
    durationMs: 0,
    dir: 0,
    panDistance: 0,
    fromRealm: initialRealm,
    toRealm: initialRealm,
    fromCamPos: initialCamPos,
    toCamPos: initialCamPos,
    fromCamPages: initialCamPages,
    toCamPages: initialCamPages,
    fromHorizonTarget: initialHorizonTarget,
    toHorizonTarget: initialHorizonTarget,
    camPosCurrent: initialCamPos,
    camPagesCurrent: initialCamPages,
    horizonTargetCurrent: initialHorizonTarget,
    heroOpacityCurrent: initialRealm === "dashboard" ? 1 : 0,
    panVelCurrent: 0,
    dashboardSpanPages: DEFAULT_DASHBOARD_PAGES,
    seamlessHoldUntil: 0,
  });

  useEffect(() => {
    auroraTargetRef.current = auroraActive ? 1 : 0;
    window.dispatchEvent(new Event("sky-motion-sync"));
  }, [auroraActive]);

  useEffect(() => {
    notFoundRef.current = isNotFoundHere;
    isDashboardRef.current = effectivePath === "/";
    if (!isDashboardRef.current) {
      document.body.classList.remove("cursor-imagination");
    }
    const prevPath = prevPathRef.current;
    prevPathRef.current = effectivePath;

    const tState = transRef.current;
    tState.seamlessHoldUntil = 0;
    const pending = pendingOriginRef.current;
    pendingOriginRef.current = null;
    const usePending =
      pending !== null && performance.now() - pending.ts < 2500;
    const originCamPos = usePending ? pending.camPos : tState.camPosCurrent;
    const originCamPages = usePending ? pending.camPages : tState.camPagesCurrent;
    if (usePending && pending.dashboardSpanPages > 0) {
      tState.dashboardSpanPages = pending.dashboardSpanPages;
    }

    const plan = resolveCameraPanPlan(
      prevPath,
      effectivePath,
      prevPath === effectivePath ? undefined : originCamPos,
    );
    if (prevPath === effectivePath) {
      currentCamPosRef.current = tState.camPosCurrent;
      if (!tState.active) {
        setTransitionState(plan.toRealm, 0, false, 0, 0);
      }
      return;
    }

    if (resolveRouteRealm(prevPath) !== "atmosphere") {
      try {
        window.sessionStorage.removeItem(PENDING_SKY_PAN_STORAGE_KEY);
      } catch {
        // Ignore storage restrictions.
      }
    }

    const toHorizonTarget = plan.toRealm === "horizon" ? 1 : 0;
    const toCamPages = getRealmCamPages(plan.toRealm, tState.dashboardSpanPages);
    const staticMode = motionRef.current.paused || motionRef.current.reducedMotion;
    const isSeamlessGround =
      plan.direction === 0 &&
      plan.toRealm === "ground" &&
      originCamPos >= LAND_SEAMLESS_THRESHOLD;

    if (staticMode || plan.direction === 0) {
      tState.active = false;
      tState.dir = 0;
      tState.panDistance = 0;
      tState.durationMs = 0;
      tState.fromRealm = plan.toRealm;
      tState.toRealm = plan.toRealm;
      tState.fromCamPos = isSeamlessGround ? originCamPos : plan.toCamPos;
      tState.toCamPos = plan.toCamPos;
      tState.fromCamPages = isSeamlessGround ? originCamPages : toCamPages;
      tState.toCamPages = toCamPages;
      tState.fromHorizonTarget = toHorizonTarget;
      tState.toHorizonTarget = toHorizonTarget;
      tState.camPosCurrent = isSeamlessGround && !staticMode ? originCamPos : plan.toCamPos;
      tState.camPagesCurrent = isSeamlessGround && !staticMode ? originCamPages : toCamPages;
      tState.horizonTargetCurrent = toHorizonTarget;
      tState.heroOpacityCurrent = plan.toRealm === "dashboard" ? 1 : 0;
      tState.panVelCurrent = 0;
      currentCamPosRef.current = tState.camPosCurrent;
      setTransitionState(plan.toRealm, 0, false, 0, 0);
    } else {
      tState.active = true;
      tState.startMs = performance.now() + PAN_START_DELAY_MS;
      tState.durationMs = plan.durationMs;
      tState.dir = plan.direction;
      tState.panDistance = plan.distance;
      tState.fromRealm = plan.fromRealm;
      tState.toRealm = plan.toRealm;
      tState.fromCamPos = originCamPos;
      tState.toCamPos = plan.toCamPos;
      tState.fromCamPages = originCamPages;
      tState.toCamPages = toCamPages;
      tState.fromHorizonTarget = tState.horizonTargetCurrent;
      tState.toHorizonTarget = toHorizonTarget;
      tState.camPosCurrent = originCamPos;
      tState.camPagesCurrent = originCamPages;
      tState.panVelCurrent = 0;
      currentCamPosRef.current = originCamPos;
      if (
        plan.fromRealm === "atmosphere" &&
        plan.toRealm === "dashboard" &&
        !new URLSearchParams(window.location.search).has("aurora")
      ) {
        auroraTargetRef.current = 1;
        setAuroraActive(true);
      }
      setTransitionState(
        plan.toRealm,
        plan.direction,
        true,
        plan.distance,
        plan.durationMs,
      );
    }
    window.dispatchEvent(new Event("sky-motion-sync"));
  }, [
    effectivePath,
    isNotFoundHere,
    notFoundActive,
    setAuroraActive,
    setTransitionState,
    currentCamPosRef,
  ]);

  useEffect(() => {
    motionRef.current = { paused, reducedMotion };
  }, [paused, reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const mountPath = prevPathRef.current;
    const handoff = consumeInitialSkyPan(mountPath);
    const searchParams = new URLSearchParams(window.location.search);
    const hasExplicitAuroraParam = searchParams.has("aurora");
    let auroraOn = resolveAuroraMode(window.location.search);
    let initialSceneTime = INITIAL_SCENE_TIME;
    let pendingHandoffStart = false;

    if (handoff) {
      const elapsedSec = Math.max(0, Math.min(2.5, (Date.now() - handoff.ts) / 1000));
      initialSceneTime = handoff.sceneTime + elapsedSec;
      const fromRealmHandoff = resolveRouteRealm(handoff.fromPath);
      if (
        !hasExplicitAuroraParam &&
        fromRealmHandoff === "atmosphere" &&
        mountPath === "/"
      ) {
        // Panning down from 404 deep space into Dashboard reliably unveils the aurora horizon.
        auroraOn = true;
      } else if (!hasExplicitAuroraParam && typeof handoff.auroraActive === "boolean") {
        auroraOn = handoff.auroraActive;
      }

      const prefersReducedAtMount =
        motionRef.current.paused ||
        motionRef.current.reducedMotion ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const handoffPlan = resolveCameraPanPlan(
        handoff.fromPath,
        mountPath,
        handoff.fromCamPos,
      );
      if (!prefersReducedAtMount && handoffPlan.direction !== 0) {
        const tState = transRef.current;
        const toHorizonTarget = handoffPlan.toRealm === "horizon" ? 1 : 0;
        const fromHorizonTarget = handoffPlan.fromRealm === "horizon" ? 1 : 0;
        const toCamPages = getRealmCamPages(
          handoffPlan.toRealm,
          handoff.dashboardSpanPages,
        );
        tState.active = true;
        // Defer pan start clock until after WebGL context init and shader compilation finish.
        tState.startMs = Number.POSITIVE_INFINITY;
        pendingHandoffStart = true;
        tState.durationMs = handoffPlan.durationMs;
        tState.dir = handoffPlan.direction;
        tState.panDistance = handoffPlan.distance;
        tState.fromRealm = handoffPlan.fromRealm;
        tState.toRealm = handoffPlan.toRealm;
        tState.fromCamPos = handoff.fromCamPos;
        tState.toCamPos = handoffPlan.toCamPos;
        tState.fromCamPages = handoff.fromCamPages;
        tState.toCamPages = toCamPages;
        tState.fromHorizonTarget = fromHorizonTarget;
        tState.toHorizonTarget = toHorizonTarget;
        tState.camPosCurrent = handoff.fromCamPos;
        tState.camPagesCurrent = handoff.fromCamPages;
        tState.horizonTargetCurrent = fromHorizonTarget;
        tState.heroOpacityCurrent = 0;
        tState.panVelCurrent = 0;
        tState.dashboardSpanPages = handoff.dashboardSpanPages;
        currentCamPosRef.current = handoff.fromCamPos;
        currentCamPagesRef.current = handoff.fromCamPages;
        currentSceneTimeRef.current = initialSceneTime;
        currentDashboardSpanRef.current = handoff.dashboardSpanPages;
        setTransitionState(
          handoffPlan.toRealm,
          handoffPlan.direction,
          true,
          handoffPlan.distance,
          handoffPlan.durationMs,
        );
      }
    }

    auroraTargetRef.current = auroraOn ? 1 : 0;
    setAuroraActive(auroraOn);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: "low-power",
      });
    } catch {
      document.documentElement.classList.remove("is-pan-handoff-space");
      window.dispatchEvent(
        new CustomEvent("sky-handoff-pan-started", {
          detail: { durationMs: 0, delayMs: 0 },
        }),
      );
      setWebglFailed(true);
      return;
    }

    const isMobileViewport = () =>
      window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
    const getMaxPixelRatio = () => (isMobileViewport() ? 1.35 : 2);

    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, getMaxPixelRatio()),
    );
    renderer.domElement.className = "sky-canvas";
    renderer.domElement.dataset.renderer = "webgl";
    renderer.domElement.dataset.skyRealm = transRef.current.toRealm;
    renderer.domElement.dataset.panActive = transRef.current.active ? "true" : "false";
    renderer.domElement.dataset.panDir = String(transRef.current.active ? transRef.current.dir : 0);
    renderer.domElement.dataset.panDistance = transRef.current.panDistance.toFixed(2);
    renderer.domElement.dataset.panDuration = String(transRef.current.durationMs);
    renderer.domElement.dataset.camPos = transRef.current.camPosCurrent.toFixed(3);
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
      uCloudSea: { value: transRef.current.toRealm === "horizon" ? 1.0 : 0.0 },
      uCamPos: { value: transRef.current.camPosCurrent },
      uCamPages: { value: transRef.current.camPagesCurrent },
      uHorizonTarget: { value: transRef.current.horizonTargetCurrent },
      uPaused: { value: 0.0 },
      uSunBloom: { value: 0.0 },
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

    // Pooled tiny tumbling leaves drifting sparsely around the small lone tree canopy.
    const leafGeo = createLeafGeometry();
    disposables.push(leafGeo);
    const leafPalette = [0xd4bd3c, 0x8fb838, 0x558f28, 0xe8cf52, 0x76a830];
    const leafCount = 7;
    const leafPool: LeafSpec[] = Array.from({ length: leafCount }, (_, i) => {
      const frac = ((i * 37 + 13) % leafCount) / leafCount;
      const frac2 = ((i * 19 + 7) % leafCount) / leafCount;
      const mat = new THREE.MeshBasicMaterial({
        color: leafPalette[i % leafPalette.length],
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthTest: false,
      });
      disposables.push(mat);
      const mesh = new THREE.Mesh(leafGeo, mat);
      const scale = 0.12 + frac2 * 0.10;
      mesh.scale.setScalar(scale);
      mesh.visible = false;
      scene.add(mesh);
      return {
        mesh,
        mat,
        fromTree: true,
        startX: (frac - 0.5) * 0.048,
        startY: -0.108 + frac2 * 0.036,
        speedX: 0.034 + frac * 0.030,
        speedY: 0.018 + frac2 * 0.018,
        swayFreq: 1.5 + frac2 * 1.1,
        swayAmp: 0.009 + frac * 0.007,
        spinSpeed: (i % 2 === 0 ? 1 : -1) * (1.8 + frac * 1.8),
        flutterFreq: 2.8 + frac2 * 1.8,
        phase: (i / leafCount) * 15.5 + frac * 0.35,
        scale,
        baseOpacity: 0.86,
      };
    });

    // Pooled one-shot luminous dandelion seeds drifting lazily on contact link hover.
    const seedGeo = createDandelionSeedGeometry();
    disposables.push(seedGeo);
    const meadowSeedPool: MeadowSeedSpec[] = Array.from(
      { length: MEADOW_SEED_POOL_COUNT },
      () => {
        const mat = new THREE.MeshBasicMaterial({
          color: 0xfffce6,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthTest: false,
        });
        disposables.push(mat);
        const mesh = new THREE.Mesh(seedGeo, mat);
        mesh.visible = false;
        scene.add(mesh);
        return {
          mesh,
          mat,
          active: false,
          age: 0,
          life: 4.4,
          startX: 0,
          startY: -0.22,
          vx: 0.09,
          vy: 0.07,
          driftPhase: 0,
          driftAmp: 0.03,
          scale: 0.72,
        };
      },
    );
    let lastSeedPulseSeq = meadowEffectRef.current.seedPulseSeq;
    let seedCursor = 0;

    // Interactive white paper glider + slipstream trail launched when sending a brief on /contact.
    const paperGeo = createPaperPlaneGeometry();
    const paperMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthTest: false,
    });
    const paperPlaneMesh = new THREE.Mesh(paperGeo, paperMat);
    paperPlaneMesh.scale.setScalar(1.35);
    paperPlaneMesh.visible = false;
    scene.add(paperPlaneMesh);
    disposables.push(paperGeo, paperMat);

    const paperTrailPositions = new Float32Array(PAPER_TRAIL_POINTS * 3);
    const paperTrailColors = new Float32Array(PAPER_TRAIL_POINTS * 3);
    const paperTrailGeo = new THREE.BufferGeometry();
    paperTrailGeo.setAttribute("position", new THREE.BufferAttribute(paperTrailPositions, 3));
    paperTrailGeo.setAttribute("color", new THREE.BufferAttribute(paperTrailColors, 3));
    const paperTrailMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthTest: false,
    });
    const paperTrailLine = new THREE.Line(paperTrailGeo, paperTrailMat);
    paperTrailLine.visible = false;
    scene.add(paperTrailLine);
    disposables.push(paperTrailGeo, paperTrailMat);

    const postScene = new THREE.Scene();
    const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const postUniforms = {
      tDiffuse: { value: renderTarget.texture },
      uResolution: { value: new THREE.Vector2(initTW, initTH) },
      uPanVel: { value: 0 },
      uTime: { value: INITIAL_SCENE_TIME },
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

    // Ping-pong trail FBO for interactive rising aurora cursor hover on "imagination".
    const trailOpts: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    };
    let trailRead = new THREE.WebGLRenderTarget(TRAIL_W, TRAIL_H, trailOpts);
    let trailWrite = new THREE.WebGLRenderTarget(TRAIL_W, TRAIL_H, trailOpts);
    const trailScene = new THREE.Scene();
    const trailCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const trailUniforms = {
      uPrevTrail: { value: trailRead.texture },
      uCursorUv: { value: new THREE.Vector2(0.5, 0.3) },
      uPrevCursorUv: { value: new THREE.Vector2(0.5, 0.3) },
      uHoverImagination: { value: 0 },
      uTime: { value: INITIAL_SCENE_TIME },
      uPaused: { value: 0 },
      uTexel: { value: new THREE.Vector2(1 / TRAIL_W, 1 / TRAIL_H) },
      uBoxAspect: { value: 2.94 },
    };
    const trailPassGeo = new THREE.PlaneGeometry(2, 2);
    const trailPassMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: TRAIL_FRAGMENT_SHADER,
      uniforms: trailUniforms,
      depthWrite: false,
      depthTest: false,
    });
    const trailPassMesh = new THREE.Mesh(trailPassGeo, trailPassMat);
    trailScene.add(trailPassMesh);
    disposables.push(trailRead, trailWrite, trailPassGeo, trailPassMat);

    const placeholderData = new Uint8Array([0, 0, 0, 0]);
    let heroTexture = new THREE.DataTexture(placeholderData, 1, 1, THREE.RGBAFormat);
    heroTexture.flipY = true;
    heroTexture.minFilter = THREE.LinearFilter;
    heroTexture.magFilter = THREE.LinearFilter;
    heroTexture.needsUpdate = true;

    const defaultImagBounds: UvBounds = { minX: 0.25, minY: 0.16, maxX: 0.78, maxY: 0.45 };
    const defaultLetters = buildDefaultLetterBounds(defaultImagBounds);
    const letterCycleTime = new Float32Array(IMAGINATION_LETTER_COUNT);
    const letterStateUniform = Array.from(
      { length: IMAGINATION_LETTER_COUNT },
      () => new THREE.Vector3(0, 0, 1),
    );
    const letterRangesUniform = defaultLetters.map((b) => new THREE.Vector2(b.minX, b.maxX));
    let prevHoveredLetter = -1;

    const heroUniforms = {
      uHeroTex: { value: heroTexture },
      uTrailTex: { value: trailRead.texture },
      uHeroRect: { value: new THREE.Vector4(0.1, 0.4, 0.8, 0.3) },
      uImagBounds: { value: new THREE.Vector4(0.25, 0.16, 0.78, 0.45) },
      uCursorUv: { value: new THREE.Vector2(0.5, 0.3) },
      uHoverImagination: { value: 0 },
      uLetterState: { value: letterStateUniform },
      uLetterRanges: { value: letterRangesUniform },
      uTime: { value: INITIAL_SCENE_TIME },
      uResolution: { value: new THREE.Vector2(initTW, initTH) },
      uActive: { value: isDashboardRef.current ? 1 : 0 },
      uPaused: { value: 0 },
      uOpacity: { value: transRef.current.heroOpacityCurrent },
    };
    const heroGeo = new THREE.PlaneGeometry(2, 2);
    const heroMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: HERO_TEXT_FRAGMENT_SHADER,
      uniforms: heroUniforms,
      transparent: true,
      premultipliedAlpha: false,
      blending: THREE.NormalBlending,
      depthWrite: false,
      depthTest: false,
    });
    const heroMesh = new THREE.Mesh(heroGeo, heroMat);
    heroMesh.position.z = 0.1;
    postScene.add(heroMesh);
    disposables.push(heroGeo, heroMat);

    let disposed = false;
    let currentAspect = aspect0;
    let viewportW = width0;
    let viewportH = height0;
    let sceneTime = initialSceneTime;
    let lastCueUpdate = -1;
    let lastCue = "";
    let lastAtmoAlt = -1;
    let lastAtmoMs = 0;
    let contextLost = false;
    let imagBounds: UvBounds = defaultImagBounds;
    let imagLetters: UvBounds[] = defaultLetters;
    let lastAtlasKey = "";
    let hoverImagTarget = 0;
    let hoverImagCurrent = 0;
    let hasPointerPos = false;
    let lastClientX = 0;
    let lastClientY = 0;
    const cursorUvTarget = new THREE.Vector2(0.5, 0.3);
    const cursorUvCurrent = new THREE.Vector2(0.5, 0.3);
    const prevCursorUv = new THREE.Vector2(0.5, 0.3);
    const pointerTarget = new THREE.Vector2(0, 0);
    const pointerCurrent = new THREE.Vector2(0, 0);

    const timer = new THREE.Timer();
    timer.connect(document);

    let lastImagRectStr = "";
    const updateHeroRect = () => {
      const scrollY = Math.max(window.scrollY, 0);
      const tState = transRef.current;
      const baseRect = computeHeroBoxRect(viewportW, viewportH, scrollY);
      const panOffsetPx = tState.active
        ? -(tState.camPosCurrent - scrollCurrent) * viewportH * 0.92
        : 0;
      const rect = {
        ...baseRect,
        top: baseRect.top + panOffsetPx,
      };
      const rectX = rect.left / Math.max(viewportW, 1);
      const rectY = 1 - (rect.top + rect.height) / Math.max(viewportH, 1);
      const rectW = rect.width / Math.max(viewportW, 1);
      const rectH = rect.height / Math.max(viewportH, 1);
      heroUniforms.uHeroRect.value.set(rectX, rectY, rectW, rectH);
      trailUniforms.uBoxAspect.value = rect.width / Math.max(rect.height, 1);

      const cr = uvBoundsToClientRect(imagBounds, rect);
      const nextImagRectStr = `${Math.round(cr.left)},${Math.round(cr.top)},${Math.round(cr.width)},${Math.round(cr.height)}`;
      if (nextImagRectStr !== lastImagRectStr) {
        lastImagRectStr = nextImagRectStr;
        renderer.domElement.dataset.imaginationRect = nextImagRectStr;
      }
      return rect;
    };

    const rebuildWordmarkTexture = (force = false) => {
      const rect = computeHeroBoxRect(viewportW, viewportH, 0);
      const isMobile = viewportW < 680;
      const rootStyle = getComputedStyle(document.documentElement);
      const displaySansVar = rootStyle.getPropertyValue("--font-serif").trim();
      const bodySansVar = rootStyle.getPropertyValue("--font-sans").trim();
      const robotoVar = rootStyle.getPropertyValue("--font-roboto").trim();
      const sansFont = [
        displaySansVar,
        bodySansVar,
        robotoVar,
        '"Plus Jakarta Sans"',
        '"Roboto"',
        "sans-serif",
      ]
        .filter(Boolean)
        .join(", ");
      const editorialSerifVar = rootStyle
        .getPropertyValue("--font-editorial-serif")
        .trim();
      const serifFont = [
        editorialSerifVar,
        '"Crimson Text"',
        "Georgia",
        '"Times New Roman"',
        "serif",
      ]
        .filter(Boolean)
        .join(", ");
      const key = `${Math.round(rect.width)}x${Math.round(rect.height)}:${isMobile ? "m" : "d"}:${sansFont}:${serifFont}`;
      if (!force && key === lastAtlasKey) {
        updateHeroRect();
        return;
      }
      lastAtlasKey = key;

      try {
        const atlas = buildHeroWordmarkAtlas(
          rect.width,
          rect.height,
          isMobile,
          sansFont,
          serifFont,
        );
        const nextTex = new THREE.DataTexture(
          atlas.data,
          atlas.width,
          atlas.height,
          THREE.RGBAFormat,
        );
        nextTex.flipY = true;
        nextTex.minFilter = THREE.LinearFilter;
        nextTex.magFilter = THREE.LinearFilter;
        nextTex.generateMipmaps = false;
        nextTex.needsUpdate = true;

        heroTexture.dispose();
        heroTexture = nextTex;
        heroUniforms.uHeroTex.value = heroTexture;
        imagBounds = atlas.imaginationBounds;
        imagLetters =
          atlas.imaginationLetters.length === IMAGINATION_LETTER_COUNT
            ? atlas.imaginationLetters
            : buildDefaultLetterBounds(imagBounds);
        for (let k = 0; k < IMAGINATION_LETTER_COUNT; k++) {
          const lb = imagLetters[k];
          letterRangesUniform[k].set(lb.minX, lb.maxX);
        }
        heroUniforms.uImagBounds.value.set(
          imagBounds.minX,
          imagBounds.minY,
          imagBounds.maxX,
          imagBounds.maxY,
        );
      } catch {
        // Keep previous texture if offscreen canvas creation fails.
      }
      updateHeroRect();
    };

    const triggerLetterCycle = (idx: number) => {
      if (idx < 0 || idx >= IMAGINATION_LETTER_COUNT) return;
      const elapsed = letterCycleTime[idx];
      if (elapsed === 0 || elapsed >= IMAGINATION_RETRIGGER_MIN_SEC) {
        letterCycleTime[idx] = 0.001;
      }
    };

    const evaluateHover = (clientX: number, clientY: number) => {
      const activeHero =
        isDashboardRef.current &&
        !wanderStateRef.current.active &&
        !transRef.current.active &&
        scrollPagesCurrent < 0.72;
      if (!activeHero) {
        hoverImagTarget = 0;
        prevHoveredLetter = -1;
        document.body.classList.remove("cursor-imagination");
        return;
      }
      const rect = computeHeroBoxRect(viewportW, viewportH, Math.max(window.scrollY, 0));
      const uv = clientToHeroLocalUv(clientX, clientY, rect);
      const res = computeLetterHoverTargets(uv.x, uv.y, imagLetters, imagBounds);
      cursorUvTarget.set(
        Math.max(0, Math.min(1, uv.x)),
        Math.max(0, Math.min(1, uv.y)),
      );
      if (!hasPointerPos) {
        cursorUvCurrent.copy(cursorUvTarget);
        prevCursorUv.copy(cursorUvTarget);
        hasPointerPos = true;
      }
      if (res.inside && res.activeIndex >= 0) {
        if (res.activeIndex !== prevHoveredLetter) {
          if (prevHoveredLetter >= 0) {
            const step = res.activeIndex > prevHoveredLetter ? 1 : -1;
            for (let k = prevHoveredLetter + step; k !== res.activeIndex + step; k += step) {
              triggerLetterCycle(k);
            }
          } else {
            triggerLetterCycle(res.activeIndex);
          }
          prevHoveredLetter = res.activeIndex;
        } else {
          // Rate-limited by IMAGINATION_RETRIGGER_MIN_SEC so hovering a settled letter smoothly re-dissolves it.
          triggerLetterCycle(res.activeIndex);
        }
      } else {
        prevHoveredLetter = -1;
      }
      hoverImagTarget = res.inside ? 1 : 0;
      document.body.classList.toggle("cursor-imagination", res.inside);
    };

    const resize = (w: number, h: number) => {
      const safeW = Math.max(w, 1);
      const safeH = Math.max(h, 1);
      viewportW = safeW;
      viewportH = safeH;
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
      heroUniforms.uResolution.value.set(targetW, targetH);
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, getMaxPixelRatio()),
      );
      renderer.setSize(safeW, safeH, false);
      rebuildWordmarkTexture();
    };

    const syncAtmosphere = (camPosVal: number, force = false) => {
      const realm = transRef.current.toRealm;
      if (realm === "horizon" || wanderStateRef.current.active) {
        return;
      }
      const now = performance.now();
      if (realm === "space") {
        if (!force && now - lastAtmoMs < 180 && lastAtmoAlt === 420.0) {
          return;
        }
        lastAtmoMs = now;
        lastAtmoAlt = 420.0;
        setAtmosphere(420.0, "Deep Space");
        return;
      }
      const alt =
        camPosVal <= 1
          ? Number(Math.max(2, 85.0 - Math.max(0, camPosVal) * 83.0).toFixed(1))
          : Number(
              Math.max(
                0,
                2.0 * (1 - (camPosVal - 1) / (GROUND_CAM_POS - 1)),
              ).toFixed(1),
            );
      const nextLayer = computeLayerName(
        camPosVal,
        auroraTargetRef.current > 0.5,
      );
      if (
        !force &&
        now - lastAtmoMs < 180 &&
        Math.abs(alt - lastAtmoAlt) < 0.4
      ) {
        return;
      }
      lastAtmoMs = now;
      lastAtmoAlt = alt;
      setAtmosphere(alt, nextLayer);
    };

    const updateScene = (t: number, dt = 0.016) => {
      const wander = wanderStateRef.current;
      const meadow = meadowEffectRef.current;
      const tState = transRef.current;
      const vh = Math.max(window.innerHeight, 1);
      const wanderActiveNow = wander.active && !tState.active;
      const galleryWanderActive = wanderActiveNow && wander.mode === "gallery";
      const panX = wanderActiveNow ? wander.camX / vh : 0;
      const panY = wanderActiveNow ? wander.camY / vh : 0;
      const isPaused = motionRef.current.paused || motionRef.current.reducedMotion;
      const nowMs = performance.now();

      if (tState.active) {
        if (isPaused || tState.durationMs <= 0) {
          tState.active = false;
          tState.dir = 0;
          tState.panDistance = 0;
          tState.durationMs = 0;
          tState.camPosCurrent = tState.toCamPos;
          tState.camPagesCurrent = tState.toCamPages;
          tState.horizonTargetCurrent = tState.toHorizonTarget;
          tState.heroOpacityCurrent = tState.toRealm === "dashboard" ? 1 : 0;
          tState.panVelCurrent = 0;
          setTransitionState(tState.toRealm, 0, false, 0, 0);
        } else {
          const rawElapsed = nowMs - tState.startMs;
          const p = Math.max(0, Math.min(1, rawElapsed / tState.durationMs));
          const env = computePanEnvelope(p);
          tState.camPosCurrent =
            tState.fromCamPos + (tState.toCamPos - tState.fromCamPos) * env.eased;
          tState.camPagesCurrent =
            tState.fromCamPages + (tState.toCamPages - tState.fromCamPages) * env.eased;
          tState.horizonTargetCurrent =
            tState.fromHorizonTarget +
            (tState.toHorizonTarget - tState.fromHorizonTarget) * env.eased;
          tState.panVelCurrent =
            env.velocity * Math.min(1, Math.max(0.32, tState.panDistance));
          const heroRelevant =
            tState.toRealm === "dashboard" ||
            (tState.fromRealm === "dashboard" && Math.abs(tState.fromCamPos) < 0.42);
          tState.heroOpacityCurrent = heroRelevant
            ? 1 - smoothstep(0.06, 0.34, Math.abs(tState.camPosCurrent))
            : 0;
          if (p >= 1) {
            tState.active = false;
            tState.dir = 0;
            tState.panDistance = 0;
            tState.durationMs = 0;
            tState.camPosCurrent = tState.toCamPos;
            tState.camPagesCurrent = tState.toCamPages;
            tState.horizonTargetCurrent = tState.toHorizonTarget;
            tState.heroOpacityCurrent = tState.toRealm === "dashboard" ? 1 : 0;
            tState.panVelCurrent = 0;
            setTransitionState(tState.toRealm, 0, false, 0, 0);
          }
        }
      } else {
        if (tState.toRealm === "dashboard") {
          if (nowMs >= tState.seamlessHoldUntil) {
            const maxScroll = Math.max(document.documentElement.scrollHeight - vh, 0);
            const y = Math.max(window.scrollY, 0);
            const landing = computeFooterLandingCamera(
              y,
              maxScroll,
              vh,
              0.0,
              1.0,
              tState.dashboardSpanPages,
            );
            tState.dashboardSpanPages = landing.contentSpanPages;
            tState.camPosCurrent = landing.camPos;
            tState.camPagesCurrent = landing.camPages;
            tState.horizonTargetCurrent = 0;
            tState.heroOpacityCurrent =
              1 - smoothstep(0.75, 1.12, scrollPagesCurrent);
          }
        } else if (tState.toRealm === "space" || tState.toRealm === "atmosphere" || notFoundRef.current) {
          tState.camPosCurrent = getRealmCamPos("space");
          tState.camPagesCurrent = getRealmCamPages("space", tState.dashboardSpanPages);
          tState.horizonTargetCurrent = 0;
          tState.heroOpacityCurrent = 0;
        } else if (tState.toRealm === "horizon") {
          tState.camPosCurrent = getRealmCamPos("horizon");
          tState.camPagesCurrent = getRealmCamPages("horizon", tState.dashboardSpanPages);
          tState.horizonTargetCurrent = 1;
          tState.heroOpacityCurrent = 0;
        } else if (tState.toRealm === "ground") {
          const targetCamPos = getRealmCamPos("ground");
          const targetCamPages = getRealmCamPages("ground", tState.dashboardSpanPages);
          if (
            isPaused ||
            dt <= 0 ||
            Math.abs(targetCamPos - tState.camPosCurrent) < 0.002
          ) {
            tState.camPosCurrent = targetCamPos;
            tState.camPagesCurrent = targetCamPages;
          } else {
            const ease = 1 - Math.exp(-4.0 * dt);
            tState.camPosCurrent += (targetCamPos - tState.camPosCurrent) * ease;
            tState.camPagesCurrent += (targetCamPages - tState.camPagesCurrent) * ease;
          }
          tState.horizonTargetCurrent = 0;
          tState.heroOpacityCurrent = 0;
        }
        tState.panVelCurrent = 0;
      }

      const auroraTarget = auroraTargetRef.current;
      if (isPaused || dt <= 0 || Math.abs(auroraTarget - skyUniforms.uAurora.value) < 0.002) {
        skyUniforms.uAurora.value = auroraTarget;
      } else {
        skyUniforms.uAurora.value +=
          (auroraTarget - skyUniforms.uAurora.value) * (1 - Math.exp(-3.2 * dt));
      }

      const camPos = tState.camPosCurrent;
      currentCamPosRef.current = camPos;
      currentCamPagesRef.current = tState.camPagesCurrent;
      currentSceneTimeRef.current = t;
      currentDashboardSpanRef.current = tState.dashboardSpanPages;
      const camClamped = Math.max(0, Math.min(1, camPos));
      const spaceMix = smoothstep(-0.02, -0.32, camPos);
      // Do not jump straight to wander.cloudDensity while panning into /gallery,
      // and never turn on the cumulus sea while wandering deep space in /projects.
      const panCloudSea = tState.horizonTargetCurrent * smoothstep(0.58, 0.99, camClamped);
      const cloudSeaMix = tState.active
        ? panCloudSea
        : Math.max(panCloudSea, galleryWanderActive ? wander.cloudDensity : 0);

      const heroActive =
        tState.heroOpacityCurrent > 0.01 &&
        (tState.active || (!wander.active && isDashboardRef.current && scrollPagesCurrent < 1.15));

      // Smoothly ease warm golden meadow sunlight bloom (serene rise on hover, slow fade on leave).
      if (!isPaused && dt > 0) {
        meadow.sendBurst = Math.max(0, meadow.sendBurst - dt * 0.42);
        const bloomTarget = camPos > 0.95 ? Math.max(meadow.sunBloomTarget, meadow.sendBurst * 0.85) : 0;
        const rate = bloomTarget > meadow.sunBloom ? 2.4 : 1.15;
        meadow.sunBloom += (bloomTarget - meadow.sunBloom) * (1 - Math.exp(-rate * dt));
        if (Math.abs(bloomTarget - meadow.sunBloom) < 0.002) {
          meadow.sunBloom = bloomTarget;
        }
      }
      const sunBloomNow = isPaused ? 0 : meadow.sunBloom;

      renderer.domElement.dataset.skyRealm = tState.toRealm;
      renderer.domElement.dataset.panActive = tState.active ? "true" : "false";
      renderer.domElement.dataset.panDir = String(tState.active ? tState.dir : 0);
      renderer.domElement.dataset.panDistance = tState.panDistance.toFixed(2);
      renderer.domElement.dataset.panDuration = String(tState.durationMs);
      renderer.domElement.dataset.camPos = camPos.toFixed(3);
      renderer.domElement.dataset.cloudSea = cloudSeaMix.toFixed(3);

      skyUniforms.uTime.value = t;
      skyUniforms.uScroll.value = camClamped;
      skyUniforms.uScrollPages.value = tState.camPagesCurrent;
      skyUniforms.uWanderPan.value.set(panX, panY);
      skyUniforms.uCloudSea.value = cloudSeaMix;
      skyUniforms.uCamPos.value = camPos;
      skyUniforms.uCamPages.value = tState.camPagesCurrent;
      skyUniforms.uHorizonTarget.value = tState.horizonTargetCurrent;
      skyUniforms.uPaused.value = isPaused ? 1 : 0;
      skyUniforms.uSunBloom.value = sunBloomNow;
      pointerCurrent.lerp(pointerTarget, 0.04);
      skyUniforms.uPointer.value.copy(pointerCurrent);

      postUniforms.uPanVel.value = isPaused ? 0 : tState.panVelCurrent;
      postUniforms.uTime.value = t;

      updateHeroRect();
      prevCursorUv.copy(cursorUvCurrent);
      let maxLetterHover = 0;
      let activeLetterCount = 0;
      const safeDt = Math.max(dt, 0.012);
      if (isPaused) {
        cursorUvCurrent.copy(cursorUvTarget);
        hoverImagCurrent = hoverImagTarget;
        for (let k = 0; k < IMAGINATION_LETTER_COUNT; k++) {
          letterCycleTime[k] = 0;
          letterStateUniform[k].set(0, 0, 1);
        }
      } else {
        cursorUvCurrent.lerp(cursorUvTarget, 0.34);
        const hRate = hoverImagTarget > hoverImagCurrent ? 4.4 : 2.6;
        hoverImagCurrent += (hoverImagTarget - hoverImagCurrent) * (1 - Math.exp(-hRate * safeDt));
        if (Math.abs(hoverImagTarget - hoverImagCurrent) < 0.002) {
          hoverImagCurrent = hoverImagTarget;
        }
        for (let k = 0; k < IMAGINATION_LETTER_COUNT; k++) {
          let elapsed = letterCycleTime[k];
          if (elapsed > 0) {
            elapsed += dt;
            if (elapsed >= IMAGINATION_CYCLE_DURATION_SEC) {
              elapsed = 0;
            }
            letterCycleTime[k] = elapsed;
          }
          const st = evaluateImaginationLetterCycle(elapsed);
          letterStateUniform[k].set(st.dissolve, st.aurora, st.opacity);
          const intensity = Math.max(st.dissolve, st.aurora, 1 - st.opacity);
          if (intensity > maxLetterHover) maxLetterHover = intensity;
          if (st.active) activeLetterCount++;
        }
      }
      renderer.domElement.dataset.imaginationHover = maxLetterHover.toFixed(2);
      renderer.domElement.dataset.imaginationActiveLetters = String(activeLetterCount);

      heroUniforms.uActive.value = heroActive ? 1 : 0;
      heroUniforms.uOpacity.value = tState.heroOpacityCurrent;
      heroUniforms.uTime.value = t;
      heroUniforms.uPaused.value = isPaused ? 1 : 0;
      heroUniforms.uCursorUv.value.copy(cursorUvCurrent);
      heroUniforms.uHoverImagination.value = maxLetterHover;

      trailUniforms.uCursorUv.value.copy(cursorUvCurrent);
      trailUniforms.uPrevCursorUv.value.copy(prevCursorUv);
      trailUniforms.uHoverImagination.value =
        heroActive && !tState.active && isDashboardRef.current ? hoverImagCurrent : 0;
      trailUniforms.uTime.value = t;
      trailUniforms.uPaused.value = isPaused ? 1 : 0;

      // Birds fly from the cumulus horizon all the way across the open meadow sky (never in deep space).
      const spaceSuppress = Math.max(0, 1 - spaceMix * 1.4);
      const groundSuppress = 1 - smoothstep(1.08, 1.38, camPos);
      const meadowBirdLift = smoothstep(0.92, 1.46, camPos);
      const birdVis =
        Math.max(
          smoothstep(0.65, 0.78, camClamped) * (1 - tState.horizonTargetCurrent),
          smoothstep(0.55, 0.95, camClamped) *
            smoothstep(0.25, 0.75, tState.horizonTargetCurrent) *
            0.85,
          meadowBirdLift * 0.94,
        ) * spaceSuppress;
      const horizonT = Math.max(
        Math.max(0, Math.min(1, (camClamped - 0.65) / 0.35)),
        smoothstep(0.55, 0.98, camClamped) * tState.horizonTargetCurrent,
        meadowBirdLift,
      );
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
        const baseY =
          (tState.horizonTargetCurrent > 0.35 ? bird.baseY - 0.28 : bird.baseY) +
          meadowBirdLift * 0.24;
        const y = baseY + horizonRise + Math.sin(t * 0.65 + bird.flapPhase) * bird.ampY;
        const flap = Math.sin(t * bird.flapFreq + bird.flapPhase) * 0.58;
        bird.group.position.set(x, y, 0);
        bird.leftWing.rotation.z = -flap;
        bird.rightWing.rotation.z = flap;
        if (Math.abs(x) < currentAspect * 0.85 && Math.abs(y) < 0.95) {
          birdInView = true;
        }
      }

      // Plane cruises strictly above the cumulus horizon and below deep outer space.
      const plane = computePlanePosition(t, currentAspect, camClamped, galleryWanderActive, panY);
      const planeX = plane.x - panX * 0.34 * 2.0;
      const planeY = plane.y;
      const planeBand =
        (galleryWanderActive
          ? 0.88
          : smoothstep(0.16, 0.28, camClamped) * (1.0 - smoothstep(0.64, 0.76, camClamped))) *
        spaceSuppress *
        groundSuppress;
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
          const u = i / (TRAIL_POINTS - 1);
          const back = u * 0.52;
          const fade = Math.pow(1.0 - u, 1.25);
          const shear =
            (Math.sin(u * 9.5 - t * 1.45) * 0.0085 +
              Math.sin(u * 17.0 - t * 2.2 + 1.3) * 0.0032) *
            u;
          posAttr.setXYZ(
            i,
            planeX - 0.015 - back,
            planeY - back * 0.055 + shear,
            -0.05,
          );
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

      // Meteors streak through outer space (Dashboard hero & deep space /projects), never on Earth ground or gallery horizon.
      const meteor = computeMeteorState(
        t,
        currentAspect,
        spaceMix > 0.5 ? 0 : tState.camPagesCurrent,
      );
      meteorMesh.visible =
        meteor.active &&
        tState.horizonTargetCurrent < 0.3 &&
        camPos < 0.85 &&
        !galleryWanderActive;
      if (meteorMesh.visible) {
        meteorMesh.position.set(meteor.x, meteor.y, 0.05);
        meteorMat.opacity =
          Math.sin(meteor.progress * Math.PI) *
          (1 - tState.horizonTargetCurrent) *
          (1 - smoothstep(0.65, 0.85, camPos));
        const dx = -currentAspect * 1.23;
        const dy = 0.50 - 0.94;
        meteorMesh.rotation.z = Math.atan2(dy, dx);
      }

      // Sparse tiny leaves drift serenely around the small lone tree with calm pauses between drifts.
      const leafPanT = Math.max(0, Math.min(1, (camPos - 1.0) / 0.62));
      const leafVis = Math.max(0, Math.min(1, (camPos - 1.15) / 0.40));
      const leafRise = -(1.0 - leafPanT) * 1.44;
      const showLeaves = leafVis > 0.01;
      const leafCycle = 15.5;
      const leafActiveWindow = 0.34;
      for (const leaf of leafPool) {
        if (!showLeaves) {
          leaf.mesh.visible = false;
          continue;
        }
        const rawCycle =
          ((t * (0.68 + leaf.speedY * 2.2) + leaf.phase) % leafCycle) /
          leafCycle;
        if (rawCycle >= leafActiveWindow) {
          leaf.mesh.visible = false;
          continue;
        }
        leaf.mesh.visible = true;
        const prog = rawCycle / leafActiveWindow;
        const fadeEnv =
          smoothstep(0.0, 0.16, prog) * (1.0 - smoothstep(0.72, 1.0, prog));
        const gustX = Math.sin(t * leaf.swayFreq + leaf.phase) * leaf.swayAmp;
        const gustY =
          Math.cos(t * leaf.swayFreq * 0.72 + leaf.phase) * leaf.swayAmp * 0.36;
        const lx =
          leaf.startX -
          pointerCurrent.x * 0.0116 * currentAspect * 2 +
          prog * (0.095 + leaf.speedX * 0.95) +
          gustX;
        const ly =
          leaf.startY -
          prog * (0.052 + leaf.speedY * 0.62) +
          gustY +
          leafRise;
        leaf.mesh.position.set(lx, ly, 0.04);
        leaf.mesh.rotation.z =
          t * leaf.spinSpeed +
          leaf.phase +
          Math.sin(t * leaf.swayFreq) * 0.36;
        const flutter =
          0.42 + 0.58 * Math.abs(Math.sin(t * leaf.flutterFreq + leaf.phase));
        leaf.mesh.scale.set(leaf.scale, leaf.scale * flutter, 1);
        leaf.mat.opacity = leaf.baseOpacity * leafVis * fadeEnv;
      }

      // One-shot luminous dandelion seeds drifting lazily upward from the sunlit crest on contact link hover.
      if (meadow.seedPulseSeq !== lastSeedPulseSeq) {
        lastSeedPulseSeq = meadow.seedPulseSeq;
        if (!isPaused && camPos > 1.05) {
          for (let j = 0; j < 4; j++) {
            const seed = meadowSeedPool[seedCursor % MEADOW_SEED_POOL_COUNT];
            seedCursor += 1;
            const spread = (j - 1.5) * 0.08 + (Math.sin(t * 3.1 + j * 1.9) * 0.03);
            seed.active = true;
            seed.age = 0;
            seed.life = 3.8 + j * 0.38;
            seed.startX = spread * currentAspect * 0.42;
            seed.startY = -0.22 + j * 0.028;
            seed.vx = 0.065 + j * 0.016;
            seed.vy = 0.062 + (j % 2) * 0.022;
            seed.driftPhase = t + j * 1.7;
            seed.driftAmp = 0.026 + (j % 3) * 0.008;
            seed.scale = 0.58 + (j % 3) * 0.16;
          }
        }
      }
      for (const seed of meadowSeedPool) {
        if (!seed.active || camPos <= 0.95) {
          seed.mesh.visible = false;
          if (camPos <= 0.95) seed.active = false;
          continue;
        }
        if (!isPaused && dt > 0) {
          seed.age += dt;
        }
        if (seed.age >= seed.life) {
          seed.active = false;
          seed.mesh.visible = false;
          continue;
        }
        const p = seed.age / seed.life;
        const alpha = smoothstep(0.0, 0.18, p) * (1.0 - smoothstep(0.62, 1.0, p)) * leafVis;
        const sx =
          seed.startX +
          seed.vx * seed.age +
          Math.sin(seed.age * 1.35 + seed.driftPhase) * seed.driftAmp;
        const sy =
          seed.startY +
          seed.vy * seed.age +
          Math.cos(seed.age * 1.05 + seed.driftPhase) * (seed.driftAmp * 0.55) +
          leafRise;
        seed.mesh.visible = alpha > 0.01;
        seed.mesh.position.set(sx, sy, 0.06);
        seed.mesh.rotation.z = -0.22 + Math.sin(seed.age * 1.2 + seed.driftPhase) * 0.18;
        seed.mesh.scale.setScalar(seed.scale);
        seed.mat.opacity = alpha * 0.92;
      }

      // Celebratory folded paper glider soaring across the open meadow sky when the user dispatches a brief on /contact.
      const gliderAllowed = meadow.planeActive && camPos > 0.85;
      if (gliderAllowed && !isPaused && dt > 0) {
        meadow.planeProgress += dt / 3.1;
        if (meadow.planeProgress >= 1) {
          meadow.planeActive = false;
          meadow.planeProgress = 0;
        }
      }
      const showPaperGlider = meadow.planeActive && camPos > 0.85;
      paperPlaneMesh.visible = showPaperGlider;
      paperTrailLine.visible = showPaperGlider;
      if (showPaperGlider) {
        const evalGlider = (s: number) => {
          const x = -0.58 * currentAspect + s * (currentAspect * 1.92);
          const y =
            -0.62 +
            Math.sin(s * Math.PI * 0.76) * 0.74 +
            s * 0.68 +
            Math.sin(s * Math.PI * 2.4) * 0.045;
          return { x, y };
        };
        const prog = Math.max(0, Math.min(1, meadow.planeProgress));
        const curPos = evalGlider(prog);
        const aheadPos = evalGlider(Math.min(1, prog + 0.012));
        const envAlpha = smoothstep(0.0, 0.08, prog) * (1.0 - smoothstep(0.86, 1.0, prog));
        paperPlaneMesh.position.set(curPos.x, curPos.y, 0.08);
        paperPlaneMesh.rotation.z = Math.atan2(aheadPos.y - curPos.y, aheadPos.x - curPos.x);
        const bank = 0.88 + 0.16 * Math.cos(prog * Math.PI * 2.6);
        paperPlaneMesh.scale.set(1.38, 1.38 * bank, 1);
        paperMat.opacity = envAlpha;
        paperTrailMat.opacity = 0.78 * envAlpha;

        const pAttr = paperTrailGeo.getAttribute("position") as THREE.BufferAttribute;
        const cAttr = paperTrailGeo.getAttribute("color") as THREE.BufferAttribute;
        for (let i = 0; i < PAPER_TRAIL_POINTS; i++) {
          const frac = i / (PAPER_TRAIL_POINTS - 1);
          const backS = Math.max(0, prog - frac * 0.24);
          const pt = evalGlider(backS);
          const fade = 1.0 - frac;
          pAttr.setXYZ(i, pt.x, pt.y, 0.06);
          cAttr.setXYZ(i, 0.74 + 0.26 * fade, 0.86 + 0.14 * fade, 0.98 + 0.02 * fade);
        }
        pAttr.needsUpdate = true;
        cAttr.needsUpdate = true;
      }

      if (!wander.active && Math.abs(t - lastCueUpdate) > 0.9) {
        lastCueUpdate = t;
        const auroraNow = auroraTargetRef.current > 0.5;
        const nextCue =
          tState.toRealm === "space"
            ? meteor.active
              ? "Deep-space meteor"
              : "Galaxy and cosmic nebulas"
            : tState.toRealm === "ground" || camPos >= 1.24
              ? showPaperGlider
                ? "Paper glider riding the breeze"
                : "Breeze and falling leaves"
              : camClamped >= 0.78
                ? birdInView && birdVis > 0.25
                  ? "Birds passing"
                  : "Cumulus horizon"
                : meteor.active
                  ? "Meteor streak"
                  : camClamped < 0.18
                    ? auroraNow
                      ? "Stratospheric aurora limb"
                      : "Starfield and stratosphere limb"
                    : auroraNow && camClamped < 0.44
                      ? "Stratospheric aurora"
                      : showPlane && planeBand > 0.25 && Math.abs(planeX) < currentAspect * 0.9 && Math.abs(planeY) < 0.95
                        ? "Distant plane"
                        : birdInView && birdVis > 0.25
                          ? "Birds passing"
                          : camClamped < 0.44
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
      if (heroUniforms.uActive.value > 0.5) {
        trailUniforms.uPrevTrail.value = trailRead.texture;
        renderer.setRenderTarget(trailWrite);
        renderer.render(trailScene, trailCamera);
        const swap = trailRead;
        trailRead = trailWrite;
        trailWrite = swap;
        heroUniforms.uTrailTex.value = trailRead.texture;
      }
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
      const scrollBlend = isMobileViewport() ? Math.min(1, dt * 22) : 1;
      scrollCurrent += (scrollTarget - scrollCurrent) * scrollBlend;
      scrollPagesCurrent += (scrollPagesTarget - scrollPagesCurrent) * scrollBlend;
      if (Math.abs(scrollTarget - scrollCurrent) < 0.0002) {
        scrollCurrent = scrollTarget;
      }
      if (Math.abs(scrollPagesTarget - scrollPagesCurrent) < 0.0005) {
        scrollPagesCurrent = scrollPagesTarget;
      }
      updateScene(sceneTime, dt);
      syncAtmosphere(transRef.current.camPosCurrent);
      renderFrame();
    };

    const syncLoop = () => {
      if (hasPointerPos) {
        evaluateHover(lastClientX, lastClientY);
      }
      if (shouldRun()) {
        renderer.setAnimationLoop(animate);
      } else {
        renderer.setAnimationLoop(null);
        updateScene(sceneTime, 0);
        syncAtmosphere(transRef.current.camPosCurrent, true);
        renderFrame();
      }
    };

    resize(width0, height0);
    updateScene(sceneTime, 0);
    syncAtmosphere(transRef.current.camPosCurrent, true);
    renderFrame();
    syncLoop();

    let clearHandoffRaf = 0;
    if (
      pendingHandoffStart ||
      document.documentElement.classList.contains("is-pan-handoff-space")
    ) {
      clearHandoffRaf = window.requestAnimationFrame(() => {
        clearHandoffRaf = 0;
        document.documentElement.classList.remove("is-pan-handoff-space");
        if (pendingHandoffStart && transRef.current.active) {
          pendingHandoffStart = false;
          transRef.current.startMs =
            performance.now() + HANDOFF_PAN_START_DELAY_MS;
          window.dispatchEvent(
            new CustomEvent("sky-handoff-pan-started", {
              detail: {
                durationMs: transRef.current.durationMs,
                delayMs: HANDOFF_PAN_START_DELAY_MS,
              },
            }),
          );
        }
      });
    }

    if ("fonts" in document) {
      const rootStyle = getComputedStyle(document.documentElement);
      const primaryDisplay = rootStyle
        .getPropertyValue("--font-serif")
        .split(",")[0]
        ?.trim();
      const primaryEditorialSerif = rootStyle
        .getPropertyValue("--font-editorial-serif")
        .split(",")[0]
        ?.trim();
      const fontLoads: Array<Promise<FontFace[]>> = [
        document.fonts.load('italic 600 64px "Crimson Text"'),
        document.fonts.load('400 64px "Crimson Text"'),
        document.fonts.load('italic 400 64px "Crimson Text"'),
        document.fonts.load('400 64px "Plus Jakarta Sans"'),
        document.fonts.load('400 64px "Roboto"'),
      ];
      if (primaryEditorialSerif) {
        fontLoads.unshift(
          document.fonts.load(`italic 600 64px ${primaryEditorialSerif}`),
          document.fonts.load(`400 64px ${primaryEditorialSerif}`),
        );
      }
      if (primaryDisplay) {
        fontLoads.unshift(document.fonts.load(`400 64px ${primaryDisplay}`));
      }
      Promise.allSettled([...fontLoads, document.fonts.ready]).then(() => {
        if (disposed) return;
        rebuildWordmarkTexture(true);
        updateScene(sceneTime, 0);
        renderFrame();
      });
    }

    wanderStateRef.current.onManualMove = () => {
      updateScene(sceneTime, 0);
      renderFrame();
    };

    let cachedVh = Math.max(window.innerHeight, 1);
    let cachedMaxScroll = Math.max(
      document.documentElement.scrollHeight - cachedVh,
      0,
    );
    let scrollRafId = 0;

    const refreshScrollBounds = () => {
      const nextVh = Math.max(window.innerHeight, 1);
      cachedVh = isMobileViewport() ? Math.max(cachedVh, nextVh) : nextVh;
      cachedMaxScroll = Math.max(
        document.documentElement.scrollHeight - nextVh,
        0,
      );
    };

    const readCachedScrollMetrics = () => {
      const y = Math.max(window.scrollY, 0);
      const safeMax = cachedMaxScroll;
      return {
        ratio: safeMax <= 1 ? 0 : Math.min(1, y / safeMax),
        pages: y / Math.max(cachedVh, 1),
      };
    };

    const syncScrollNow = (forceRender: boolean, refreshBounds = false) => {
      if (refreshBounds) {
        refreshScrollBounds();
      }
      const metrics = refreshBounds
        ? computeScrollMetrics()
        : readCachedScrollMetrics();
      scrollTarget = metrics.ratio;
      scrollPagesTarget = metrics.pages;
      if (forceRender || !shouldRun()) {
        scrollCurrent = scrollTarget;
        scrollPagesCurrent = scrollPagesTarget;
        if (hasPointerPos) {
          evaluateHover(lastClientX, lastClientY);
        } else {
          updateHeroRect();
        }
        updateScene(sceneTime, 0);
        syncAtmosphere(transRef.current.camPosCurrent, true);
        renderFrame();
      }
    };

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      // Ignore small height-only toolbar chrome shifts during mobile touch scroll-up.
      if (
        isMobileViewport() &&
        Math.abs(rect.width - viewportW) < 2 &&
        Math.abs(rect.height - viewportH) < 160
      ) {
        refreshScrollBounds();
        return;
      }
      resize(rect.width, rect.height);
      syncScrollNow(true, true);
    });
    ro.observe(container);

    const bodyRo = new ResizeObserver(() => {
      refreshScrollBounds();
      syncScrollNow(false, false);
    });
    bodyRo.observe(document.body);

    const onScroll = () => {
      const metrics = readCachedScrollMetrics();
      scrollTarget = metrics.ratio;
      scrollPagesTarget = metrics.pages;
      if (!shouldRun()) {
        if (scrollRafId === 0) {
          scrollRafId = window.requestAnimationFrame(() => {
            scrollRafId = 0;
            if (disposed) return;
            syncScrollNow(false, false);
          });
        }
      }
    };

    const onVisibility = () => syncLoop();
    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      lastClientX = event.clientX;
      lastClientY = event.clientY;
      pointerTarget.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      evaluateHover(event.clientX, event.clientY);
      if (!shouldRun()) {
        updateScene(sceneTime, 0);
        renderFrame();
      }
    };
    const onPointerLeave = () => {
      hoverImagTarget = 0;
      prevHoveredLetter = -1;
      document.body.classList.remove("cursor-imagination");
      if (!shouldRun()) {
        updateScene(sceneTime, 0);
        renderFrame();
      }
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

    const onLinkClickCapture = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target as Element | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const rawHref = anchor.getAttribute("href") || "";
      if (!rawHref.startsWith("/") || rawHref.startsWith("//")) return;
      const tState = transRef.current;
      const cleanHref = normalizeRoutePath(rawHref.split("?")[0]?.split("#")[0] || "/");
      if (
        resolveRouteRealm(cleanHref) === "ground" &&
        tState.camPosCurrent >= LAND_SEAMLESS_THRESHOLD
      ) {
        tState.seamlessHoldUntil = performance.now() + 1200;
      }
      if (
        notFoundRef.current ||
        resolveRouteRealm(prevPathRef.current) === "atmosphere"
      ) {
        writePendingSkyPan({
          fromPath: "/__404__",
          toPath: cleanHref,
          fromCamPos: tState.camPosCurrent,
          fromCamPages: tState.camPagesCurrent,
          dashboardSpanPages: tState.dashboardSpanPages,
          sceneTime,
          auroraActive: auroraTargetRef.current > 0.5,
          ts: Date.now(),
        });
      }
      pendingOriginRef.current = {
        camPos: tState.camPosCurrent,
        camPages: tState.camPagesCurrent,
        dashboardSpanPages: tState.dashboardSpanPages,
        ts: performance.now(),
      };
    };

    document.addEventListener("click", onLinkClickCapture, { capture: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionPrefChange = () => syncLoop();
    mq.addEventListener("change", onMotionPrefChange);

    const onPauseSync = () => {
      syncAtmosphere(transRef.current.camPosCurrent, true);
      syncLoop();
    };
    window.addEventListener("sky-motion-sync", onPauseSync);

    return () => {
      disposed = true;
      if (scrollRafId !== 0) window.cancelAnimationFrame(scrollRafId);
      if (clearHandoffRaf !== 0) window.cancelAnimationFrame(clearHandoffRaf);
      document.documentElement.classList.remove("is-pan-handoff-space");
      document.body.classList.remove("cursor-imagination");
      wanderStateRef.current.onManualMove = null;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      bodyRo.disconnect();
      document.removeEventListener("click", onLinkClickCapture, { capture: true });
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      mq.removeEventListener("change", onMotionPrefChange);
      window.removeEventListener("sky-motion-sync", onPauseSync);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      timer.dispose();
      heroTexture.dispose();
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [
    setCue,
    setWebglFailed,
    setAtmosphere,
    setAuroraActive,
    setTransitionState,
    consumeInitialSkyPan,
    wanderStateRef,
    meadowEffectRef,
    currentCamPosRef,
    currentCamPagesRef,
    currentSceneTimeRef,
    currentDashboardSpanRef,
  ]);

  useEffect(() => {
    window.dispatchEvent(new Event("sky-motion-sync"));
  }, [paused, reducedMotion]);

  const staticRouteFading = (paused || reducedMotion) && leavingPath !== null;
  const backdropClassName = [
    "sky-backdrop",
    webglFailed ? "is-webgl-fallback" : "",
    staticRouteFading ? "is-static-route-fading" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={containerRef}
      className={backdropClassName}
      aria-hidden="true"
    />
  );
}
