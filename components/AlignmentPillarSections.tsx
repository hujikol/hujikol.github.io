"use client";

import { useEffect, useRef } from "react";
import { ALIGNMENT_PILLARS } from "@/lib/portfolio-data";
import { useSky } from "./SkyContext";

export function AlignmentPillarSections() {
  const { paused, reducedMotion } = useSky();
  const sectionRefs = useRef<Array<HTMLElement | null>>([]);

  // Fallback scroll parallax only for browsers without CSS scroll-driven view() timelines.
  useEffect(() => {
    const supportsNative =
      typeof CSS !== "undefined" &&
      CSS.supports("(animation-timeline: view()) and (animation-range: entry)");
    if (supportsNative || paused || reducedMotion) {
      for (const el of sectionRefs.current) {
        if (!el) continue;
        el.querySelectorAll<HTMLElement>("[data-pillar-depth]").forEach((layer) => {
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
          0.14,
          Math.min(1, 1 - Math.max(0, Math.abs(centered) - 0.25) * 3.0),
        );
        el.querySelectorAll<HTMLElement>("[data-pillar-depth]").forEach((layer) => {
          const depth = Number(layer.dataset.pillarDepth || "0");
          const yShift = -centered * depth;
          layer.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0)`;
          if (layer.dataset.pillarFade === "1") {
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
      {ALIGNMENT_PILLARS.map((pillar, idx) => {
        const isReversed = idx % 2 === 1;
        const headingId = idx === 0 ? "focus-heading" : `${pillar.id}-heading`;
        return (
          <section
            key={pillar.id}
            id={pillar.id}
            ref={(node) => {
              sectionRefs.current[idx] = node;
            }}
            className={
              isReversed
                ? "dash-section dash-pillar-stage is-reversed"
                : "dash-section dash-pillar-stage"
            }
            aria-labelledby={headingId}
          >
            <div className="pillar-split-grid">
              <div
                className="pillar-rail-col pillar-parallax-rail"
                data-pillar-depth="-96"
                data-pillar-fade="1"
              >
                <span className="pillar-index-numeral" aria-hidden="true">
                  {pillar.index}
                </span>
                <span className="pillar-rail-stem" aria-hidden="true" />
                <span className="pillar-domain-tag">{pillar.domain}</span>
              </div>

              <div
                className="pillar-story-col pillar-parallax-story"
                data-pillar-depth="116"
                data-pillar-fade="1"
              >
                <p className="pillar-eyebrow">
                  How I align business and engineering
                </p>
                <h2 id={headingId} className="pillar-title">
                  {pillar.title}
                </h2>
                <p className="pillar-summary">{pillar.summary}</p>
                <ul className="pillar-highlights" aria-label={`${pillar.title} focus areas`}>
                  {pillar.highlights.map((highlight) => (
                    <li key={highlight} className="pillar-highlight-item">
                      {highlight}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}
