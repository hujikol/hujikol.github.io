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
          Senior IT Business Analyst dossiers drifting over the galaxy and
          nebula field. Filter by discipline, search by deliverable, and open
          any preview to read the full scrollable brief and editorial showcase.
        </p>
        <p className="honest-note">
          Source notice: Sunflower Land (BA-01) and Serangkai Works (BA-02)
          await verified copy and visuals from your Super.site links (gated by
          Vercel verification); BA-03 and BA-04 are reusable template slots.
        </p>
      </div>
      <ProjectsBrowser />
    </section>
  );
}
