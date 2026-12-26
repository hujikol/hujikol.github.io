import type { Metadata } from "next";
import { GalleryWall } from "@/components/GalleryWall";

export const metadata: Metadata = {
  title: "Photo Galleries",
  description:
    "Free-wander sky gallery floating through sculpted Bayer-dithered clouds to traverse between visual studies and template slots.",
};

export default function GalleryPage() {
  return <GalleryWall />;
}
