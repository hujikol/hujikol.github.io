import Link from "next/link";
import { DashboardHero } from "@/components/DashboardHero";
import { DashboardMetrics } from "@/components/DashboardMetrics";
import { SloganShowcase } from "@/components/SloganShowcase";
import { SITE_PROFILE } from "@/lib/portfolio-data";

const QUICK_FOCUS_PILLARS = [
  {
    title: "Requirements and Systems",
    summary:
      "Clear specifications, integration contracts, and PostgreSQL data mapping across enterprise retail operations.",
  },
  {
    title: "Process and Product Design",
    summary:
      "Workflow discovery, approval state modeling, and accessible Figma prototypes aligned with business goals.",
  },
  {
    title: "Quality and Security Governance",
    summary:
      "Multi-role staging verification, security remediation requirements, and confident release sign-off.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="dashboard-flow">
      <DashboardHero />

      <SloganShowcase />

      {/* 10-second scan: identity, resume download, primary exploration paths, and verified proof */}
      <section className="dash-section dash-reveal" aria-labelledby="intro-heading">
        <div className="dash-intro-head">
          <h2 id="intro-heading" className="dash-intro-title">
            {SITE_PROFILE.fullName}
          </h2>
          <p className="dash-lead">
            Information Technology Business Analyst and Systems Analyst in Jakarta,
            turning complex enterprise operations into clear specifications,
            verified interfaces, and shipped software.
          </p>
          <div className="dash-quick-actions">
            <Link href="/projects" className="btn btn-primary dash-action-pill">
              Explore Projects <span aria-hidden="true">&#8599;</span>
            </Link>
            <Link href="/gallery" className="btn btn-secondary dash-action-pill">
              Photo Galleries <span aria-hidden="true">&#8599;</span>
            </Link>
            <a
              href={SITE_PROFILE.resumeHref}
              download={SITE_PROFILE.resumeFileName}
              className="btn btn-secondary dash-action-pill"
            >
              Download Resume <span aria-hidden="true">&#8595;</span>
            </a>
          </div>
        </div>

        <DashboardMetrics />
      </section>

      {/* 30-second scan: core strengths */}
      <section className="dash-section dash-reveal" aria-labelledby="focus-heading">
        <div className="dash-section-head">
          <h2 id="focus-heading">How I align business and engineering</h2>
        </div>

        <ul className="competency-grid">
          {QUICK_FOCUS_PILLARS.map((pillar) => (
            <li key={pillar.title} className="competency-item">
              <h3>{pillar.title}</h3>
              <p className="competency-detail">{pillar.summary}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
