import { ImageResponse } from "next/og";
import { SITE_PROFILE } from "./portfolio-data";

export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
} as const;

export const OG_IMAGE_CONTENT_TYPE = "image/png";

export interface OgCardOptions {
  eyebrow: string;
  title: string;
  subtitle: string;
  highlights: readonly string[];
  routeLabel: string;
  accentTone?: "sky" | "space" | "horizon" | "meadow";
}

const TONE_GRADIENTS: Record<NonNullable<OgCardOptions["accentTone"]>, string> = {
  sky: "linear-gradient(155deg, #0b2459 0%, #1453b8 52%, #4a96e8 100%)",
  space: "linear-gradient(155deg, #050d24 0%, #0d2252 54%, #1a478f 100%)",
  horizon: "linear-gradient(155deg, #0e3375 0%, #246fd1 52%, #6cb3f2 100%)",
  meadow: "linear-gradient(155deg, #0d2b57 0%, #1d5ca8 55%, #2f7d69 100%)",
};

export function createPortfolioOgImage(options: OgCardOptions): ImageResponse {
  const background = TONE_GRADIENTS[options.accentTone ?? "sky"];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 68px",
          background,
          color: "#f4f8ff",
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
        {/* Soft atmospheric sun glow */}
        <div
          style={{
            position: "absolute",
            top: "-110px",
            right: "-90px",
            width: "440px",
            height: "440px",
            borderRadius: "999px",
            background:
              "radial-gradient(circle, rgba(255,241,201,0.34) 0%, rgba(255,241,201,0.08) 46%, rgba(255,241,201,0) 74%)",
            display: "flex",
          }}
        />

        {/* Subtle ordered-dither dot field */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "radial-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px)",
            backgroundSize: "14px 14px",
            opacity: 0.35,
            display: "flex",
          }}
        />

        {/* Top bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "22px",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#fff1c9",
              fontWeight: 600,
            }}
          >
            <div
              style={{
                width: "12px",
                height: "12px",
                borderRadius: "999px",
                background: "#fff1c9",
                display: "flex",
              }}
            />
            <span>{options.eyebrow}</span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "8px 18px",
              borderRadius: "999px",
              border: "1px solid rgba(255,255,255,0.28)",
              background: "rgba(7, 20, 52, 0.36)",
              fontSize: "20px",
              color: "#dceaff",
              letterSpacing: "0.04em",
            }}
          >
            {options.routeLabel}
          </div>
        </div>

        {/* Main headline block */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            maxWidth: "980px",
            position: "relative",
          }}
        >
          <div
            style={{
              fontSize: "64px",
              lineHeight: 1.08,
              fontWeight: 700,
              letterSpacing: "-0.025em",
              color: "#ffffff",
              display: "flex",
            }}
          >
            {options.title}
          </div>
          <div
            style={{
              fontSize: "29px",
              lineHeight: 1.4,
              color: "#dceaff",
              display: "flex",
            }}
          >
            {options.subtitle}
          </div>
        </div>

        {/* Bottom strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.22)",
            paddingTop: "24px",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
            }}
          >
            {options.highlights.map((chip) => (
              <div
                key={chip}
                style={{
                  display: "flex",
                  padding: "8px 16px",
                  borderRadius: "999px",
                  background: "rgba(255, 255, 255, 0.12)",
                  border: "1px solid rgba(255, 255, 255, 0.2)",
                  fontSize: "19px",
                  color: "#f4f8ff",
                }}
              >
                {chip}
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "22px",
              fontWeight: 600,
              color: "#fff1c9",
              letterSpacing: "0.02em",
            }}
          >
            {SITE_PROFILE.fullName}
          </div>
        </div>
      </div>
    ),
    {
      ...OG_IMAGE_SIZE,
    },
  );
}
