import { DashboardHero } from "@/components/DashboardHero";
import { DashboardMetrics } from "@/components/DashboardMetrics";
import { SmoothNavLink } from "@/components/SmoothNavLink";
import { TechStackMarquee } from "@/components/TechStackMarquee";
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

      {/* 10-second scan: identity, resume download, primary exploration paths, and verified proof */}
      <section
        id="dashboard-intro"
        className="dash-section dash-reveal"
        aria-labelledby="intro-heading"
      >
        <div className="dash-intro-head">
          <h2 id="intro-heading" className="dash-intro-title">
            Hi, I&apos;m {SITE_PROFILE.fullName}.
          </h2>
          <p className="dash-lead">
            I&apos;m an Information Technology Business Analyst and Systems Analyst
            based in Jakarta. I enjoy turning complex enterprise operations into
            clear specifications, verified interfaces, and software teams can ship
            with confidence.
          </p>
          <div className="dash-quick-actions">
            <SmoothNavLink href="/projects" className="breeze-link dash-breeze-link">
              <span className="breeze-link-text">Explore Projects</span>
              <span className="breeze-link-arrow" aria-hidden="true">
                &#8599;
              </span>
              <span className="breeze-sun-filament" aria-hidden="true" />
            </SmoothNavLink>
            <SmoothNavLink href="/gallery" className="breeze-link dash-breeze-link">
              <span className="breeze-link-text">Photo Galleries</span>
              <span className="breeze-link-arrow" aria-hidden="true">
                &#8599;
              </span>
              <span className="breeze-sun-filament" aria-hidden="true" />
            </SmoothNavLink>
            <a
              href={SITE_PROFILE.resumeHref}
              download={SITE_PROFILE.resumeFileName}
              className="breeze-link dash-breeze-link"
            >
              <span className="breeze-link-text">Download Resume</span>
              <span
                className="breeze-link-arrow breeze-link-arrow-down"
                aria-hidden="true"
              >
                &#8595;
              </span>
              <span className="breeze-sun-filament" aria-hidden="true" />
            </a>
          </div>
        </div>

        <DashboardMetrics />
      </section>

      <TechStackMarquee />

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
