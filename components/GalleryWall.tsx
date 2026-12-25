"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { filterGallery } from "@/lib/filters";
import {
  GALLERY_CATEGORIES,
  GALLERY_ITEMS,
  type GalleryCategory,
} from "@/lib/portfolio-data";

export function GalleryWall() {
  const [category, setCategory] = useState<GalleryCategory>("All");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const visibleItems = filterGallery(GALLERY_ITEMS, category);
  const activeItem = activeIndex !== null ? visibleItems[activeIndex] ?? null : null;

  const openLightbox = (index: number) => {
    setActiveIndex(index);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  };

  const closeLightbox = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
  }, []);

  const showRelative = useCallback(
    (delta: number) => {
      if (visibleItems.length === 0) return;
      setActiveIndex((current) => {
        if (current === null) return 0;
        return (current + delta + visibleItems.length) % visibleItems.length;
      });
    },
    [visibleItems.length],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onClose = () => {
      setActiveIndex(null);
      dialog.returnValue = "";
    };
    dialog.addEventListener("close", onClose);

    // Fallback for browsers without <dialog closedby="any"> support (e.g. Safari).
    const supportsClosedBy = "closedBy" in HTMLDialogElement.prototype;
    let pressedOutside = false;

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const onPointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    if (!supportsClosedBy) {
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
    }

    return () => {
      dialog.removeEventListener("close", onClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      }
    };
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        showRelative(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        showRelative(-1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, showRelative]);

  const changeCategory = (next: GalleryCategory) => {
    setCategory(next);
    setActiveIndex(null);
  };

  return (
    <div className="gallery-wall">
      <div className="filter-group" role="group" aria-label="Filter gallery items">
        {GALLERY_CATEGORIES.map((item) => {
          const active = category === item;
          return (
            <button
              key={item}
              type="button"
              className={active ? "filter-btn filter-btn-active" : "filter-btn"}
              aria-pressed={active}
              onClick={() => changeCategory(item)}
            >
              {item}
            </button>
          );
        })}
      </div>

      <p className="results-meta" role="status" aria-live="polite">
        Showing {visibleItems.length} of {GALLERY_ITEMS.length} frames
        {category !== "All" ? ` in ${category}` : ""}.
      </p>

      {visibleItems.length === 0 ? (
        <div className="empty-state">
          <h2>No frames in this category yet</h2>
          <p>
            Select another category or reset to view all available studies and
            template slots.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => changeCategory("All")}
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="gallery-grid">
          {visibleItems.map((item, idx) => (
            <figure
              key={item.id}
              className={`gallery-tile gallery-tile-${item.aspectClass}`}
            >
              <button
                type="button"
                className="gallery-trigger"
                aria-label={`Inspect ${item.title}`}
                onClick={() => openLightbox(idx)}
              >
                <span className="gallery-frame">
                  <img
                    src={item.src}
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    fetchPriority={idx === 0 ? "high" : undefined}
                    loading={idx > 1 ? "lazy" : undefined}
                    className={
                      item.isPlaceholder ? "gallery-img" : "gallery-img gallery-img-pixel"
                    }
                  />
                </span>
                <figcaption className="gallery-caption">
                  <span className="gallery-slot">{item.slotLabel}</span>
                  <span className="gallery-title">{item.title}</span>
                  <span className="gallery-meta">{item.meta}</span>
                </figcaption>
              </button>
            </figure>
          ))}
        </div>
      )}

      <dialog
        ref={dialogRef}
        className="lightbox-dialog"
        aria-labelledby="lightbox-title"
        {...({ closedby: "any" } as Record<string, string>)}
      >
        {activeItem ? (
          <div className="lightbox-content">
            <div className="lightbox-header">
              <div>
                <p className="lightbox-kicker">
                  {activeItem.slotLabel} / {activeItem.category}
                </p>
                <h2 id="lightbox-title" className="lightbox-title">
                  {activeItem.title}
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                autoFocus
                onClick={closeLightbox}
              >
                Close
              </button>
            </div>

            <div className="lightbox-media">
              <img
                src={activeItem.src}
                alt={activeItem.alt}
                width={activeItem.width}
                height={activeItem.height}
                className={
                  activeItem.isPlaceholder
                    ? "lightbox-img"
                    : "lightbox-img gallery-img-pixel"
                }
              />
            </div>

            <p className="lightbox-caption">{activeItem.caption}</p>

            <div className="lightbox-footer">
              <span className="lightbox-meta">{activeItem.meta}</span>
              <div className="lightbox-nav">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => showRelative(-1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => showRelative(1)}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
