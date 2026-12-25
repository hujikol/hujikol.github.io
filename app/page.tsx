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
    <div className="dashboard-grid">
      <article className="paper-sheet hero-sheet">
        <p className="eyebrow">
          {SITE_PROFILE.role} / {SITE_PROFILE.location}
        </p>
        <h1>Translating business complexity into buildable systems.</h1>
        <p className="lead">
          I work between business stakeholders and engineering teams to map
          workflows, clarify system requirements, and guide releases through
          acceptance testing. This site is being built out section by section
          over a live 4x4 Bayer dithered sky.
        </p>
        <div className="action-row">
          <Link className="btn btn-primary" href="/projects">
            Browse project slots
          </Link>
          <Link className="btn btn-secondary" href="/contact">
            Let&apos;s work together
          </Link>
        </div>

        <section className="practice-section" aria-labelledby="practice-heading">
          <h2 id="practice-heading">Practice scope</h2>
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
      </article>

      <aside className="dashboard-rail" aria-label="Portfolio directory and sky feed">
        <section className="paper-sheet" aria-labelledby="directory-heading">
          <h2 id="directory-heading" className="rail-heading">
            Portfolio directory
          </h2>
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
        </section>

        <SkyStatusStrip />
      </aside>
    </div>
  );
}
