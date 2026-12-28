import type { Metadata } from "next";
import { GalleryWall } from "@/components/GalleryWall";

export const metadata: Metadata = {
  title: "Photo Galleries",
  description:
    "Infinite cloud-sea sky wander through curated photography albums with scrollable album views.",
};

export default function GalleryPage() {
  return <GalleryWall />;
}
