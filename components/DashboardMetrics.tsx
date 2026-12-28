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
  // Skip multi-number ranges like "1 week to 1-2 days" so they stay literal.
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
  const listRef = useRef<HTMLDListElement>(null);
  const animatedRef = useRef(false);
  const [displayValues, setDisplayValues] = useState<string[]>(() =>
    CAREER_METRICS.map((item) => item.value),
  );

  useEffect(() => {
    const el = listRef.current;
    if (!el || animatedRef.current) return;
    if (paused || reducedMotion) {
      setDisplayValues(CAREER_METRICS.map((item) => item.value));
      return;
    }

    const parsed = CAREER_METRICS.map((item) => parseLeadingNumber(item.value));
    if (parsed.every((p) => p === null)) return;

    let raf = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        if (animatedRef.current) return;
        animatedRef.current = true;
        observer.disconnect();

        const durationMs = 760;
        const startTs = performance.now();
        const step = (now: number) => {
          const p = Math.max(0, Math.min(1, (now - startTs) / durationMs));
          const eased = 1 - Math.pow(1 - p, 3);
          setDisplayValues(
            CAREER_METRICS.map((item, idx) => {
              const spec = parsed[idx];
              if (!spec) return item.value;
              if (p >= 1) return item.value;
              return formatCount(spec.target * eased, spec);
            }),
          );
          if (p < 1) {
            raf = requestAnimationFrame(step);
          }
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.25 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [paused, reducedMotion]);

  return (
    <dl ref={listRef} className="metrics-ribbon">
      {CAREER_METRICS.map((item, idx) => (
        <div key={item.label} className="metric-cell">
          <dt className="metric-label">{item.label}</dt>
          <dd className="metric-value" aria-label={item.value}>
            {displayValues[idx] ?? item.value}
          </dd>
          <dd className="metric-detail">{item.detail}</dd>
        </div>
      ))}
    </dl>
  );
}
