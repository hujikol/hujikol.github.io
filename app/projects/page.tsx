import type { Metadata } from "next";
import { ProjectsBrowser } from "@/components/ProjectsBrowser";

export const metadata: Metadata = {
  title: "All Projects",
  description:
    "Filterable index of IT Business Analyst case-study template slots covering discovery, requirements, and delivery.",
};

export default function ProjectsPage() {
  return (
    <section className="route-section">
      <div className="page-header-open">
        <p className="eyebrow">All Projects / Deep Space Archive</p>
        <h1>Case-study previews</h1>
        <p className="lead">
          Structured briefs drifting over the galaxy and nebula field. Filter by
          IT Business Analyst discipline, search by deliverable, and open any
          floating preview to inspect the template.
        </p>
        <p className="honest-note">
          Template notice: These four records are explicitly labeled draft slots
          awaiting real project narratives and verified outcomes.
        </p>
      </div>
      <ProjectsBrowser />
    </section>
  );
}
