import type { Metadata } from "next";
import { GalleryWall } from "@/components/GalleryWall";

export const metadata: Metadata = {
  title: "Photo Galleries",
  description:
    "Asymmetric photo gallery featuring the repository's 4x4 Bayer dithered sky asset and replaceable frame slots.",
};

export default function GalleryPage() {
  return (
    <div className="gallery-page">
      <section className="paper-sheet page-header-sheet">
        <p className="eyebrow">Photo Galleries / Visual Archive</p>
        <h1>Sky studies &amp; visual slots</h1>
        <p className="lead">
          Select any frame to open the keyboard-navigable lightbox. Use Arrow
          Left and Arrow Right to browse or Escape to close.
        </p>
        <p className="honest-note">
          Asset notice: Frame 01 is the real 4x4 Bayer dithered sky image from
          this repository. Frames 02 to 06 are labeled placeholder SVGs ready to
          swap with your photographs.
        </p>
      </section>
      <GalleryWall />
    </div>
  );
}
