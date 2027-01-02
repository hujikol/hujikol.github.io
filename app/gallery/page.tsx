import type { Metadata } from "next";
import { GalleryWall } from "@/components/GalleryWall";
import { JsonLd } from "@/components/JsonLd";
import { GALLERY_ALBUMS, SITE_PROFILE } from "@/lib/portfolio-data";
import { buildGalleryJsonLd } from "@/lib/seo";

const galleryDescription =
  "Curated photography gallery by Nicholas Nanda Sulaksana (Nicholas Nanda, hujikol) featuring 5 albums and 20 frames across Human Interest, Landscape and Nature, Building architecture, Experimental studies, and Phone Photography.";

export const metadata: Metadata = {
  title: "Gallery",
  description: galleryDescription,
  alternates: {
    canonical: "/gallery",
    types: {
      "text/markdown": [
        {
          url: "/gallery.md",
          title: "AI Agent Contact Notice (Markdown)",
        },
      ],
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/gallery",
    siteName: SITE_PROFILE.fullName,
    title: `Gallery | ${SITE_PROFILE.fullName}`,
    description: galleryDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: `Gallery | ${SITE_PROFILE.fullName}`,
    description: galleryDescription,
  },
};

export default function GalleryPage() {
  return (
    <>
      <JsonLd data={buildGalleryJsonLd()} />
      <GalleryWall />
      <noscript>
        <section aria-label="Photography gallery albums">
          <h2>Photography Gallery by {SITE_PROFILE.fullName}</h2>
          {GALLERY_ALBUMS.map((album) => (
            <article key={album.id} id={album.id}>
              <h3>{album.title}</h3>
              <p>{album.subtitle}</p>
              <ul>
                {album.photos.map((photo) => (
                  <li key={photo.id}>
                    <figure>
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        width={photo.width}
                        height={photo.height}
                      />
                      <figcaption>
                        {photo.title}: {photo.caption}
                      </figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      </noscript>
    </>
  );
}
