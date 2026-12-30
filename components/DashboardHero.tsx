"use client";

import { useEffect, useRef, useState } from "react";
import {
  IMAGINATION_CYCLE_DURATION_SEC,
  IMAGINATION_WORD,
} from "@/lib/hero-wordmark";
import { useSky } from "./SkyContext";

const IMAGINATION_CHARS = Array.from(IMAGINATION_WORD);

export function DashboardHero() {
  const { paused, reducedMotion } = useSky();
  const [auroring, setAuroring] = useState<boolean[]>(() =>
    IMAGINATION_CHARS.map(() => false),
  );
  const timersRef = useRef<Array<number | null>>(
    IMAGINATION_CHARS.map(() => null),
  );

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        if (id !== null) window.clearTimeout(id);
      }
    };
  }, []);

  const triggerLetterAurora = (idx: number) => {
    if (paused || reducedMotion) return;
    if (timersRef.current[idx] !== null) return;
    setAuroring((prev) => {
      if (prev[idx]) return prev;
      const next = prev.slice();
      next[idx] = true;
      return next;
    });
    timersRef.current[idx] = window.setTimeout(() => {
      timersRef.current[idx] = null;
      setAuroring((prev) => {
        if (!prev[idx]) return prev;
        const next = prev.slice();
        next[idx] = false;
        return next;
      });
    }, Math.round(IMAGINATION_CYCLE_DURATION_SEC * 1000));
  };

  const scrollToIntro = () => {
    const target = document.getElementById("dashboard-intro");
    if (target) {
      target.scrollIntoView({
        behavior: reducedMotion ? "instant" : "smooth",
        block: "start",
      });
    }
  };

  return (
    <section className="hero-stage" aria-labelledby="hero-title">
      <h1 id="hero-title" className="hero-canvas-sr">
        The <em className="hero-serif-word hero-serif-word-sky">sky</em>{" "}
        isn&apos;t the limit, your{" "}
        <em
          className="hero-serif-word hero-serif-word-imagination"
          aria-label="imagination"
        >
          {IMAGINATION_CHARS.map((ch, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className={
                auroring[idx]
                  ? "hero-imag-letter is-auroring"
                  : "hero-imag-letter"
              }
              onPointerEnter={() => triggerLetterAurora(idx)}
            >
              {ch}
            </span>
          ))}
        </em>{" "}
        is.
      </h1>

      <button
        type="button"
        className="hero-descent-cue"
        aria-label="Scroll down to explore"
        onClick={scrollToIntro}
      >
        <span className="hero-descent-label">Scroll to descend</span>
        <span className="hero-descent-stream" aria-hidden="true">
          <span className="hero-descent-spark" />
        </span>
      </button>
    </section>
  );
}
