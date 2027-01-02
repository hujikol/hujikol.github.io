import type { Metadata } from "next";
import {
  Crimson_Text,
  IBM_Plex_Sans,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Roboto,
} from "next/font/google";
import { DitherSkyCanvas } from "@/components/DitherSkyCanvas";
import { MotionShell } from "@/components/MotionShell";
import { PaperPlaneCursor } from "@/components/PaperPlaneCursor";
import { SiteShell } from "@/components/SiteShell";
import { SkyProvider } from "@/components/SkyContext";
import { SITE_PROFILE } from "@/lib/portfolio-data";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const editorialSerif = Crimson_Text({
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
  variable: "--font-editorial-serif",
  display: "swap",
});

const roboto = Roboto({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-roboto",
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
    default: `${SITE_PROFILE.fullName}: Information Technology Business Analyst Portfolio`,
    template: `%s | ${SITE_PROFILE.fullName}`,
  },
  description:
    "Portfolio of Nicholas Nanda Sulaksana, Information Technology Business Analyst and Systems Analyst in Jakarta, Indonesia.",
};

const PAN_HANDOFF_BOOTSTRAP_SCRIPT = `(function(){try{if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;var raw=window.sessionStorage.getItem("sky-pending-pan-v1");if(!raw)return;var d=JSON.parse(raw);if(!d||typeof d.ts!=="number"||Date.now()-d.ts>20000){window.sessionStorage.removeItem("sky-pending-pan-v1");return;}var p=(window.location.pathname||"/").replace(/\\.html$/,"").replace(/\\/+$/,"")||"/";if(d.toPath===p){document.documentElement.classList.add("is-pan-handoff-space");window.setTimeout(function(){document.documentElement.classList.remove("is-pan-handoff-space");},5000);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${editorialSerif.variable} ${roboto.variable} ${ibmPlexSans.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: PAN_HANDOFF_BOOTSTRAP_SCRIPT }}
        />
      </head>
      <body>
        <SkyProvider>
          <DitherSkyCanvas />
          <SiteShell>
            <MotionShell>{children}</MotionShell>
          </SiteShell>
          <PaperPlaneCursor />
        </SkyProvider>
      </body>
    </html>
  );
}
