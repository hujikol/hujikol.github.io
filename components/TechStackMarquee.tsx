"use client";

import { useCallback, useState } from "react";
import { TECH_STACK_ITEMS, type TechStackItem } from "@/lib/portfolio-data";
import { useSky } from "./SkyContext";

interface TechItemPillProps {
  item: TechStackItem;
  broken: boolean;
  onIconError: (id: string) => void;
}

function TechItemPill({ item, broken, onIconError }: TechItemPillProps) {
  const showIcon = Boolean(item.iconSrc) && !broken;
  return (
    <li className={showIcon ? "tech-marquee-item" : "tech-marquee-item is-text-only"}>
      {showIcon ? (
        <img
          src={item.iconSrc}
          alt=""
          width={24}
          height={24}
          decoding="async"
          className="tech-marquee-icon"
          onError={() => onIconError(item.id)}
        />
      ) : null}
      <span className="tech-marquee-label">{item.name}</span>
    </li>
  );
}

export function TechStackMarquee() {
  const { paused, reducedMotion } = useSky();
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  const handleIconError = useCallback((id: string) => {
    setBrokenIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  const motionStopped = paused || reducedMotion;

  return (
    <section
      id="technology-used"
      className="dash-section dash-tech-section dash-reveal"
      aria-labelledby="tech-used-heading"
    >
      <div className="dash-tech-head">
        <h2 id="tech-used-heading" className="dash-tech-title">
          Technology Used
        </h2>
        <p className="dash-tech-lead">
          Languages, frameworks, data platforms, cloud infrastructure, and
          analysis tools applied across enterprise and independent delivery.
        </p>
      </div>

      <div
        className={
          motionStopped
            ? "tech-marquee-viewport is-paused"
            : "tech-marquee-viewport"
        }
        aria-label="Technology stack list"
      >
        <div className="tech-marquee-track">
          <ul className="tech-marquee-group">
            {TECH_STACK_ITEMS.map((item) => (
              <TechItemPill
                key={item.id}
                item={item}
                broken={Boolean(brokenIds[item.id])}
                onIconError={handleIconError}
              />
            ))}
          </ul>
          <ul className="tech-marquee-group tech-marquee-duplicate" aria-hidden="true">
            {TECH_STACK_ITEMS.map((item) => (
              <TechItemPill
                key={`dup-${item.id}`}
                item={item}
                broken={Boolean(brokenIds[item.id])}
                onIconError={handleIconError}
              />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
