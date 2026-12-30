"use client";

import { useEffect, useRef } from "react";
import { WORK_METHODOLOGY } from "@/lib/portfolio-data";
import { useSky } from "./SkyContext";

export function MethodologySections() {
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
        el.querySelectorAll<HTMLElement>("[data-method-depth]").forEach((layer) => {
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
        el.querySelectorAll<HTMLElement>("[data-method-depth]").forEach((layer) => {
          const depth = Number(layer.dataset.methodDepth || "0");
          const yShift = -centered * depth;
          layer.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0)`;
          if (layer.dataset.methodFade === "1") {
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
      {WORK_METHODOLOGY.map((step, idx) => {
        const headingId = idx === 0 ? "focus-heading" : `${step.id}-heading`;
        return (
          <section
            key={step.id}
            id={step.id}
            ref={(node) => {
              sectionRefs.current[idx] = node;
            }}
            className="dash-section dash-method-stage"
            aria-labelledby={headingId}
          >
            <div className="method-simple-inner">
              <p
                className="method-simple-phase method-parallax-layer"
                data-method-depth="44"
                data-method-fade="1"
              >
                How I work · {step.phase}
              </p>
              <h2
                id={headingId}
                className="method-simple-title method-parallax-layer"
                data-method-depth="74"
                data-method-fade="1"
              >
                {step.title}
              </h2>
              <p
                className="method-simple-detail method-parallax-layer"
                data-method-depth="98"
                data-method-fade="1"
              >
                {step.detail}
              </p>
              <ul
                className="pillar-highlights method-parallax-layer"
                aria-label={`${step.phase} deliverables`}
                data-method-depth="114"
                data-method-fade="1"
              >
                {step.artifacts.map((artifact) => (
                  <li key={artifact} className="pillar-highlight-item">
                    {artifact}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        );
      })}
    </>
  );
}
