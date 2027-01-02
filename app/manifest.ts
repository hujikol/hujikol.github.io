import type { MetadataRoute } from "next";
import { SITE_PROFILE } from "@/lib/portfolio-data";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_PROFILE.fullName} Portfolio`,
    short_name: "Sulaksana",
    description:
      "Portfolio of Nicholas Nanda Sulaksana, Information Technology Business Analyst and Systems Analyst in Jakarta, Indonesia.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b2459",
    theme_color: "#1453b8",
    icons: [
      {
        src: "/icon.png",
        sizes: "any",
        type: "image/png",
      },
    ],
  };
}
