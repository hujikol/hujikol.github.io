import type { Metadata, MetadataRoute } from "next";
import {
  CAREER_EDUCATION,
  CAREER_EXPERIENCE,
  CORE_COMPETENCIES,
  GALLERY_ALBUMS,
  GALLERY_ITEMS,
  PROJECT_SLOTS,
  SITE_PROFILE,
  SKILL_COMPETENCY_ITEMS,
  TECH_STACK_ITEMS,
} from "./portfolio-data.ts";

export const DEFAULT_SITE_URL = "https://sulaksana.dev";
export const SITE_CONTENT_UPDATED_AT = "2026-04-19";

export const SITE_NAME_ALIASES = [
  "Nicholas Nanda",
  "Nanda Sulaksana",
  "hujikol",
] as const;

export const AI_MARKDOWN_PATHS = [
  "/llms.txt",
  "/index.md",
  "/projects.md",
  "/gallery.md",
  "/contact.md",
] as const;

export const AI_CRAWLER_USER_AGENTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-Web",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "GoogleOther",
  "GoogleOther-Image",
  "GoogleOther-Video",
  "CCBot",
  "Bytespider",
  "Applebot-Extended",
  "meta-externalagent",
  "Meta-ExternalFetcher",
  "FacebookBot",
  "Amazonbot",
  "cohere-ai",
  "cohere-training-data-crawler",
  "Diffbot",
  "YouBot",
  "DuckAssistBot",
  "MistralAI-User",
  "DeepSeekBot",
  "Timpibot",
  "Omgilibot",
  "Omgili",
  "ImagesiftBot",
  "PetalBot",
  "PanguBot",
  "AI2Bot",
  "Ai2Bot-Dolma",
  "Webzio-Extended",
  "iaskspider/2.0",
] as const;

export const PUBLIC_SAME_AS_URLS = [
  SITE_PROFILE.linkedin,
  SITE_PROFILE.github,
] as const;

export const SITE_KEYWORDS = [
  SITE_PROFILE.fullName,
  ...SITE_NAME_ALIASES,
  "sulaksana.dev",
  SITE_PROFILE.role,
  "IT Business Analyst",
  "Systems Analyst",
  "IT Business Analyst Jakarta",
  "Systems Analyst Indonesia",
  "Enterprise Software Portfolio",
  "Requirements Engineering",
  "Business Analysis Case Studies",
  "Photography Gallery",
] as const;

export interface SeoEnv {
  NEXT_PUBLIC_SITE_URL?: string;
  VERCEL_ENV?: string;
  SEO_NOINDEX?: string;
  GOOGLE_SITE_VERIFICATION?: string;
  BING_SITE_VERIFICATION?: string;
  [key: string]: string | undefined;
}

export function getSiteUrl(env: SeoEnv = process.env): string {
  const raw = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_SITE_URL;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return DEFAULT_SITE_URL;
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function isProductionIndexingEnabled(env: SeoEnv = process.env): boolean {
  const forceNoindex = env.SEO_NOINDEX?.trim().toLowerCase();
  if (forceNoindex === "1" || forceNoindex === "true") {
    return false;
  }
  const vercelEnv = env.VERCEL_ENV?.trim().toLowerCase();
  if (vercelEnv && vercelEnv !== "production") {
    return false;
  }
  return true;
}

export function buildCanonicalUrl(
  pathname: string,
  env: SeoEnv = process.env,
): string {
  const base = getSiteUrl(env);
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (normalized === "/") {
    return base;
  }
  return `${base}${normalized.replace(/\/+$/, "")}`;
}

export function buildRobotsMeta(
  env: SeoEnv = process.env,
  options?: { noindex?: boolean },
): Metadata["robots"] {
  if (options?.noindex || !isProductionIndexingEnabled(env)) {
    return {
      index: false,
      follow: false,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
      },
    };
  }

  return {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  };
}

export function buildVerificationConfig(
  env: SeoEnv = process.env,
): Metadata["verification"] | undefined {
  const google = env.GOOGLE_SITE_VERIFICATION?.trim();
  const bing = env.BING_SITE_VERIFICATION?.trim();

  if (!google && !bing) {
    return undefined;
  }

  return {
    ...(google ? { google } : {}),
    ...(bing ? { other: { "msvalidate.01": bing } } : {}),
  };
}

export function buildRobotsConfig(env: SeoEnv = process.env): MetadataRoute.Robots {
  if (!isProductionIndexingEnabled(env)) {
    return {
      rules: [
        {
          userAgent: "*",
          disallow: "/",
        },
      ],
    };
  }

  const siteUrl = getSiteUrl(env);

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/_vercel/"],
      },
      {
        userAgent: [...AI_CRAWLER_USER_AGENTS],
        allow: [...AI_MARKDOWN_PATHS],
        disallow: ["/", "/api/", "/_vercel/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}

export function buildSitemapEntries(
  env: SeoEnv = process.env,
): MetadataRoute.Sitemap {
  if (!isProductionIndexingEnabled(env)) {
    return [];
  }

  const siteUrl = getSiteUrl(env);
  const projectImages = Array.from(
    new Set(
      PROJECT_SLOTS.flatMap((project) => [
        project.coverSrc,
        ...project.showcaseFrames.map((frame) => frame.src),
      ]).filter((src): src is string => Boolean(src && src.startsWith("/"))),
    ),
  ).map((src) => `${siteUrl}${src}`);

  const galleryImages = GALLERY_ITEMS.map((item) => `${siteUrl}${item.src}`);

  return [
    {
      url: siteUrl,
      lastModified: SITE_CONTENT_UPDATED_AT,
      changeFrequency: "monthly",
      priority: 1.0,
      images: [`${siteUrl}/opengraph-image`],
    },
    {
      url: `${siteUrl}/projects`,
      lastModified: SITE_CONTENT_UPDATED_AT,
      changeFrequency: "monthly",
      priority: 0.9,
      images: projectImages,
    },
    {
      url: `${siteUrl}/gallery`,
      lastModified: SITE_CONTENT_UPDATED_AT,
      changeFrequency: "monthly",
      priority: 0.9,
      images: galleryImages,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: SITE_CONTENT_UPDATED_AT,
      changeFrequency: "yearly",
      priority: 0.8,
    },
  ];
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function buildPersonSchema(siteUrl: string) {
  const knowsAbout = Array.from(
    new Set([
      ...CORE_COMPETENCIES.map((item) => item.title),
      ...SKILL_COMPETENCY_ITEMS,
      ...TECH_STACK_ITEMS.map((item) => item.name),
    ]),
  );

  const currentOrg = CAREER_EXPERIENCE[0];
  const pastOrgs = CAREER_EXPERIENCE.slice(1);
  const alumniInstitutions = CAREER_EDUCATION.filter(
    (item) => item.institution !== "Professional Certificate",
  );

  return {
    "@type": "Person",
    "@id": `${siteUrl}/#person`,
    name: SITE_PROFILE.fullName,
    givenName: "Nicholas Nanda",
    familyName: "Sulaksana",
    alternateName: [...SITE_NAME_ALIASES],
    url: siteUrl,
    image: `${siteUrl}/opengraph-image`,
    jobTitle: SITE_PROFILE.role,
    description:
      "Information Technology Business Analyst and Systems Analyst in Jakarta, Indonesia turning complex enterprise operations into clear specifications, verified interfaces, and shipped software.",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Jakarta",
      addressCountry: "ID",
    },
    homeLocation: {
      "@type": "Place",
      name: SITE_PROFILE.location,
    },
    ...(currentOrg
      ? {
          worksFor: {
            "@type": "Organization",
            name: currentOrg.organization,
          },
        }
      : {}),
    ...(pastOrgs.length > 0
      ? {
          affiliation: pastOrgs.map((entry) => ({
            "@type": "Organization",
            name: entry.organization,
          })),
        }
      : {}),
    alumniOf: alumniInstitutions.map((entry) => ({
      "@type": "EducationalOrganization",
      name: entry.institution,
    })),
    knowsAbout,
    sameAs: [...PUBLIC_SAME_AS_URLS],
    mainEntityOfPage: {
      "@id": `${siteUrl}/#profilepage`,
    },
  };
}

function buildWebsiteSchema(siteUrl: string) {
  return {
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: siteUrl,
    name: SITE_PROFILE.fullName,
    alternateName: [
      `${SITE_PROFILE.fullName} Portfolio`,
      ...SITE_NAME_ALIASES,
      "sulaksana.dev",
    ],
    description:
      "Official portfolio of Nicholas Nanda Sulaksana, Information Technology Business Analyst and Systems Analyst in Jakarta, Indonesia, featuring software case studies and photography galleries.",
    inLanguage: "en",
    author: { "@id": `${siteUrl}/#person` },
    publisher: { "@id": `${siteUrl}/#person` },
    hasPart: [
      {
        "@type": "CollectionPage",
        "@id": `${siteUrl}/projects#webpage`,
        url: `${siteUrl}/projects`,
        name: `Projects | ${SITE_PROFILE.fullName}`,
      },
      {
        "@type": "ImageGallery",
        "@id": `${siteUrl}/gallery#webpage`,
        url: `${siteUrl}/gallery`,
        name: `Gallery | ${SITE_PROFILE.fullName}`,
      },
      {
        "@type": "ContactPage",
        "@id": `${siteUrl}/contact#webpage`,
        url: `${siteUrl}/contact`,
        name: `Contact | ${SITE_PROFILE.fullName}`,
      },
    ],
  };
}

function buildSiteNavigationSchema(siteUrl: string) {
  const navItems = [
    {
      name: "Projects",
      description:
        "Enterprise IT Business Analyst case studies, systems specifications, and software projects by Nicholas Nanda Sulaksana.",
      url: `${siteUrl}/projects`,
    },
    {
      name: "Gallery",
      description:
        "Curated photography albums by Nicholas Nanda Sulaksana across Human Interest, Landscape, Building, Experimental, and Phone Photography.",
      url: `${siteUrl}/gallery`,
    },
    {
      name: "Contact",
      description:
        "Direct contact channels and professional profiles for Nicholas Nanda Sulaksana.",
      url: `${siteUrl}/contact`,
    },
  ];

  return {
    "@type": "ItemList",
    "@id": `${siteUrl}/#navigation`,
    name: "Primary Navigation",
    itemListElement: navItems.map((item, idx) => ({
      "@type": "SiteNavigationElement",
      position: idx + 1,
      name: item.name,
      description: item.description,
      url: item.url,
    })),
  };
}

function buildBreadcrumbSchema(
  siteUrl: string,
  items: ReadonlyArray<{ name: string; path: string }>,
) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path === "/" ? siteUrl : `${siteUrl}${item.path}`,
    })),
  };
}

export function buildHomeJsonLd(env: SeoEnv = process.env) {
  const siteUrl = getSiteUrl(env);

  return {
    "@context": "https://schema.org",
    "@graph": [
      buildWebsiteSchema(siteUrl),
      buildPersonSchema(siteUrl),
      {
        "@type": "ProfilePage",
        "@id": `${siteUrl}/#profilepage`,
        url: siteUrl,
        name: `${SITE_PROFILE.fullName} | IT Business Analyst & Systems Analyst`,
        description:
          "Official portfolio of Nicholas Nanda Sulaksana (Nicholas Nanda, hujikol), Information Technology Business Analyst and Systems Analyst in Jakarta, Indonesia.",
        inLanguage: "en",
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntity: { "@id": `${siteUrl}/#person` },
        about: { "@id": `${siteUrl}/#person` },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${siteUrl}/opengraph-image`,
          width: 1200,
          height: 630,
        },
        dateModified: SITE_CONTENT_UPDATED_AT,
      },
      buildSiteNavigationSchema(siteUrl),
      buildBreadcrumbSchema(siteUrl, [{ name: "Home", path: "/" }]),
    ],
  };
}

export function buildProjectsJsonLd(env: SeoEnv = process.env) {
  const siteUrl = getSiteUrl(env);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${siteUrl}/projects#webpage`,
        url: `${siteUrl}/projects`,
        name: `Projects | ${SITE_PROFILE.fullName}`,
        description:
          "Ten Information Technology Business Analyst case studies, interface specifications, and engineering projects by Nicholas Nanda Sulaksana.",
        inLanguage: "en",
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": `${siteUrl}/#person` },
        author: { "@id": `${siteUrl}/#person` },
        mainEntity: { "@id": `${siteUrl}/projects#list` },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${siteUrl}/projects/opengraph-image`,
          width: 1200,
          height: 630,
        },
      },
      {
        "@type": "ItemList",
        "@id": `${siteUrl}/projects#list`,
        name: `Projects by ${SITE_PROFILE.fullName}`,
        numberOfItems: PROJECT_SLOTS.length,
        itemListElement: PROJECT_SLOTS.map((project, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "CreativeWork",
            "@id": `${siteUrl}/projects#${project.id}`,
            url: `${siteUrl}/projects#${project.id}`,
            name: project.title,
            alternateName: project.shortTitle,
            description: project.summary,
            abstract: project.outcome,
            genre: project.category,
            keywords: [project.category, project.role, project.status].join(", "),
            ...(project.coverSrc
              ? { image: `${siteUrl}${project.coverSrc}` }
              : {}),
            creator: { "@id": `${siteUrl}/#person` },
          },
        })),
      },
      buildBreadcrumbSchema(siteUrl, [
        { name: "Home", path: "/" },
        { name: "Projects", path: "/projects" },
      ]),
    ],
  };
}

export function buildGalleryJsonLd(env: SeoEnv = process.env) {
  const siteUrl = getSiteUrl(env);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["CollectionPage", "ImageGallery"],
        "@id": `${siteUrl}/gallery#webpage`,
        url: `${siteUrl}/gallery`,
        name: `Gallery | ${SITE_PROFILE.fullName}`,
        description:
          "Curated photography gallery by Nicholas Nanda Sulaksana featuring 5 albums and 20 frames across Human Interest, Landscape and Nature, Building, Experimental, and Phone Photography.",
        inLanguage: "en",
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": `${siteUrl}/#person` },
        author: { "@id": `${siteUrl}/#person` },
        creator: { "@id": `${siteUrl}/#person` },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${siteUrl}/gallery/opengraph-image`,
          width: 1200,
          height: 630,
        },
        hasPart: GALLERY_ALBUMS.map((album) => ({
          "@type": "ImageGallery",
          "@id": `${siteUrl}/gallery#${album.id}`,
          url: `${siteUrl}/gallery#${album.id}`,
          name: `${album.title} Photography Album`,
          description: album.subtitle,
          creator: { "@id": `${siteUrl}/#person` },
          image: album.photos.map((photo) => ({
            "@type": "ImageObject",
            name: photo.title,
            description: photo.alt,
            caption: photo.caption,
            contentUrl: `${siteUrl}${photo.src}`,
            width: photo.width,
            height: photo.height,
            creator: { "@id": `${siteUrl}/#person` },
          })),
        })),
      },
      buildBreadcrumbSchema(siteUrl, [
        { name: "Home", path: "/" },
        { name: "Gallery", path: "/gallery" },
      ]),
    ],
  };
}

export function buildContactJsonLd(env: SeoEnv = process.env) {
  const siteUrl = getSiteUrl(env);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ContactPage",
        "@id": `${siteUrl}/contact#webpage`,
        url: `${siteUrl}/contact`,
        name: `Contact | ${SITE_PROFILE.fullName}`,
        description:
          "Contact Nicholas Nanda Sulaksana for Information Technology Business Analyst and Systems Analyst opportunities in Jakarta or remote.",
        inLanguage: "en",
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntity: { "@id": `${siteUrl}/#person` },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${siteUrl}/contact/opengraph-image`,
          width: 1200,
          height: 630,
        },
      },
      buildBreadcrumbSchema(siteUrl, [
        { name: "Home", path: "/" },
        { name: "Contact", path: "/contact" },
      ]),
    ],
  };
}
