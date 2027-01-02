import { createPortfolioOgImage } from "@/lib/og-card";
import { PROJECT_SLOTS, SITE_PROFILE } from "@/lib/portfolio-data";

export const alt = `Projects | ${SITE_PROFILE.fullName}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function Image() {
  return createPortfolioOgImage({
    eyebrow: "Case Studies & Engineering",
    title: "Projects",
    subtitle: `${PROJECT_SLOTS.length} Information Technology Business Analyst case studies, interface contracts, HRMS migrations, and software builds.`,
    highlights: ["Enterprise Retail", "API Governance", "Systems Design"],
    routeLabel: "sulaksana.dev/projects",
    accentTone: "space",
  });
}
