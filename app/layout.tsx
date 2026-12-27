import type { Metadata } from "next";
import { IBM_Plex_Sans, JetBrains_Mono, Newsreader } from "next/font/google";
import { DitherSkyCanvas } from "@/components/DitherSkyCanvas";
import { MotionShell } from "@/components/MotionShell";
import { SiteShell } from "@/components/SiteShell";
import { SkyProvider } from "@/components/SkyContext";
import { SITE_PROFILE } from "@/lib/portfolio-data";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${SITE_PROFILE.name}: IT Business Analyst Portfolio`,
    template: `%s | ${SITE_PROFILE.name}`,
  },
  description:
    "Portfolio of Nicholas Nanda, an IT Business Analyst based in Indonesia. Dashboard, project case-study slots, photo gallery, and contact brief.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${ibmPlexSans.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <SkyProvider>
          <DitherSkyCanvas />
          <SiteShell>
            <MotionShell>{children}</MotionShell>
          </SiteShell>
        </SkyProvider>
      </body>
    </html>
  );
}
