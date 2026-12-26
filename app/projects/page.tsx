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
        <p className="eyebrow">All Projects / Index</p>
        <h1>Case-study slots</h1>
        <p className="lead">
          Structured briefs organized by IT Business Analyst discipline. Filter
          by focus area, search by deliverable, and expand any row to inspect
          the template.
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
