"use client";

import { SITE_PROFILE } from "@/lib/portfolio-data";

export interface StoryRecommendation {
  id: string;
  title: string;
  onSelect: () => void;
}

interface StoryRecommendationsProps {
  heading: string;
  items: readonly StoryRecommendation[];
}

export function StoryRecommendations({
  heading,
  items,
}: StoryRecommendationsProps) {
  if (items.length === 0) return null;

  return (
    <section className="story-read-next" aria-label={heading}>
      <p className="story-next-heading">{heading}</p>
      <ul className="story-next-list">
        {items.map((item) => (
          <li key={item.id} className="story-next-item">
            <button
              type="button"
              className="story-next-row"
              onClick={item.onSelect}
            >
              <span className="story-next-title">{item.title}</span>
              <span className="story-next-arrow" aria-hidden="true">
                &#8599;
              </span>
              <span className="breeze-sun-filament" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MinimalStageFooter({
  variant = "overlay",
}: {
  variant?: "overlay" | "stage";
}) {
  return (
    <footer
      className={
        variant === "stage"
          ? "stage-footer-bar"
          : "overlay-footer-bar"
      }
    >
      <div className="footer-inner footer-minimal">
        <div className="footer-minimal-left">
          <span className="footer-name">{SITE_PROFILE.fullName}</span>
          <span className="footer-meta">Made with Love &copy; 2026</span>
        </div>
      </div>
    </footer>
  );
}
