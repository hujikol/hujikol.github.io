"use client";

import { useState } from "react";
import { SITE_PROFILE } from "@/lib/portfolio-data";
import { useSky } from "./SkyContext";

interface MeadowContactCalloutProps {
  asPage?: boolean;
}

export function MeadowContactCallout({ asPage = false }: MeadowContactCalloutProps) {
  const { setMeadowSunBloom, pulseMeadowSeeds } = useSky();
  const [copied, setCopied] = useState(false);

  const handleMeadowEnter = () => {
    setMeadowSunBloom(true);
    pulseMeadowSeeds();
  };

  const handleMeadowLeave = () => {
    setMeadowSunBloom(false);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SITE_PROFILE.email);
      setCopied(true);
      pulseMeadowSeeds();
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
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
          <div className="land-email-group">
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
            <button
              type="button"
              className="breeze-chip"
              title={`Copy ${SITE_PROFILE.email}`}
              aria-label={`Copy ${SITE_PROFILE.email}`}
              onClick={handleCopyEmail}
              onPointerEnter={handleMeadowEnter}
              onPointerLeave={handleMeadowLeave}
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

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

          <a
            href={SITE_PROFILE.resumeHref}
            download={SITE_PROFILE.resumeFileName}
            className="breeze-link land-breeze-link"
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
          </a>
        </nav>
      </div>

      <div className="land-footer-bar">
        <div className="footer-inner footer-minimal">
          <div className="footer-minimal-left">
            <span className="footer-name">{SITE_PROFILE.fullName}</span>
            <span className="footer-meta">&copy; 2026</span>
          </div>
        </div>
      </div>
    </div>
  );
}
