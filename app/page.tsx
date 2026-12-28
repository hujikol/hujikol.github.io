import Link from "next/link";
import { SloganShowcase } from "@/components/SloganShowcase";
import { SkyStatusStrip } from "@/components/SkyStatusStrip";
import { HERO_TAGLINE } from "@/lib/hero-wordmark";
import { GALLERY_ALBUMS, GALLERY_ITEMS, PROJECT_SLOTS } from "@/lib/portfolio-data";

export default function HomePage() {
  const realGalleryCount = GALLERY_ITEMS.filter((item) => !item.isPlaceholder).length;
  const slotGalleryCount = GALLERY_ITEMS.filter((item) => item.isPlaceholder).length;

  return (
    <div className="dashboard-flow">
      <section className="hero-stage" aria-labelledby="hero-title">
        <h1 id="hero-title" className="hero-canvas-sr">
          {HERO_TAGLINE}
        </h1>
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
                <span className="dir-note">
                  {PROJECT_SLOTS.filter((p) => !p.status.toLowerCase().includes("template")).length} live case studies +{" "}
                  {PROJECT_SLOTS.filter((p) => p.status.toLowerCase().includes("template")).length} slots
                </span>
              </Link>
            </li>
            <li className="dir-item">
              <Link className="dir-link" href="/gallery">
                <span className="dir-title">Photo Galleries</span>
                <span className="dir-note">
                  {slotGalleryCount > 0
                    ? `${realGalleryCount} photographs + ${slotGalleryCount} slots`
                    : `${GALLERY_ALBUMS.length} albums / ${realGalleryCount} photographs`}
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
