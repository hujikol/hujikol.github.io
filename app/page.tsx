import type { Metadata } from "next";
import { DashboardHero } from "@/components/DashboardHero";
import { JsonLd } from "@/components/JsonLd";
import { MethodologySections } from "@/components/MethodologySections";
import { ResumeGateButton } from "@/components/ResumeGateButton";
import { SmoothNavLink } from "@/components/SmoothNavLink";
import { TechStackMarquee } from "@/components/TechStackMarquee";
import { SITE_PROFILE } from "@/lib/portfolio-data";
import { buildHomeJsonLd } from "@/lib/seo";

const homeTitle = `${SITE_PROFILE.fullName} | IT Business Analyst & Systems Analyst`;
const homeDescription =
  "Official portfolio of Nicholas Nanda Sulaksana (Nicholas Nanda, hujikol), Information Technology Business Analyst and Systems Analyst in Jakarta, Indonesia. Browse software case studies, photography galleries, and work methodology.";

export const metadata: Metadata = {
  title: {
    absolute: homeTitle,
  },
  description: homeDescription,
  alternates: {
    canonical: "/",
    types: {
      "text/markdown": [
        {
          url: "/index.md",
          title: "AI Agent Contact Notice (Markdown)",
        },
      ],
    },
  },
  openGraph: {
    type: "profile",
    firstName: "Nicholas Nanda",
    lastName: "Sulaksana",
    username: "hujikol",
    locale: "en_US",
    url: "/",
    siteName: SITE_PROFILE.fullName,
    title: homeTitle,
    description: homeDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: homeTitle,
    description: homeDescription,
  },
};

export default function HomePage() {
  return (
    <div className="dashboard-flow">
      <JsonLd data={buildHomeJsonLd()} />
      <DashboardHero />

      {/* Quick summary intro, gated resume viewer, and primary exploration paths */}
      <section
        id="dashboard-intro"
        className="dash-section dash-reveal"
        aria-labelledby="intro-heading"
      >
        <div className="dash-intro-head">
          <h1 id="intro-heading" className="dash-intro-title">
            Hi, I&apos;m {SITE_PROFILE.fullName}.
          </h1>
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
            <ResumeGateButton className="breeze-link dash-breeze-link resume-gate-trigger">
              <span className="breeze-link-text">View Resume</span>
              <span className="breeze-link-arrow" aria-hidden="true">
                &#8599;
              </span>
              <span className="breeze-sun-filament" aria-hidden="true" />
            </ResumeGateButton>
          </div>
        </div>
      </section>

      {/* Centered Technology Used (L->R) and Skills & Competencies (R->L) marquees */}
      <TechStackMarquee />

      {/* Merged How I Work & Business-Engineering Alignment stages */}
      <MethodologySections />
    </div>
  );
}
