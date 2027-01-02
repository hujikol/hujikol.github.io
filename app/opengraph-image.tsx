import { createPortfolioOgImage } from "@/lib/og-card";
import { SITE_PROFILE } from "@/lib/portfolio-data";

export const alt = `${SITE_PROFILE.fullName} | Information Technology Business Analyst Portfolio`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function Image() {
  return createPortfolioOgImage({
    eyebrow: "Portfolio",
    title: SITE_PROFILE.fullName,
    subtitle:
      "Information Technology Business Analyst & Systems Analyst turning complex enterprise operations into clear specifications and shipped software.",
    highlights: ["Projects", "Gallery", "Jakarta, Indonesia"],
    routeLabel: "sulaksana.dev",
    accentTone: "sky",
  });
}
