import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { ProjectsBrowser } from "@/components/ProjectsBrowser";
import { PROJECT_SLOTS, SITE_PROFILE } from "@/lib/portfolio-data";
import { buildProjectsJsonLd } from "@/lib/seo";

const projectsDescription =
  "Explore 10 Information Technology Business Analyst case studies and full-stack software projects by Nicholas Nanda Sulaksana (Nicholas Nanda, hujikol), including enterprise retail super-apps, HRMS modernization, API governance, and web engineering.";

export const metadata: Metadata = {
  title: "Projects",
  description: projectsDescription,
  alternates: {
    canonical: "/projects",
    types: {
      "text/markdown": [
        {
          url: "/projects.md",
          title: "AI Agent Contact Notice (Markdown)",
        },
      ],
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/projects",
    siteName: SITE_PROFILE.fullName,
    title: `Projects | ${SITE_PROFILE.fullName}`,
    description: projectsDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: `Projects | ${SITE_PROFILE.fullName}`,
    description: projectsDescription,
  },
};

export default function ProjectsPage() {
  return (
    <>
      <JsonLd data={buildProjectsJsonLd()} />
      <ProjectsBrowser />
      <noscript>
        <section aria-label="Project case studies directory">
          <h2>Projects by {SITE_PROFILE.fullName}</h2>
          <ol>
            {PROJECT_SLOTS.map((project) => (
              <li key={project.id} id={project.id}>
                <h3>
                  {project.displayCode}: {project.title}
                </h3>
                <p>
                  {project.role} | {project.category} | {project.timeframe}
                </p>
                <p>{project.summary}</p>
                <p>{project.outcome}</p>
                <ul>
                  {project.deliverables.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      </noscript>
    </>
  );
}
