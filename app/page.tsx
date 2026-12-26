import Link from "next/link";
import { SloganShowcase } from "@/components/SloganShowcase";
import { SkyStatusStrip } from "@/components/SkyStatusStrip";
import {
  GALLERY_ITEMS,
  PROJECT_SLOTS,
  SITE_PROFILE,
} from "@/lib/portfolio-data";

export default function HomePage() {
  const realGalleryCount = GALLERY_ITEMS.filter((item) => !item.isPlaceholder).length;
  const slotGalleryCount = GALLERY_ITEMS.filter((item) => item.isPlaceholder).length;

  return (
    <div className="dashboard-flow">
      <section className="hero-stage" aria-labelledby="hero-title">
        <h1 id="hero-title" className="hero-display">
          The only limit to imagination
          <br />
          is <em>The Sky</em>
        </h1>
        <p className="hero-lead">
          Translating business complexity into buildable systems.
          <br />
          Mapping workflows, clarifying requirements, and guiding releases from
          discovery through UAT.
        </p>
        <div className="action-row hero-actions">
          <Link className="btn btn-pill-primary" href="/projects">
            <span>Browse project slots</span>
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              aria-hidden="true"
            >
              <path
                d="M2.5 7h9M8 3.5 11.5 7 8 10.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          <Link className="btn btn-pill-secondary" href="/contact">
            Let&apos;s work together
          </Link>
        </div>
        <div className="hero-footnote">
          <p className="hero-identity">
            {SITE_PROFILE.name} / {SITE_PROFILE.role} / {SITE_PROFILE.location}
          </p>
          <p className="scroll-cue" aria-hidden="true">
            Scroll to descend into the stratosphere
          </p>
        </div>
      </section>

      <SloganShowcase />

      <section className="flow-section flow-section-split" aria-labelledby="directory-heading">
        <div className="directory-col">
          <p className="eyebrow">02 / Directory</p>
          <h2 id="directory-heading">Explore the archive</h2>
          <ul className="dir-list">
            <li className="dir-item">
              <Link className="dir-link" href="/projects">
                <span className="dir-title">All Projects</span>
                <span className="dir-note">{PROJECT_SLOTS.length} draft slots</span>
              </Link>
            </li>
            <li className="dir-item">
              <Link className="dir-link" href="/gallery">
                <span className="dir-title">Photo Galleries</span>
                <span className="dir-note">
                  {realGalleryCount} live study + {slotGalleryCount} slots
                </span>
              </Link>
            </li>
            <li className="dir-item">
              <Link className="dir-link" href="/contact">
                <span className="dir-title">Let&apos;s Work Together</span>
                <span className="dir-note">Email &amp; brief form</span>
              </Link>
            </li>
          </ul>
        </div>

        <SkyStatusStrip />
      </section>
    </div>
  );
}
