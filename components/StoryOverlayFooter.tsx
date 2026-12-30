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
  variant?: "overlay" | "stage" | "dashboard";
}) {
  return (
    <footer
      className={
        variant === "dashboard"
          ? "stage-footer-bar dashboard-footer-bar"
          : variant === "stage"
            ? "stage-footer-bar"
            : "overlay-footer-bar"
      }
    >
      <div className="footer-inner footer-minimal">
        <div className="footer-minimal-left">
          <span className="footer-meta footer-signature">
            <span>Made with</span>
            <svg
              className="footer-heart"
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="currentColor"
              role="img"
              aria-label="love"
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
            <span>by</span>
            <span className="footer-name">{SITE_PROFILE.fullName}</span>
            <span>&copy; 2026</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
