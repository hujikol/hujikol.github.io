import Link from "next/link";

export default function NotFound() {
  return (
    <div className="not-found-wrap">
      <section className="not-found-open" aria-labelledby="not-found-heading">
        <p className="not-found-code" aria-hidden="true">
          404
        </p>
        <h1 id="not-found-heading">This coordinate is empty sky.</h1>
        <p className="lead">
          The page you requested does not exist or moved while this portfolio is
          being structured.
        </p>
        <div className="action-row">
          <Link className="breeze-link dash-breeze-link" href="/">
            <span className="breeze-link-text">Return to Dashboard</span>
            <span className="breeze-link-arrow" aria-hidden="true">
              &#8599;
            </span>
            <span className="breeze-sun-filament" aria-hidden="true" />
          </Link>
          <Link className="breeze-link dash-breeze-link" href="/projects">
            <span className="breeze-link-text">All Projects</span>
            <span className="breeze-link-arrow" aria-hidden="true">
              &#8599;
            </span>
            <span className="breeze-sun-filament" aria-hidden="true" />
          </Link>
          <Link className="breeze-link dash-breeze-link nav-link-cta" href="/contact">
            <span className="breeze-link-text">Let&apos;s Work Together</span>
            <span className="breeze-link-arrow" aria-hidden="true">
              &#8599;
            </span>
            <span className="breeze-sun-filament" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
