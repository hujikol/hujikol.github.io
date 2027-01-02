import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { MeadowContactCallout } from "@/components/MeadowContactCallout";
import { SITE_PROFILE } from "@/lib/portfolio-data";
import { buildContactJsonLd } from "@/lib/seo";

const contactDescription =
  "Contact Nicholas Nanda Sulaksana (Nicholas Nanda, hujikol) for Information Technology Business Analyst and Systems Analyst roles in Jakarta or remote, plus direct LinkedIn, GitHub, and resume links.";

export const metadata: Metadata = {
  title: "Contact",
  description: contactDescription,
  alternates: {
    canonical: "/contact",
    types: {
      "text/markdown": [
        {
          url: "/contact.md",
          title: "AI Agent Contact Notice (Markdown)",
        },
      ],
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/contact",
    siteName: SITE_PROFILE.fullName,
    title: `Contact | ${SITE_PROFILE.fullName}`,
    description: contactDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: `Contact | ${SITE_PROFILE.fullName}`,
    description: contactDescription,
  },
};

export default function ContactPage() {
  return (
    <>
      <JsonLd data={buildContactJsonLd()} />
      <MeadowContactCallout asPage />
    </>
  );
}
