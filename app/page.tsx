import { AlignmentPillarSections } from "@/components/AlignmentPillarSections";
import { DashboardHero } from "@/components/DashboardHero";
import { DashboardMetrics } from "@/components/DashboardMetrics";
import { SmoothNavLink } from "@/components/SmoothNavLink";
import { TechStackMarquee } from "@/components/TechStackMarquee";
import { SITE_PROFILE } from "@/lib/portfolio-data";

export default function HomePage() {
  return (
    <div className="dashboard-flow">
      <DashboardHero />

      {/* Identity, resume download, and primary exploration paths */}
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
      </section>

      {/* Four separate full-viewport scroll-parallax proof metrics */}
      <DashboardMetrics />

      {/* Centered Technology Used (L->R) and Skills & Competencies (R->L) marquees */}
      <TechStackMarquee />

      {/* Three separate full-viewport split-layout alignment sections */}
      <AlignmentPillarSections />
    </div>
  );
}
