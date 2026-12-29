"use client";

import { useSky } from "./SkyContext";

export function DashboardHero() {
  const { reducedMotion } = useSky();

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
        The <em className="hero-serif-word">sky</em> isn&apos;t the limit, your{" "}
        <em className="hero-serif-word">imagination</em> is.
      </h1>

      <button
        type="button"
        className="hero-mouse-scroll"
        aria-label="Scroll down"
        onClick={scrollToIntro}
      >
        <span className="hero-mouse-shell" aria-hidden="true">
          <span className="hero-mouse-wheel" />
        </span>
      </button>
    </section>
  );
}
