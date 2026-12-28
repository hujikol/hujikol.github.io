import Link from "next/link";
import { SloganShowcase } from "@/components/SloganShowcase";
import { SkyStatusStrip } from "@/components/SkyStatusStrip";
import { HERO_TAGLINE } from "@/lib/hero-wordmark";
import {
  CAREER_EDUCATION,
  CAREER_EXPERIENCE,
  CAREER_METRICS,
  CORE_COMPETENCIES,
  GALLERY_ALBUMS,
  GALLERY_ITEMS,
  PROJECT_SLOTS,
} from "@/lib/portfolio-data";

export default function HomePage() {
  const realGalleryCount = GALLERY_ITEMS.filter((item) => !item.isPlaceholder).length;

  return (
    <div className="dashboard-flow">
      <section className="hero-stage" aria-labelledby="hero-title">
        <h1 id="hero-title" className="hero-canvas-sr">
          {HERO_TAGLINE}
        </h1>
      </section>

      <SloganShowcase />

      <section className="dash-section" aria-labelledby="metrics-heading">
        <div className="dash-section-head">
          <p className="eyebrow">02 / Verified Scale &amp; Impact</p>
          <h2 id="metrics-heading">Enterprise delivery by the numbers</h2>
          <p className="dash-lead">
            IT Business Analyst and Systems Analyst bridging business stakeholders and
            engineering teams across HRMS, attendance, API gateways, and security governance.
          </p>
        </div>

        <dl className="metrics-ribbon">
          {CAREER_METRICS.map((item) => (
            <div key={item.label} className="metric-cell">
              <dt className="metric-label">{item.label}</dt>
              <dd className="metric-value">{item.value}</dd>
              <dd className="metric-detail">{item.detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="dash-section" aria-labelledby="competencies-heading">
        <div className="dash-section-head">
          <p className="eyebrow">03 / Six Core Competencies</p>
          <h2 id="competencies-heading">How I align business and engineering</h2>
          <p className="dash-lead">
            BABOK-grounded deliverables from executive policy translation through API
            contract verification, schema parity audits, and release sign-off.
          </p>
        </div>

        <ol className="competency-grid">
          {CORE_COMPETENCIES.map((comp) => (
            <li key={comp.index} className="competency-item">
              <span className="competency-index">{comp.index}</span>
              <h3>{comp.title}</h3>
              <p className="competency-detail">{comp.detail}</p>
              <p className="competency-evidence">{comp.evidence}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="dash-section" aria-labelledby="experience-heading">
        <div className="dash-section-head">
          <p className="eyebrow">04 / Experience &amp; Education</p>
          <h2 id="experience-heading">Career trajectory</h2>
        </div>

        <div className="career-split">
          <ol className="timeline-list">
            {CAREER_EXPERIENCE.map((job) => (
              <li key={`${job.organization}-${job.period}`} className="timeline-item">
                <p className="timeline-period">{job.period}</p>
                <h3 className="timeline-role">{job.role}</h3>
                <p className="timeline-org">
                  {job.organization} · {job.location}
                </p>
                <p className="timeline-summary">{job.summary}</p>
              </li>
            ))}
          </ol>

          <div className="credentials-col">
            <p className="eyebrow">Education &amp; Credentials</p>
            <ul className="credentials-list">
              {CAREER_EDUCATION.map((edu) => (
                <li key={edu.credential} className="credential-item">
                  <h3>{edu.credential}</h3>
                  <p className="credential-org">{edu.institution}</p>
                  <p className="credential-detail">{edu.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="flow-section flow-section-split" aria-labelledby="directory-heading">
        <div className="directory-col">
          <p className="eyebrow">05 / Directory</p>
          <h2 id="directory-heading">Explore the archive</h2>
          <ul className="dir-list">
            <li className="dir-item">
              <Link className="dir-link" href="/projects">
                <span className="dir-title">All Projects</span>
                <span className="dir-note">
                  {PROJECT_SLOTS.length} verified case studies
                </span>
              </Link>
            </li>
            <li className="dir-item">
              <Link className="dir-link" href="/gallery">
                <span className="dir-title">Photo Galleries</span>
                <span className="dir-note">
                  {GALLERY_ALBUMS.length} albums / {realGalleryCount} photographs
                </span>
              </Link>
            </li>
            <li className="dir-item">
              <Link className="dir-link" href="/contact">
                <span className="dir-title">Let&apos;s Work Together</span>
                <span className="dir-note">Direct links &amp; brief composer</span>
              </Link>
            </li>
          </ul>
        </div>

        <SkyStatusStrip />
      </section>
    </div>
  );
}
