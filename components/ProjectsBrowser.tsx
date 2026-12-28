"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { filterProjects } from "@/lib/filters";
import {
  PROJECT_CATEGORIES,
  PROJECT_SLOTS,
  type ProjectCategory,
  type ProjectShowcaseFrame,
} from "@/lib/portfolio-data";
import { useSky } from "./SkyContext";

let cachedDisplayTransitionSupport: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (cachedDisplayTransitionSupport !== undefined) {
    return cachedDisplayTransitionSupport;
  }
  if (
    typeof window === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText =
    "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = "none";
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === "block";
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.CSS?.supports?.("overlay", "auto")) &&
    canTransitionDisplay()
  );
}

async function closeTopLayer(dialog: HTMLDialogElement) {
  if (!supportsTopLayerExit()) {
    dialog.setAttribute("data-closing", "");
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    }
    if (!dialog.hasAttribute("data-closing")) {
      return;
    }
    dialog.removeAttribute("data-closing");
  }
  dialog.close();
}

function ShowcasePlateSvg({
  kind,
}: {
  kind: ProjectShowcaseFrame["diagramKind"];
}) {
  if (kind === "economy") {
    return (
      <svg viewBox="0 0 600 390" fill="none" aria-hidden="true">
        <rect width="600" height="390" fill="#060e24" />
        <path
          d="M0 98 H600 M0 196 H600 M0 294 H600 M150 0 V390 M300 0 V390 M450 0 V390"
          stroke="#9ec5ff"
          strokeOpacity="0.1"
          strokeDasharray="4 8"
        />
        <circle cx="176" cy="202" r="96" stroke="#62d9b2" strokeOpacity="0.34" strokeWidth="1.4" />
        <circle cx="326" cy="176" r="118" stroke="#fff1c9" strokeOpacity="0.28" strokeWidth="1.4" />
        <circle cx="448" cy="236" r="78" stroke="#8ad8ff" strokeOpacity="0.34" strokeWidth="1.4" />
        <path d="M176 202 C226 112, 286 112, 326 176 S404 268, 448 236" stroke="#fff1c9" strokeOpacity="0.72" strokeWidth="2" />
        <circle cx="176" cy="202" r="7" fill="#62d9b2" />
        <circle cx="326" cy="176" r="8" fill="#fff1c9" />
        <circle cx="448" cy="236" r="7" fill="#8ad8ff" />
        <rect x="112" y="224" width="128" height="28" fill="#0b1d42" stroke="#62d9b2" strokeOpacity="0.6" />
        <text x="128" y="242" fill="#d9fff0" fontSize="10" fontFamily="monospace">STATE / RESOURCE</text>
        <rect x="262" y="102" width="128" height="28" fill="#17244d" stroke="#fff1c9" strokeOpacity="0.7" />
        <text x="278" y="120" fill="#fff1c9" fontSize="10" fontFamily="monospace">RULE ENGINE LOOP</text>
        <rect x="382" y="264" width="134" height="28" fill="#0d2940" stroke="#8ad8ff" strokeOpacity="0.65" />
        <text x="398" y="282" fill="#dff4ff" fontSize="10" fontFamily="monospace">PLAYER OUTCOME</text>
        <text x="32" y="358" fill="#9ec5ff" fillOpacity="0.58" fontSize="10" fontFamily="monospace">
          TEMPLATE PLATE / REPLACE WITH VERIFIED PROJECT CAPTURE
        </text>
      </svg>
    );
  }

  if (kind === "rules") {
    return (
      <svg viewBox="0 0 480 440" fill="none" aria-hidden="true">
        <rect width="480" height="440" fill="#07102a" />
        <rect x="38" y="54" width="404" height="36" fill="#132552" stroke="#fff1c9" strokeOpacity="0.45" />
        <text x="58" y="76" fill="#fff1c9" fontSize="11" fontFamily="monospace">TRIGGER</text>
        <text x="190" y="76" fill="#fff1c9" fontSize="11" fontFamily="monospace">RULE CONTRACT</text>
        <text x="356" y="76" fill="#fff1c9" fontSize="11" fontFamily="monospace">STATE</text>
        {[128, 192, 256, 320].map((y, idx) => (
          <g key={y}>
            <line x1="38" y1={y + 30} x2="442" y2={y + 30} stroke="#9ec5ff" strokeOpacity="0.18" />
            <rect x="52" y={y - 8} width="98" height="16" fill="#8ad8ff" fillOpacity={0.22 + idx * 0.08} />
            <rect x="184" y={y - 8} width="142" height="16" fill="#9ec5ff" fillOpacity="0.2" />
            <rect
              x="354"
              y={y - 10}
              width="66"
              height="20"
              fill={idx === 2 ? "#3b1d41" : "#0e3542"}
              stroke={idx === 2 ? "#f39ec4" : "#62d9b2"}
              strokeOpacity="0.82"
            />
          </g>
        ))}
        <text x="38" y="402" fill="#9ec5ff" fillOpacity="0.58" fontSize="10" fontFamily="monospace">
          TEMPLATE DECISION TABLE / REPLACE WITH SPEC ARTIFACT
        </text>
      </svg>
    );
  }

  if (kind === "uat") {
    return (
      <svg viewBox="0 0 600 370" fill="none" aria-hidden="true">
        <rect width="600" height="370" fill="#060f28" />
        <rect x="44" y="54" width="512" height="248" fill="#0b1838" stroke="#9ec5ff" strokeOpacity="0.24" />
        <line x1="44" y1="100" x2="556" y2="100" stroke="#fff1c9" strokeOpacity="0.34" />
        <text x="66" y="82" fill="#fff1c9" fontSize="11" fontFamily="monospace">SCENARIO</text>
        <text x="278" y="82" fill="#fff1c9" fontSize="11" fontFamily="monospace">SEVERITY</text>
        <text x="412" y="82" fill="#fff1c9" fontSize="11" fontFamily="monospace">SIGN-OFF GATE</text>
        {[136, 186, 236, 276].map((y, idx) => (
          <g key={y}>
            <line x1="60" y1={y + 18} x2="540" y2={y + 18} stroke="#9ec5ff" strokeOpacity="0.14" />
            <rect x="66" y={y - 6} width={160 - (idx % 2) * 28} height="12" fill="#9ec5ff" fillOpacity="0.28" />
            <rect
              x="278"
              y={y - 7}
              width="76"
              height="14"
              fill={idx === 1 ? "#3c1e3e" : "#0d2e3d"}
              stroke={idx === 1 ? "#f39ec4" : "#62d9b2"}
              strokeOpacity="0.72"
            />
            <circle cx="436" cy={y} r="6" fill={idx === 3 ? "#fff1c9" : "#62d9b2"} />
            <line x1="442" y1={y} x2="518" y2={y} stroke="#fff1c9" strokeOpacity="0.35" strokeDasharray="3 5" />
          </g>
        ))}
        <text x="44" y="340" fill="#9ec5ff" fillOpacity="0.58" fontSize="10" fontFamily="monospace">
          TEMPLATE ACCEPTANCE MATRIX / REPLACE WITH RELEASE CAPTURE
        </text>
      </svg>
    );
  }

  if (kind === "workflow") {
    return (
      <svg viewBox="0 0 600 390" fill="none" aria-hidden="true">
        <rect width="600" height="390" fill="#060f28" />
        <line x1="40" y1="112" x2="560" y2="112" stroke="#9ec5ff" strokeOpacity="0.18" strokeDasharray="4 7" />
        <line x1="40" y1="214" x2="560" y2="214" stroke="#9ec5ff" strokeOpacity="0.18" strokeDasharray="4 7" />
        <line x1="40" y1="312" x2="560" y2="312" stroke="#9ec5ff" strokeOpacity="0.18" strokeDasharray="4 7" />
        <text x="40" y="76" fill="#9ec5ff" fillOpacity="0.7" fontSize="10" fontFamily="monospace">INTAKE</text>
        <text x="40" y="176" fill="#9ec5ff" fillOpacity="0.7" fontSize="10" fontFamily="monospace">HANDOFF</text>
        <text x="40" y="274" fill="#9ec5ff" fillOpacity="0.7" fontSize="10" fontFamily="monospace">DELIVERY</text>
        <path d="M196 90 H264 L292 184 H348" stroke="#fff1c9" strokeOpacity="0.8" strokeWidth="2" />
        <path d="M348 184 H384 L412 284 H462" stroke="#62d9b2" strokeOpacity="0.86" strokeWidth="2" />
        <rect x="116" y="66" width="84" height="46" fill="#132552" stroke="#8ad8ff" strokeOpacity="0.7" />
        <rect x="256" y="160" width="96" height="48" fill="#3b1d41" stroke="#f39ec4" strokeOpacity="0.88" />
        <rect x="404" y="260" width="112" height="48" fill="#0d2e3d" stroke="#62d9b2" strokeOpacity="0.82" />
        <text x="132" y="93" fill="#e9f2ff" fontSize="11" fontFamily="monospace">Request</text>
        <text x="272" y="188" fill="#ffe1ee" fontSize="11" fontFamily="monospace">Bottleneck</text>
        <text x="424" y="288" fill="#d9fff0" fontSize="11" fontFamily="monospace">Streamlined</text>
        <text x="40" y="356" fill="#9ec5ff" fillOpacity="0.58" fontSize="10" fontFamily="monospace">
          TEMPLATE SWIMLANE / REPLACE WITH SERANGKAI PROCESS MAP
        </text>
      </svg>
    );
  }

  if (kind === "handoff") {
    return (
      <svg viewBox="0 0 480 440" fill="none" aria-hidden="true">
        <rect width="480" height="440" fill="#07102a" />
        <circle cx="240" cy="212" r="138" stroke="#8ad8ff" strokeOpacity="0.22" strokeDasharray="4 6" />
        <circle cx="240" cy="212" r="78" stroke="#fff1c9" strokeOpacity="0.34" />
        <line x1="240" y1="212" x2="122" y2="126" stroke="#8ad8ff" strokeOpacity="0.65" strokeWidth="1.5" />
        <line x1="240" y1="212" x2="362" y2="132" stroke="#c39eff" strokeOpacity="0.65" strokeWidth="1.5" />
        <line x1="240" y1="212" x2="128" y2="306" stroke="#62d9b2" strokeOpacity="0.65" strokeWidth="1.5" />
        <line x1="240" y1="212" x2="352" y2="302" stroke="#fff1c9" strokeOpacity="0.65" strokeWidth="1.5" />
        <circle cx="240" cy="212" r="18" fill="#fff1c9" />
        <text x="232" y="216" fill="#071434" fontSize="10" fontWeight="700" fontFamily="monospace">BA</text>
        <circle cx="122" cy="126" r="10" fill="#8ad8ff" />
        <circle cx="362" cy="132" r="10" fill="#c39eff" />
        <circle cx="128" cy="306" r="10" fill="#62d9b2" />
        <circle cx="352" cy="302" r="10" fill="#fff1c9" />
        <text x="84" y="106" fill="#dff4ff" fontSize="10" fontFamily="monospace">BUSINESS</text>
        <text x="330" y="112" fill="#ebd9ff" fontSize="10" fontFamily="monospace">PRODUCT</text>
        <text x="108" y="336" fill="#d9fff0" fontSize="10" fontFamily="monospace">QA</text>
        <text x="322" y="332" fill="#fff1c9" fontSize="10" fontFamily="monospace">ENG</text>
        <text x="38" y="402" fill="#9ec5ff" fillOpacity="0.58" fontSize="10" fontFamily="monospace">
          TEMPLATE ALIGNMENT MAP / REPLACE WITH RACI ARTIFACT
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 600 370" fill="none" aria-hidden="true">
      <rect width="600" height="370" fill="#060f28" />
      <line x1="62" y1="290" x2="540" y2="290" stroke="#9ec5ff" strokeOpacity="0.28" />
      <line x1="62" y1="68" x2="62" y2="290" stroke="#9ec5ff" strokeOpacity="0.28" />
      <rect x="92" y="168" width="112" height="122" fill="#132552" stroke="#8ad8ff" strokeOpacity="0.72" />
      <rect x="242" y="112" width="122" height="178" fill="#1a244f" stroke="#fff1c9" strokeOpacity="0.82" />
      <rect x="404" y="76" width="112" height="214" fill="#0e3442" stroke="#62d9b2" strokeOpacity="0.82" />
      <text x="122" y="232" fill="#dff4ff" fontSize="11" fontFamily="monospace">MVP</text>
      <text x="272" y="206" fill="#fff1c9" fontSize="11" fontFamily="monospace">PHASE 2</text>
      <text x="434" y="186" fill="#d9fff0" fontSize="11" fontFamily="monospace">SCALE</text>
      <text x="62" y="340" fill="#9ec5ff" fillOpacity="0.58" fontSize="10" fontFamily="monospace">
        TEMPLATE SEQUENCING PLATE / REPLACE WITH ROADMAP CAPTURE
      </text>
    </svg>
  );
}

function ProjectBlueprintSvg({ id }: { id: string }) {
  if (id === "BA-01") return <ShowcasePlateSvg kind="economy" />;
  if (id === "BA-02") return <ShowcasePlateSvg kind="workflow" />;
  if (id === "BA-03") return <ShowcasePlateSvg kind="uat" />;
  return <ShowcasePlateSvg kind="handoff" />;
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

  const resetOverlayScroll = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.scrollTop = 0;
    dialog.style.setProperty("--overlay-scroll", "0");
    dialog.dataset.scrollContrast = "0.00";
  }, []);

  const openBrief = useCallback(
    (id: string) => {
      setActiveId(id);
      const dialog = dialogRef.current;
      if (dialog && !dialog.open) {
        dialog.removeAttribute("data-closing");
        dialog.showModal();
      }
      resetOverlayScroll();
    },
    [resetOverlayScroll],
  );

  const closeBrief = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      void closeTopLayer(dialog);
    }
  }, []);

  const showRelative = useCallback(
    (delta: number) => {
      if (visibleProjects.length <= 1 || activeIndex < 0) return;
      const next =
        (activeIndex + delta + visibleProjects.length) % visibleProjects.length;
      setActiveId(visibleProjects[next].id);
      resetOverlayScroll();
    },
    [activeIndex, resetOverlayScroll, visibleProjects],
  );

  const handleOverlayScroll = useCallback(
    (event: React.UIEvent<HTMLDialogElement>) => {
      const el = event.currentTarget;
      const maxScroll = Math.max(el.scrollHeight - el.clientHeight, 1);
      const ratio = Math.max(0, Math.min(1, el.scrollTop / maxScroll));
      el.style.setProperty("--overlay-scroll", ratio.toFixed(3));
      el.dataset.scrollContrast = ratio.toFixed(2);
    },
    [],
  );

  useEffect(() => {
    if (activeId && activeIndex < 0 && dialogRef.current?.open) {
      void closeTopLayer(dialogRef.current);
    }
  }, [activeId, activeIndex]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onClose = () => {
      setActiveId(null);
      dialog.returnValue = "";
      dialog.style.setProperty("--overlay-scroll", "0");
      dialog.dataset.scrollContrast = "0.00";
    };

    const onCancel = (event: Event) => {
      event.preventDefault();
      void closeTopLayer(dialog);
    };

    dialog.addEventListener("close", onClose);
    dialog.addEventListener("cancel", onCancel);

    return () => {
      dialog.removeEventListener("close", onClose);
      dialog.removeEventListener("cancel", onCancel);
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
        <div
          className="filter-group"
          role="group"
          aria-label="Filter projects by discipline"
        >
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
            Search project dossiers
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
        Showing {visibleProjects.length} of {PROJECT_SLOTS.length} dossiers
        {category !== "All" ? ` in ${category}` : ""}
        {query.trim() ? ` matching "${query.trim()}"` : ""}.
      </p>

      {visibleProjects.length === 0 ? (
        <div className="empty-state">
          <h2>No project dossiers match this filter</h2>
          <p>
            No entries matched{" "}
            {query.trim() ? <strong>&ldquo;{query.trim()}&rdquo;</strong> : "your search"}
            {category !== "All" ? ` under ${category}` : ""}. Adjust the search
            text or reset all filters to inspect every dossier.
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
                    {project.showcaseFrames.length} figures / {project.timeframe}
                  </span>
                  <span className="space-card-cta">Open case study</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}

      <dialog
        ref={dialogRef}
        className="project-overlay-dialog"
        aria-labelledby="project-dialog-title"
        data-scroll-contrast="0.00"
        onScroll={handleOverlayScroll}
      >
        {activeProject ? (
          <div className="overlay-shell">
            <header className="overlay-topbar">
              <div className="overlay-topbar-inner">
                <p className="overlay-crumb">
                  {activeProject.id} / {activeProject.title}
                </p>
                <div className="overlay-topbar-actions">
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
                  <button type="button" className="btn-inline" onClick={closeBrief}>
                    Close
                  </button>
                </div>
              </div>
              <span className="overlay-scroll-meter" aria-hidden="true" />
            </header>

            <article className="overlay-article">
              <section className="overlay-hero-grid" aria-label="Case study overview">
                <div className="overlay-hero-meta">
                  <p className="overlay-kicker">
                    {activeProject.id} / {activeProject.category}
                  </p>
                  <h2 id="project-dialog-title" className="overlay-title">
                    {activeProject.title}
                  </h2>
                  <p className="overlay-lead">{activeProject.summary}</p>

                  <dl className="overlay-spec-table">
                    <div>
                      <dt>Role</dt>
                      <dd>{activeProject.role}</dd>
                    </div>
                    <div>
                      <dt>Discipline</dt>
                      <dd>{activeProject.category}</dd>
                    </div>
                    <div>
                      <dt>Status</dt>
                      <dd>{activeProject.status}</dd>
                    </div>
                    <div>
                      <dt>Timeframe</dt>
                      <dd>{activeProject.timeframe}</dd>
                    </div>
                    {activeProject.sourceUrl ? (
                      <div>
                        <dt>Reference</dt>
                        <dd>
                          <a
                            href={activeProject.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="overlay-ext-link"
                          >
                            {activeProject.sourceUrl.replace(/^https?:\/\//, "")}
                          </a>
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                </div>

                <figure className="overlay-cover-figure">
                  <div className="editorial-plate">
                    {activeProject.coverSrc ? (
                      <img
                        src={activeProject.coverSrc}
                        alt={`${activeProject.title} project banner`}
                        className="editorial-plate-img"
                      />
                    ) : (
                      <ProjectBlueprintSvg id={activeProject.id} />
                    )}
                  </div>
                  <figcaption className="editorial-caption">
                    <span>FIG. 00 / {activeProject.coverSrc ? "PROJECT BANNER" : "COVER DOSSIER PLATE"}</span>
                    <span>{activeProject.status.toUpperCase()}</span>
                  </figcaption>
                </figure>
              </section>

              {activeProject.sourceNote ? (
                <p className="overlay-source-note">{activeProject.sourceNote}</p>
              ) : null}

              <section className="overlay-brief-section" aria-label="Business analysis breakdown">
                <div className="overlay-section-rule">
                  <span>(01) Analysis Dossier</span>
                  <span>Scroll to deepen backdrop contrast</span>
                </div>
                <div className="overlay-brief-grid">
                  <div>
                    <h3>01 / Problem Framing</h3>
                    <p>{activeProject.problemContext}</p>
                  </div>
                  <div>
                    <h3>02 / Analysis &amp; Specification</h3>
                    <p>{activeProject.analysisApproach}</p>
                  </div>
                  <div>
                    <h3>03 / Deliverables</h3>
                    <ul>
                      {activeProject.deliverables.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3>04 / Outcome &amp; Readiness</h3>
                    <p>{activeProject.outcome}</p>
                  </div>
                </div>
              </section>

              <section className="overlay-showcase-section" aria-label="Editorial visual showcase">
                <div className="overlay-section-rule">
                  <span>(02) Showcase · {String(activeProject.showcaseFrames.length).padStart(2, "0")} Figures</span>
                  <span>Asymmetric editorial plates</span>
                </div>

                <div className="editorial-showcase-grid">
                  {activeProject.showcaseFrames.map((frame) => (
                    <figure
                      key={`${activeProject.id}-${frame.fig}`}
                      className={`editorial-figure editorial-layout-${frame.layout}`}
                    >
                      <div className={`editorial-quote-box editorial-tone-${frame.boxTone}`}>
                        <span className="editorial-quote-tag">
                          {frame.fig} / {frame.title}
                        </span>
                        <blockquote>{frame.quote}</blockquote>
                        <p>{frame.context}</p>
                      </div>

                      <div className="editorial-plate">
                        {frame.src ? (
                          <img
                            src={frame.src}
                            alt={`${activeProject.title}: ${frame.title}`}
                            className="editorial-plate-img"
                            loading="lazy"
                          />
                        ) : (
                          <ShowcasePlateSvg kind={frame.diagramKind} />
                        )}
                      </div>

                      <figcaption className="editorial-caption">
                        <span>
                          {frame.fig} / {frame.isPlaceholder ? "TEMPLATE VISUAL SLOT" : frame.title}
                        </span>
                        <span>{frame.dimensions}</span>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </section>

              <footer className="overlay-footer">
                <span>
                  Dossier {activeIndex + 1} of {visibleProjects.length}
                </span>
                <div className="overlay-footer-nav">
                  <button
                    type="button"
                    className="btn-inline"
                    disabled={visibleProjects.length <= 1}
                    onClick={() => showRelative(-1)}
                  >
                    Previous dossier
                  </button>
                  <button
                    type="button"
                    className="btn-inline"
                    disabled={visibleProjects.length <= 1}
                    onClick={() => showRelative(1)}
                  >
                    Next dossier
                  </button>
                  <button type="button" className="btn-inline" onClick={closeBrief}>
                    Close overlay
                  </button>
                </div>
              </footer>
            </article>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
