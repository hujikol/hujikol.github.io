import Link from "next/link";
import { SkyStatusStrip } from "@/components/SkyStatusStrip";
import {
  GALLERY_ITEMS,
  PRACTICE_SCOPE,
  PROJECT_SLOTS,
  SITE_PROFILE,
} from "@/lib/portfolio-data";

export default function HomePage() {
  const realGalleryCount = GALLERY_ITEMS.filter((item) => !item.isPlaceholder).length;
  const slotGalleryCount = GALLERY_ITEMS.filter((item) => item.isPlaceholder).length;

  return (
    <div className="dashboard-flow">
      <section className="hero-stage" aria-labelledby="hero-title">
        <p className="eyebrow">
          {SITE_PROFILE.name} / {SITE_PROFILE.role} / {SITE_PROFILE.location}
        </p>
        <h1 id="hero-title" className="hero-display">
          The only limit to imagination is <em>The Sky</em>
        </h1>
        <p className="hero-subhead">
          Translating business complexity into buildable systems.
        </p>
        <p className="lead">
          I work between business stakeholders and engineering teams to map
          workflows, clarify system requirements, and guide releases through
          acceptance testing. Scroll down to descend from the stratosphere to
          the cumulus horizon.
        </p>
        <div className="action-row">
          <Link className="btn btn-primary" href="/projects">
            Browse project slots
          </Link>
          <Link className="btn btn-secondary" href="/contact">
            Let&apos;s work together
          </Link>
        </div>
        <p className="scroll-cue" aria-hidden="true">
          Scroll to descend through the atmosphere
        </p>
      </section>

      <section className="flow-section" aria-labelledby="practice-heading">
        <div className="section-meta-col">
          <p className="eyebrow">01 / Practice</p>
          <h2 id="practice-heading">What I clarify</h2>
          <p className="section-aside">
            Structured analysis that turns ambiguous requests into clear,
            testable delivery contracts.
          </p>
        </div>
        <ol className="practice-list">
          {PRACTICE_SCOPE.map((item) => (
            <li key={item.index} className="practice-item">
              <span className="practice-index" aria-hidden="true">
                {item.index}
              </span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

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
