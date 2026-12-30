"use client";

import { SITE_PROFILE } from "@/lib/portfolio-data";
import { ResumeGateButton } from "./ResumeGateButton";
import { useSky } from "./SkyContext";

interface MeadowContactCalloutProps {
  asPage?: boolean;
  hideFooterBar?: boolean;
}

export function MeadowContactCallout({
  asPage = false,
  hideFooterBar = false,
}: MeadowContactCalloutProps) {
  const { setMeadowSunBloom, pulseMeadowSeeds } = useSky();

  const handleMeadowEnter = () => {
    setMeadowSunBloom(true);
    pulseMeadowSeeds();
  };

  const handleMeadowLeave = () => {
    setMeadowSunBloom(false);
  };

  return (
    <div className={asPage ? "meadow-callout meadow-callout-page" : "meadow-callout"}>
      <div className="land-footer-main">
        {asPage ? (
          <h1 className="land-footer-heading">Let&apos;s work together</h1>
        ) : (
          <h2 className="land-footer-heading">Let&apos;s work together</h2>
        )}

        <p className="land-footer-lead">
          Available for Information Technology Business Analyst and Systems Analyst
          roles in Jakarta or remote.
        </p>

        <nav className="land-footer-channels" aria-label="Direct contact links">
          <a
            href={`mailto:${SITE_PROFILE.email}`}
            title={SITE_PROFILE.email}
            aria-label={`Email ${SITE_PROFILE.email}`}
            className="breeze-link land-breeze-link"
            onPointerEnter={handleMeadowEnter}
            onPointerLeave={handleMeadowLeave}
            onFocus={handleMeadowEnter}
            onBlur={handleMeadowLeave}
          >
            <span className="breeze-link-text">Email</span>
            <span className="breeze-link-arrow" aria-hidden="true">
              &#8599;
            </span>
            <span className="breeze-sun-filament" aria-hidden="true" />
          </a>

          <a
            href={SITE_PROFILE.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="breeze-link land-breeze-link"
            onPointerEnter={handleMeadowEnter}
            onPointerLeave={handleMeadowLeave}
            onFocus={handleMeadowEnter}
            onBlur={handleMeadowLeave}
          >
            <span className="breeze-link-text">LinkedIn</span>
            <span className="breeze-link-arrow" aria-hidden="true">
              &#8599;
            </span>
            <span className="breeze-sun-filament" aria-hidden="true" />
          </a>

          <a
            href={SITE_PROFILE.github}
            target="_blank"
            rel="noopener noreferrer"
            className="breeze-link land-breeze-link"
            onPointerEnter={handleMeadowEnter}
            onPointerLeave={handleMeadowLeave}
            onFocus={handleMeadowEnter}
            onBlur={handleMeadowLeave}
          >
            <span className="breeze-link-text">GitHub</span>
            <span className="breeze-link-arrow" aria-hidden="true">
              &#8599;
            </span>
            <span className="breeze-sun-filament" aria-hidden="true" />
          </a>

          <a
            href={SITE_PROFILE.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="breeze-link land-breeze-link"
            onPointerEnter={handleMeadowEnter}
            onPointerLeave={handleMeadowLeave}
            onFocus={handleMeadowEnter}
            onBlur={handleMeadowLeave}
          >
            <span className="breeze-link-text">Instagram</span>
            <span className="breeze-link-arrow" aria-hidden="true">
              &#8599;
            </span>
            <span className="breeze-sun-filament" aria-hidden="true" />
          </a>

          <ResumeGateButton
            className="breeze-link land-breeze-link resume-gate-trigger"
            onPointerEnter={handleMeadowEnter}
            onPointerLeave={handleMeadowLeave}
            onFocus={handleMeadowEnter}
            onBlur={handleMeadowLeave}
          >
            <span className="breeze-link-text">Resume</span>
            <span className="breeze-link-arrow" aria-hidden="true">
              &#8595;
            </span>
            <span className="breeze-sun-filament" aria-hidden="true" />
          </ResumeGateButton>
        </nav>
      </div>

      {!hideFooterBar ? (
        <div className="land-footer-bar">
          <div className="footer-inner footer-minimal">
            <div className="footer-minimal-left">
              <span className="footer-meta footer-signature">
                <span>Made with</span>
                <svg
                  className="footer-heart"
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  role="img"
                  aria-label="love"
                >
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
                <span>by</span>
                <span className="footer-name">{SITE_PROFILE.fullName}</span>
                <span>&copy; 2026</span>
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
