import type { Metadata, Viewport } from "next";
import { SpeedInsights } from "@vercel/speed-insights/next";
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
import {
  SITE_KEYWORDS,
  buildRobotsMeta,
  buildVerificationConfig,
  getSiteUrl,
  isProductionIndexingEnabled,
} from "@/lib/seo";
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

const siteUrl = getSiteUrl();
const defaultTitle = `${SITE_PROFILE.fullName} | IT Business Analyst & Systems Analyst`;
const defaultDescription =
  "Official portfolio of Nicholas Nanda Sulaksana (Nicholas Nanda, hujikol), an Information Technology Business Analyst and Systems Analyst in Jakarta, Indonesia. Explore enterprise software projects, systems specifications, and curated photography galleries.";

export const viewport: Viewport = {
  themeColor: "#1453b8",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: `%s | ${SITE_PROFILE.fullName}`,
  },
  description: defaultDescription,
  applicationName: SITE_PROFILE.fullName,
  authors: [{ name: SITE_PROFILE.fullName, url: siteUrl }],
  creator: SITE_PROFILE.fullName,
  publisher: SITE_PROFILE.fullName,
  category: "technology",
  keywords: [...SITE_KEYWORDS],
  referrer: "strict-origin-when-cross-origin",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  robots: buildRobotsMeta(),
  verification: buildVerificationConfig(),
  alternates: {
    canonical: "/",
    types: {
      "text/markdown": [
        {
          url: "/llms.txt",
          title: "AI Agent Contact Notice (Markdown)",
        },
      ],
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: SITE_PROFILE.fullName,
    title: defaultTitle,
    description: defaultDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
  },
  ...(isProductionIndexingEnabled()
    ? {
        other: {
          robots: "noai, noimageai",
        },
      }
    : {}),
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
        <SpeedInsights />
      </body>
    </html>
  );
}
