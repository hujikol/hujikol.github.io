"use client";

import { HERO_TAGLINE } from "@/lib/hero-wordmark";
import { useSky } from "./SkyContext";

export function DashboardHero() {
  const { reducedMotion } = useSky();

  const scrollToPerspective = () => {
    const target = document.getElementById("perspective-section");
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
        {HERO_TAGLINE}
      </h1>

      <button
        type="button"
        className="hero-mouse-scroll"
        aria-label="Scroll down"
        onClick={scrollToPerspective}
      >
        <span className="hero-mouse-shell" aria-hidden="true">
          <span className="hero-mouse-wheel" />
        </span>
      </button>
    </section>
  );
}
