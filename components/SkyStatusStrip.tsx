"use client";

import { useSky } from "./SkyContext";

export function SkyStatusStrip() {
  const {
    paused,
    reducedMotion,
    webglFailed,
    cue,
    altitudeKm,
    layerName,
    auroraActive,
    togglePaused,
  } = useSky();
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
          Sky Telemetry
        </h2>
        <span className="sky-status-tag">
          <span
            className={
              isPaused || webglFailed ? "status-dot status-dot-idle" : "status-dot"
            }
            aria-hidden="true"
          />
          {statusText}
        </span>
      </div>

      <dl className="telemetry-grid">
        <div>
          <dt>Altitude</dt>
          <dd>{altitudeKm.toFixed(1)} km</dd>
        </div>
        <div>
          <dt>Zone</dt>
          <dd>{webglFailed ? "Static sky" : layerName}</dd>
        </div>
        <div>
          <dt>Current layer</dt>
          <dd>{webglFailed ? "Bayer 4x4 static" : cue}</dd>
        </div>
      </dl>

      <p className="sky-strip-note">
        {auroraActive
          ? "Stratospheric aurora active along the horizon on this visit. Scroll from outer space down into sculpted cumulus clouds rising behind the footer."
          : "Scroll from dark outer space through the dithered stratosphere rim down into sculpted cumulus clouds rising behind the footer."}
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
