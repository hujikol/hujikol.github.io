"use client";

import Link from "next/link";
import { useState } from "react";
import { HERO_TAGLINE } from "@/lib/hero-wordmark";
import { SITE_PROFILE } from "@/lib/portfolio-data";
import { useSky } from "./SkyContext";

const FOCUS_LENSES = [
  {
    id: "requirements",
    label: "Requirements and Systems",
    summary:
      "Clear specifications, integration contracts, and relational data mapping across more than 23,000 retail stores.",
  },
  {
    id: "discovery",
    label: "Process and Discovery",
    summary:
      "Turning operational policy memos and user interviews into clean workflows, state models, and rapid interface prototypes.",
  },
  {
    id: "quality",
    label: "Quality and Delivery",
    summary:
      "Automated multi-role acceptance checks, security remediation requirements, and confident release sign-off.",
  },
] as const;

export function DashboardHero() {
  const { auroraActive, toggleAurora, reducedMotion } = useSky();
  const [selectedLensId, setSelectedLensId] = useState<string>(FOCUS_LENSES[0].id);

  const selectedLens =
    FOCUS_LENSES.find((lens) => lens.id === selectedLensId) ?? FOCUS_LENSES[0];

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

      <div className="hero-dock">
        <div className="hero-identity-row">
          <p className="hero-identity-line">
            <span>{SITE_PROFILE.fullName}</span>
            <span className="hero-identity-sep" aria-hidden="true">
              ·
            </span>
            <span>{SITE_PROFILE.role}</span>
            <span className="hero-identity-sep" aria-hidden="true">
              ·
            </span>
            <span>{SITE_PROFILE.location}</span>
          </p>
          <span className="hero-availability">
            <span className="hero-availability-dot" aria-hidden="true" />
            Available for new projects
          </span>
        </div>

        <div className="hero-lens-block">
          <div
            className="hero-lens-row"
            role="group"
            aria-label="Practice focus areas"
          >
            {FOCUS_LENSES.map((lens) => {
              const active = lens.id === selectedLensId;
              return (
                <button
                  key={lens.id}
                  type="button"
                  className={
                    active
                      ? "hero-focus-pill is-active"
                      : "hero-focus-pill"
                  }
                  aria-pressed={active}
                  onClick={() => setSelectedLensId(lens.id)}
                >
                  {lens.label}
                </button>
              );
            })}
          </div>
          <p className="hero-lens-readout" aria-live="polite">
            {selectedLens.summary}
          </p>
        </div>

        <div className="hero-actions-row">
          <Link href="/projects" className="btn btn-primary hero-action-btn">
            Explore projects
          </Link>
          <Link href="/contact" className="btn btn-secondary hero-action-btn">
            Let&apos;s work together
          </Link>
          <button
            type="button"
            className={auroraActive ? "hero-aurora-btn is-on" : "hero-aurora-btn"}
            aria-pressed={auroraActive}
            onClick={toggleAurora}
          >
            <span className="hero-aurora-dot" aria-hidden="true" />
            <span>Aurora</span>
          </button>
          <button
            type="button"
            className="hero-descend-btn"
            onClick={scrollToPerspective}
          >
            <span>Scroll to descend</span>
            <svg
              className="hero-descend-icon"
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M8 3v10" />
              <path d="M3.5 8.5L8 13l4.5-4.5" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
