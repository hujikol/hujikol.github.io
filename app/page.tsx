import Link from "next/link";
import { DashboardHero } from "@/components/DashboardHero";
import { DashboardMetrics } from "@/components/DashboardMetrics";
import { SloganShowcase } from "@/components/SloganShowcase";
import {
  CAREER_EDUCATION,
  CAREER_EXPERIENCE,
  CORE_COMPETENCIES,
  GALLERY_ALBUMS,
  GALLERY_ITEMS,
  PROJECT_SLOTS,
} from "@/lib/portfolio-data";

export default function HomePage() {
  const realGalleryCount = GALLERY_ITEMS.filter((item) => !item.isPlaceholder).length;

  return (
    <div className="dashboard-flow">
      <DashboardHero />

      <SloganShowcase />

      <section
        className="dash-section dash-reveal"
        aria-labelledby="metrics-heading"
      >
        <div className="dash-section-head">
          <p className="eyebrow">02 / Verified Scale and Impact</p>
          <h2 id="metrics-heading">Enterprise delivery by the numbers</h2>
          <p className="dash-lead">
            Information Technology Business Analyst and Systems Analyst bridging
            business stakeholders and engineering teams across human resources
            systems, attendance, integration gateways, and security governance.
          </p>
        </div>

        <DashboardMetrics />
      </section>

      <section
        className="dash-section dash-reveal"
        aria-labelledby="competencies-heading"
      >
        <div className="dash-section-head">
          <p className="eyebrow">03 / Six Core Competencies</p>
          <h2 id="competencies-heading">How I align business and engineering</h2>
          <p className="dash-lead">
            Industry-standard business analysis deliverables from executive
            policy translation through integration contract verification, schema
            parity audits, and release sign-off.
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

      <section
        className="dash-section dash-reveal"
        aria-labelledby="experience-heading"
      >
        <div className="dash-section-head">
          <p className="eyebrow">04 / Experience and Education</p>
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
            <p className="eyebrow">Education and Credentials</p>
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

      <section
        className="dash-section dash-directory-section dash-reveal"
        aria-labelledby="directory-heading"
      >
        <div className="dash-section-head">
          <p className="eyebrow">05 / Directory</p>
          <h2 id="directory-heading">Explore the archive</h2>
        </div>

        <ul className="dir-list">
          <li className="dir-item">
            <Link className="dir-link" href="/projects">
              <span className="dir-title">All Projects</span>
              <span className="dir-right">
                <span className="dir-note">
                  {PROJECT_SLOTS.length} verified case studies
                </span>
                <span className="dir-arrow" aria-hidden="true">
                  &#8599;
                </span>
              </span>
            </Link>
          </li>
          <li className="dir-item">
            <Link className="dir-link" href="/gallery">
              <span className="dir-title">Photo Galleries</span>
              <span className="dir-right">
                <span className="dir-note">
                  {GALLERY_ALBUMS.length} albums · {realGalleryCount} photographs
                </span>
                <span className="dir-arrow" aria-hidden="true">
                  &#8599;
                </span>
              </span>
            </Link>
          </li>
          <li className="dir-item">
            <Link className="dir-link" href="/contact">
              <span className="dir-title">Let&apos;s Work Together</span>
              <span className="dir-right">
                <span className="dir-note">Direct links and inquiry composer</span>
                <span className="dir-arrow" aria-hidden="true">
                  &#8599;
                </span>
              </span>
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
