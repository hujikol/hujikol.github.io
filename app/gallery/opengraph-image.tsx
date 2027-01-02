import { createPortfolioOgImage } from "@/lib/og-card";
import {
  GALLERY_ALBUMS,
  GALLERY_ITEMS,
  SITE_PROFILE,
} from "@/lib/portfolio-data";

export const alt = `Gallery | ${SITE_PROFILE.fullName}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function Image() {
  return createPortfolioOgImage({
    eyebrow: "Photography Archive",
    title: "Photo Galleries",
    subtitle: `${GALLERY_ALBUMS.length} curated albums and ${GALLERY_ITEMS.length} frames spanning Human Interest, Landscape, Architecture, Experimental, and Street Photography.`,
    highlights: ["Human Interest", "Landscape", "Architecture"],
    routeLabel: "sulaksana.dev/gallery",
    accentTone: "horizon",
  });
}
