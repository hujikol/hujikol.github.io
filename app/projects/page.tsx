import type { Metadata } from "next";
import { ProjectsBrowser } from "@/components/ProjectsBrowser";

export const metadata: Metadata = {
  title: "All Projects",
  description:
    "Interactive deep-space star map of Information Technology Business Analyst case studies and visual dossiers.",
};

export default function ProjectsPage() {
  return <ProjectsBrowser />;
}
