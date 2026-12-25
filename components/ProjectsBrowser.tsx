"use client";

import { useState } from "react";
import { filterProjects } from "@/lib/filters";
import {
  PROJECT_CATEGORIES,
  PROJECT_SLOTS,
  type ProjectCategory,
} from "@/lib/portfolio-data";

export function ProjectsBrowser() {
  const [category, setCategory] = useState<ProjectCategory>("All");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(
    PROJECT_SLOTS[0]?.id ?? null,
  );

  const visibleProjects = filterProjects(PROJECT_SLOTS, category, query);
  const hasActiveFilter = category !== "All" || query.trim().length > 0;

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
        <ol className="ledger-list">
          {visibleProjects.map((project) => {
            const expanded = expandedId === project.id;
            const panelId = `project-panel-${project.id}`;
            return (
              <li key={project.id} className="ledger-item">
                <button
                  type="button"
                  className="ledger-trigger"
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => setExpandedId(expanded ? null : project.id)}
                >
                  <span className="ledger-id">{project.id}</span>
                  <span className="ledger-main">
                    <span className="ledger-title">{project.title}</span>
                    <span className="ledger-summary">{project.summary}</span>
                  </span>
                  <span className="ledger-meta">
                    <span className="ledger-category">{project.category}</span>
                    <span className="ledger-toggle-label">
                      {expanded ? "Hide brief" : "Open brief"}
                    </span>
                  </span>
                </button>

                {expanded ? (
                  <div id={panelId} className="ledger-panel">
                    <div className="ledger-panel-grid">
                      <div>
                        <h3>Problem context</h3>
                        <p>{project.problemContext}</p>
                      </div>
                      <div>
                        <h3>Deliverables</h3>
                        <ul>
                          {project.deliverables.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h3>Outcome &amp; status</h3>
                        <p>{project.outcome}</p>
                        <p className="ledger-status-line">
                          Status: <strong>{project.status}</strong> /{" "}
                          {project.timeframe}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
