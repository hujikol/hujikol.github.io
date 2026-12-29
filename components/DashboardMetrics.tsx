"use client";

import { useEffect, useRef, useState } from "react";
import { CAREER_METRICS } from "@/lib/portfolio-data";
import { useSky } from "./SkyContext";

interface ParsedMetric {
  prefix: string;
  target: number;
  suffix: string;
  decimals: number;
  useCommas: boolean;
}

function parseLeadingNumber(raw: string): ParsedMetric | null {
  const match = raw.match(/^([^0-9]*)([0-9][0-9,]*(?:\.[0-9]+)?)(.*)$/);
  if (!match) return null;
  const [, prefix, numText, suffix] = match;
  if (/[0-9]/.test(suffix) && !suffix.trim().startsWith("/")) {
    return null;
  }
  const cleanNum = numText.replace(/,/g, "");
  const target = Number(cleanNum);
  if (!Number.isFinite(target) || target <= 0) return null;
  const dotIdx = cleanNum.indexOf(".");
  return {
    prefix,
    target,
    suffix,
    decimals: dotIdx >= 0 ? cleanNum.length - dotIdx - 1 : 0,
    useCommas: numText.includes(","),
  };
}

function formatCount(value: number, spec: ParsedMetric): string {
  const fixed = spec.decimals > 0 ? value.toFixed(spec.decimals) : String(Math.round(value));
  if (!spec.useCommas) {
    return `${spec.prefix}${fixed}${spec.suffix}`;
  }
  const [intPart, fracPart] = fixed.split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${spec.prefix}${fracPart ? `${grouped}.${fracPart}` : grouped}${spec.suffix}`;
}

export function DashboardMetrics() {
  const { paused, reducedMotion } = useSky();
  const sectionRefs = useRef<Array<HTMLElement | null>>([]);
  const animatedFlagsRef = useRef<boolean[]>(CAREER_METRICS.map(() => false));
  const [displayValues, setDisplayValues] = useState<string[]>(() =>
    CAREER_METRICS.map((item) => item.value),
  );

  // Per-section count-up animation when each full-viewport metric scrolls into view.
  useEffect(() => {
    if (paused || reducedMotion) {
      setDisplayValues(CAREER_METRICS.map((item) => item.value));
      return;
    }

    const parsed = CAREER_METRICS.map((item) => parseLeadingNumber(item.value));
    const rafIds: number[] = [];

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const idxAttr = (entry.target as HTMLElement).dataset.metricIdx;
          const idx = idxAttr ? Number(idxAttr) : -1;
          if (idx < 0 || idx >= CAREER_METRICS.length) continue;
          if (animatedFlagsRef.current[idx]) continue;
          animatedFlagsRef.current[idx] = true;
          observer.unobserve(entry.target);

          const spec = parsed[idx];
          if (!spec) continue;

          const durationMs = 780;
          const startTs = performance.now();
          const step = (now: number) => {
            const p = Math.max(0, Math.min(1, (now - startTs) / durationMs));
            const eased = 1 - Math.pow(1 - p, 3);
            setDisplayValues((prev) => {
              const next = prev.slice();
              next[idx] = p >= 1 ? CAREER_METRICS[idx].value : formatCount(spec.target * eased, spec);
              return next;
            });
            if (p < 1) {
              rafIds[idx] = window.requestAnimationFrame(step);
            }
          };
          rafIds[idx] = window.requestAnimationFrame(step);
        }
      },
      { threshold: 0.3 },
    );

    for (const el of sectionRefs.current) {
      if (el) observer.observe(el);
    }

    return () => {
      observer.disconnect();
      for (const id of rafIds) {
        if (id) window.cancelAnimationFrame(id);
      }
    };
  }, [paused, reducedMotion]);

  // Fallback scroll parallax only for browsers without CSS scroll-driven view() timelines.
  useEffect(() => {
    const supportsNative =
      typeof CSS !== "undefined" &&
      CSS.supports("(animation-timeline: view()) and (animation-range: entry)");
    if (supportsNative || paused || reducedMotion) {
      for (const el of sectionRefs.current) {
        if (!el) continue;
        el.querySelectorAll<HTMLElement>("[data-parallax-depth]").forEach((layer) => {
          layer.style.transform = "";
          layer.style.opacity = "";
        });
      }
      return;
    }

    const activeSet = new Set<HTMLElement>();
    const updateParallax = () => {
      const vh = Math.max(window.innerHeight, 1);
      for (const el of activeSet) {
        const rect = el.getBoundingClientRect();
        const total = vh + rect.height;
        const progress = Math.max(0, Math.min(1, (vh - rect.top) / Math.max(total, 1)));
        const centered = progress - 0.5;
        const visAlpha = Math.max(
          0.12,
          Math.min(1, 1 - Math.max(0, Math.abs(centered) - 0.24) * 3.1),
        );
        el.querySelectorAll<HTMLElement>("[data-parallax-depth]").forEach((layer) => {
          const depth = Number(layer.dataset.parallaxDepth || "0");
          const yShift = -centered * depth;
          layer.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0)`;
          if (layer.dataset.parallaxFade === "1") {
            layer.style.opacity = visAlpha.toFixed(3);
          }
        });
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const node = entry.target as HTMLElement;
          if (entry.isIntersecting) activeSet.add(node);
          else activeSet.delete(node);
        }
        updateParallax();
      },
      { threshold: 0 },
    );

    for (const el of sectionRefs.current) {
      if (el) observer.observe(el);
    }

    window.addEventListener("scroll", updateParallax, { passive: true });
    window.addEventListener("resize", updateParallax, { passive: true });
    updateParallax();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateParallax);
      window.removeEventListener("resize", updateParallax);
    };
  }, [paused, reducedMotion]);

  return (
    <>
      {CAREER_METRICS.map((item, idx) => {
        const ordinal = String(idx + 1).padStart(2, "0");
        const headingId = `metric-heading-${ordinal}`;
        return (
          <section
            key={item.label}
            id={`metric-${ordinal}`}
            ref={(node) => {
              sectionRefs.current[idx] = node;
            }}
            data-metric-idx={idx}
            className="dash-section dash-metric-stage"
            aria-labelledby={headingId}
          >
            <span
              className="metric-parallax-ghost"
              aria-hidden="true"
              data-parallax-depth="210"
            >
              {item.value}
            </span>

            <div className="metric-stage-inner">
              <p
                id={headingId}
                className="metric-stage-label metric-parallax-layer"
                data-parallax-depth="84"
                data-parallax-fade="1"
              >
                <span className="metric-stage-ordinal" aria-hidden="true">
                  {ordinal}
                </span>
                <span>{item.label}</span>
              </p>

              <p
                className="metric-stage-value metric-parallax-layer"
                aria-label={item.value}
                data-parallax-depth="118"
                data-parallax-fade="1"
              >
                {displayValues[idx] ?? item.value}
              </p>

              <p
                className="metric-stage-detail metric-parallax-layer"
                data-parallax-depth="156"
                data-parallax-fade="1"
              >
                {item.detail}
              </p>
            </div>
          </section>
        );
      })}
    </>
  );
}
