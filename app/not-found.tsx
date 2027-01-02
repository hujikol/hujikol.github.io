import type { Metadata } from "next";
import { NotFoundExperience } from "@/components/NotFoundExperience";
import { buildRobotsMeta } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The requested page could not be found on sulaksana.dev.",
  robots: buildRobotsMeta(process.env, { noindex: true }),
};

export default function NotFound() {
  return <NotFoundExperience />;
}
