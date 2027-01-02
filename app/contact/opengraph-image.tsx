import { createPortfolioOgImage } from "@/lib/og-card";
import { SITE_PROFILE } from "@/lib/portfolio-data";

export const alt = `Contact | ${SITE_PROFILE.fullName}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function Image() {
  return createPortfolioOgImage({
    eyebrow: "Direct Channels",
    title: "Let's Work Together",
    subtitle:
      "Available for Information Technology Business Analyst and Systems Analyst roles in Jakarta or remote.",
    highlights: ["Jakarta & Remote", "LinkedIn", "GitHub"],
    routeLabel: "sulaksana.dev/contact",
    accentTone: "meadow",
  });
}
