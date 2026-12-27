"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { filterProjects } from "@/lib/filters";
import {
  PROJECT_CATEGORIES,
  PROJECT_SLOTS,
  type ProjectCategory,
} from "@/lib/portfolio-data";
import { useSky } from "./SkyContext";

function ProjectBlueprintSvg({ id }: { id: string }) {
  if (id === "BA-01") {
    return (
      <svg viewBox="0 0 360 185" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="358" height="183" fill="#07102a" fillOpacity="0.62" />
        <line x1="20" y1="62" x2="340" y2="62" stroke="#9ec5ff" strokeOpacity="0.18" strokeDasharray="4 6" />
        <line x1="20" y1="122" x2="340" y2="122" stroke="#9ec5ff" strokeOpacity="0.18" strokeDasharray="4 6" />
        <text x="20" y="34" fill="#9ec5ff" fillOpacity="0.72" fontSize="9" fontFamily="monospace">INTAKE</text>
        <text x="20" y="96" fill="#9ec5ff" fillOpacity="0.72" fontSize="9" fontFamily="monospace">TRIAGE</text>
        <text x="20" y="156" fill="#9ec5ff" fillOpacity="0.72" fontSize="9" fontFamily="monospace">OUTPUT</text>
        <path d="M98 40 H156 L176 92 H224" stroke="#fff1c9" strokeOpacity="0.72" strokeWidth="1.5" />
        <path d="M224 92 H248 L266 146 H312" stroke="#62d9b2" strokeOpacity="0.82" strokeWidth="1.5" />
        <rect x="76" y="24" width="54" height="28" rx="3" fill="#132552" stroke="#9ec5ff" strokeOpacity="0.65" />
        <rect x="150" y="76" width="76" height="32" rx="3" fill="#3a1c3f" stroke="#f39ec4" strokeOpacity="0.85" />
        <circle cx="226" cy="76" r="5" fill="#f39ec4" />
        <rect x="256" y="132" width="66" height="28" rx="3" fill="#0d2e3d" stroke="#62d9b2" strokeOpacity="0.8" />
        <text x="86" y="42" fill="#e9f2ff" fontSize="9" fontFamily="monospace">Request</text>
        <text x="160" y="96" fill="#ffe1ee" fontSize="9" fontFamily="monospace">Bottleneck</text>
        <text x="267" y="150" fill="#d9fff0" fontSize="9" fontFamily="monospace">Resolved</text>
      </svg>
    );
  }

  if (id === "BA-02") {
    return (
      <svg viewBox="0 0 360 185" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="358" height="183" fill="#07102a" fillOpacity="0.62" />
        <path d="M78 52 H120 V92 H148" stroke="#8ad8ff" strokeOpacity="0.7" strokeWidth="1.4" />
        <path d="M78 132 H120 V92 H148" stroke="#c39eff" strokeOpacity="0.7" strokeWidth="1.4" />
        <path d="M214 92 H246 V54 H270" stroke="#fff1c9" strokeOpacity="0.72" strokeWidth="1.4" />
        <path d="M214 92 H246 V132 H270" stroke="#62d9b2" strokeOpacity="0.72" strokeWidth="1.4" />
        <rect x="22" y="34" width="56" height="36" rx="3" fill="#10214a" stroke="#8ad8ff" strokeOpacity="0.75" />
        <rect x="22" y="114" width="56" height="36" rx="3" fill="#1e1748" stroke="#c39eff" strokeOpacity="0.75" />
        <rect x="148" y="62" width="66" height="60" rx="4" fill="#11284e" stroke="#fff1c9" strokeOpacity="0.85" />
        <rect x="270" y="34" width="68" height="36" rx="3" fill="#182c4b" stroke="#fff1c9" strokeOpacity="0.7" />
        <rect x="270" y="114" width="68" height="36" rx="3" fill="#0c2f3c" stroke="#62d9b2" strokeOpacity="0.8" />
        <text x="38" y="56" fill="#d9f1ff" fontSize="10" fontFamily="monospace">REQ</text>
        <text x="38" y="136" fill="#ebd9ff" fontSize="10" fontFamily="monospace">VAL</text>
        <text x="169" y="96" fill="#fff1c9" fontSize="10" fontFamily="monospace">MAP</text>
        <text x="292" y="56" fill="#fff1c9" fontSize="10" fontFamily="monospace">SPEC</text>
        <text x="295" y="136" fill="#d4fff0" fontSize="10" fontFamily="monospace">ACK</text>
      </svg>
    );
  }

  if (id === "BA-03") {
    return (
      <svg viewBox="0 0 360 185" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="358" height="183" fill="#07102a" fillOpacity="0.62" />
        <rect x="28" y="28" width="304" height="24" rx="2" fill="#11234d" stroke="#9ec5ff" strokeOpacity="0.4" />
        <text x="42" y="44" fill="#fff1c9" fontSize="9" fontFamily="monospace">SCENARIO</text>
        <text x="186" y="44" fill="#fff1c9" fontSize="9" fontFamily="monospace">GATE</text>
        <text x="268" y="44" fill="#fff1c9" fontSize="9" fontFamily="monospace">SIGN-OFF</text>
        {[70, 100, 130].map((y, idx) => (
          <g key={y}>
            <line x1="28" y1={y + 18} x2="332" y2={y + 18} stroke="#9ec5ff" strokeOpacity="0.18" />
            <rect x="42" y={y - 4} width="112" height="10" rx="2" fill="#9ec5ff" fillOpacity={0.28 + idx * 0.08} />
            <rect x="186" y={y - 5} width="46" height="12" rx="6" fill={idx === 2 ? "#3b2342" : "#0e3542"} stroke={idx === 2 ? "#f39ec4" : "#62d9b2"} strokeOpacity="0.78" />
            <circle cx="288" cy={y + 1} r="5" fill={idx === 2 ? "#fff1c9" : "#62d9b2"} fillOpacity="0.88" />
          </g>
        ))}
        <text x="42" y="166" fill="#9ec5ff" fillOpacity="0.72" fontSize="9" fontFamily="monospace">UAT readiness matrix slot</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 360 185" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="358" height="183" fill="#07102a" fillOpacity="0.62" />
      <circle cx="96" cy="92" r="46" stroke="#8ad8ff" strokeOpacity="0.34" strokeDasharray="3 5" />
      <circle cx="96" cy="92" r="26" stroke="#c39eff" strokeOpacity="0.45" />
      <line x1="96" y1="92" x2="188" y2="54" stroke="#fff1c9" strokeOpacity="0.6" strokeWidth="1.2" />
      <line x1="96" y1="92" x2="246" y2="96" stroke="#8ad8ff" strokeOpacity="0.6" strokeWidth="1.2" />
      <line x1="96" y1="92" x2="304" y2="132" stroke="#62d9b2" strokeOpacity="0.6" strokeWidth="1.2" />
      <line x1="188" y1="54" x2="246" y2="96" stroke="#fff1c9" strokeOpacity="0.45" />
      <line x1="246" y1="96" x2="304" y2="132" stroke="#62d9b2" strokeOpacity="0.55" />
      <circle cx="96" cy="92" r="7" fill="#fff1c9" />
      <circle cx="188" cy="54" r="6" fill="#8ad8ff" />
      <circle cx="246" cy="96" r="6" fill="#c39eff" />
      <circle cx="304" cy="132" r="6" fill="#62d9b2" />
      <text x="58" y="42" fill="#8ad8ff" fontSize="9" fontFamily="monospace">OPS</text>
      <text x="114" y="138" fill="#c39eff" fontSize="9" fontFamily="monospace">ENG</text>
      <text x="180" y="39" fill="#fff1c9" fontSize="9" fontFamily="monospace">M1</text>
      <text x="239" y="81" fill="#ebd9ff" fontSize="9" fontFamily="monospace">M2</text>
      <text x="296" y="117" fill="#d4fff0" fontSize="9" fontFamily="monospace">M3</text>
    </svg>
  );
}

export function ProjectsBrowser() {
  const { paused, reducedMotion } = useSky();
  const [category, setCategory] = useState<ProjectCategory>("All");
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const visibleProjects = filterProjects(PROJECT_SLOTS, category, query);
  const hasActiveFilter = category !== "All" || query.trim().length > 0;
  const activeIndex = activeId
    ? visibleProjects.findIndex((item) => item.id === activeId)
    : -1;
  const activeProject =
    activeIndex >= 0 ? visibleProjects[activeIndex] ?? null : null;
  const staticMode = paused || reducedMotion;

  const openBrief = useCallback((id: string) => {
    setActiveId(id);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  const closeBrief = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
  }, []);

  const showRelative = useCallback(
    (delta: number) => {
      if (visibleProjects.length <= 1 || activeIndex < 0) return;
      const next =
        (activeIndex + delta + visibleProjects.length) % visibleProjects.length;
      setActiveId(visibleProjects[next].id);
    },
    [activeIndex, visibleProjects],
  );

  useEffect(() => {
    if (activeId && activeIndex < 0 && dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [activeId, activeIndex]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onClose = () => {
      setActiveId(null);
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

  const handleCardPointerMove = (
    event: React.PointerEvent<HTMLButtonElement>,
  ) => {
    if (staticMode) return;
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty("--tilt-x", `${(-ny * 6.5).toFixed(2)}deg`);
    el.style.setProperty("--tilt-y", `${(nx * 7.5).toFixed(2)}deg`);
  };

  const handleCardPointerLeave = (
    event: React.PointerEvent<HTMLButtonElement>,
  ) => {
    event.currentTarget.style.setProperty("--tilt-x", "0deg");
    event.currentTarget.style.setProperty("--tilt-y", "0deg");
  };

  const resetFilters = () => {
    setCategory("All");
    setQuery("");
  };

  return (
    <div className="projects-browser">
      <div className="projects-toolbar">
        <div className="filter-group" role="group" aria-label="Filter projects by discipline">
          {PROJECT_CATEGORIES.map((item) => {
            const active = category === item;
            return (
              <button
                key={item}
                type="button"
                className={active ? "filter-btn filter-btn-active" : "filter-btn"}
                aria-pressed={active}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            );
          })}
        </div>

        <search className="search-wrap">
          <label htmlFor="project-search" className="visually-hidden">
            Search project slots
          </label>
          <input
            id="project-search"
            type="search"
            className="search-input"
            value={query}
            placeholder="Search by title, code, or deliverable"
            onChange={(event) => setQuery(event.target.value)}
          />
          {query.trim().length > 0 ? (
            <button
              type="button"
              className="btn-clear"
              onClick={() => setQuery("")}
            >
              Clear
            </button>
          ) : null}
        </search>
      </div>

      <p className="results-meta" role="status" aria-live="polite">
        Showing {visibleProjects.length} of {PROJECT_SLOTS.length} draft slots
        {category !== "All" ? ` in ${category}` : ""}
        {query.trim() ? ` matching "${query.trim()}"` : ""}.
      </p>

      {visibleProjects.length === 0 ? (
        <div className="empty-state">
          <h2>No project slots match this filter</h2>
          <p>
            No entries matched{" "}
            {query.trim() ? <strong>&ldquo;{query.trim()}&rdquo;</strong> : "your search"}
            {category !== "All" ? ` under ${category}` : ""}. Adjust the search
            text or reset all filters to inspect every template slot.
          </p>
          {hasActiveFilter ? (
            <button type="button" className="btn btn-primary" onClick={resetFilters}>
              Reset filters
            </button>
          ) : null}
        </div>
      ) : (
        <ol className="space-fleet">
          {visibleProjects.map((project, idx) => (
            <li
              key={project.id}
              className={`space-craft-item space-craft-slot-${idx % 4}`}
              style={
                {
                  "--float-delay": `${(-idx * 1.45).toFixed(2)}s`,
                  "--float-dur": `${(6.4 + (idx % 3) * 1.1).toFixed(1)}s`,
                } as React.CSSProperties
              }
            >
              <button
                type="button"
                className="space-craft-card"
                aria-label={`Inspect ${project.id}: ${project.title}`}
                onPointerMove={handleCardPointerMove}
                onPointerLeave={handleCardPointerLeave}
                onClick={() => openBrief(project.id)}
              >
                <span className="space-card-head">
                  <span className="space-card-id">{project.id}</span>
                  <span className="space-card-cat">{project.category}</span>
                  <span className="space-card-status">{project.status}</span>
                </span>

                <span className="space-preview-stage">
                  <ProjectBlueprintSvg id={project.id} />
                </span>

                <span className="space-card-body">
                  <span className="space-card-title">{project.title}</span>
                  <span className="space-card-summary">{project.summary}</span>
                </span>

                <span className="space-card-foot">
                  <span className="space-card-count">
                    {project.deliverables.length} deliverables / {project.timeframe}
                  </span>
                  <span className="space-card-cta">Open brief</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}

      <dialog
        ref={dialogRef}
        className="lightbox-dialog project-brief-dialog"
        aria-labelledby="project-dialog-title"
        {...({ closedby: "any" } as Record<string, string>)}
      >
        {activeProject ? (
          <div className="lightbox-content">
            <div className="lightbox-header">
              <div>
                <p className="lightbox-kicker">
                  {activeProject.id} / {activeProject.category} / {activeProject.status}
                </p>
                <h2 id="project-dialog-title" className="lightbox-title">
                  {activeProject.title}
                </h2>
              </div>
              <button type="button" className="btn-inline" onClick={closeBrief}>
                Close
              </button>
            </div>

            <div className="project-dialog-visual">
              <ProjectBlueprintSvg id={activeProject.id} />
            </div>

            <div className="project-dialog-grid">
              <div>
                <h3>Problem context</h3>
                <p>{activeProject.problemContext}</p>
              </div>
              <div>
                <h3>Deliverables</h3>
                <ul>
                  {activeProject.deliverables.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>Outcome &amp; status</h3>
                <p>{activeProject.outcome}</p>
                <p className="ledger-status-line">
                  Status: <strong>{activeProject.status}</strong> /{" "}
                  {activeProject.timeframe}
                </p>
              </div>
            </div>

            <div className="lightbox-footer">
              <span className="lightbox-meta">
                Slot {activeIndex + 1} of {visibleProjects.length}
              </span>
              <div className="lightbox-nav">
                <button
                  type="button"
                  className="btn-inline"
                  disabled={visibleProjects.length <= 1}
                  onClick={() => showRelative(-1)}
                >
                  Prev
                </button>
                <button
                  type="button"
                  className="btn-inline"
                  disabled={visibleProjects.length <= 1}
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
