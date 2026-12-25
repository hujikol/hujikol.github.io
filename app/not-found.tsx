import Link from "next/link";

export default function NotFound() {
  return (
    <div className="not-found-wrap">
      <section className="not-found-sheet" aria-labelledby="not-found-heading">
        <p className="not-found-code" aria-hidden="true">
          404
        </p>
        <p className="eyebrow">Error 404 / Route not found</p>
        <h1 id="not-found-heading">This coordinate is empty sky.</h1>
        <p className="lead">
          The page you requested does not exist or moved while this portfolio is
          being structured.
        </p>
        <div className="action-row">
          <Link className="btn btn-primary" href="/">
            Return to Dashboard
          </Link>
          <Link className="btn btn-secondary" href="/projects">
            All Projects
          </Link>
          <Link className="btn btn-secondary" href="/contact">
            Let&apos;s Work Together
          </Link>
        </div>
      </section>
    </div>
  );
}
