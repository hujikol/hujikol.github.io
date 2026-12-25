"use client";

import { useSky } from "./SkyContext";

export function SkyStatusStrip() {
  const { paused, reducedMotion, webglFailed, cue, togglePaused } = useSky();
  const isPaused = paused || reducedMotion;

  const statusText = webglFailed
    ? "Static fallback"
    : reducedMotion
      ? "Paused (reduced motion)"
      : paused
        ? "Paused"
        : "Running";

  return (
    <section className="sky-strip" aria-labelledby="sky-strip-heading">
      <div className="sky-strip-head">
        <h2 id="sky-strip-heading" className="rail-heading">
          Sky Feed
        </h2>
        <span className="sky-status-tag">
          <span
            className={isPaused || webglFailed ? "status-dot status-dot-idle" : "status-dot"}
            aria-hidden="true"
          />
          {statusText}
        </span>
      </div>
      <p className="sky-cue-line">
        Current layer: <strong>{webglFailed ? "Bayer 4x4 static sky" : cue}</strong>
      </p>
      <p className="sky-strip-note">
        Clouds, birds, a distant contrail plane, and a shooting meteor pass through
        the same 4x4 Bayer dither shader.
      </p>
      <button
        type="button"
        className="btn-inline"
        aria-pressed={isPaused}
        disabled={reducedMotion || webglFailed}
        onClick={togglePaused}
      >
        {reducedMotion
          ? "Respecting OS reduced motion"
          : webglFailed
            ? "WebGL unavailable"
            : paused
              ? "Resume sky motion"
              : "Pause sky motion"}
      </button>
    </section>
  );
}
