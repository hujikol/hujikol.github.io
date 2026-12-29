export function SloganShowcase() {
  return (
    <section
      id="perspective-section"
      className="slogan-section"
      aria-labelledby="slogan-heading"
    >
      <h2 id="slogan-heading" className="slogan-grid">
        <span className="slogan-row slogan-row-1">
          <span className="slogan-word">APPLICATION IS</span>{" "}
          <span className="slogan-strip slogan-strip-photo" aria-hidden="true">
            <img
              src="/images/perspective/application.jpg"
              alt=""
              width={1200}
              height={800}
              loading="lazy"
              decoding="async"
              className="slogan-photo slogan-photo-application"
            />
          </span>
        </span>
        <span className="visually-hidden"> </span>

        <span className="slogan-row slogan-row-2">
          <span className="slogan-strip-wrap" aria-hidden="true">
            <span className="slogan-strip slogan-strip-photo">
              <img
                src="/images/perspective/decision.jpg"
                alt=""
                width={1200}
                height={800}
                loading="lazy"
                decoding="async"
                className="slogan-photo slogan-photo-decision"
              />
            </span>
            <span className="slogan-strip-dot" />
          </span>{" "}
          <span className="slogan-word">A DECISION</span>
        </span>
        <span className="visually-hidden"> </span>

        <span className="slogan-row slogan-row-3">
          <span className="slogan-word">ABOUT A BUSINESS</span>{" "}
          <span
            className="slogan-strip slogan-strip-photo slogan-strip-business"
            aria-hidden="true"
          >
            <img
              src="/images/perspective/business.jpg"
              alt=""
              width={1200}
              height={800}
              loading="lazy"
              decoding="async"
              className="slogan-photo slogan-photo-business"
            />
          </span>
        </span>
        <span className="visually-hidden"> </span>

        <span className="slogan-row slogan-row-4">
          <span className="slogan-strip slogan-strip-photo" aria-hidden="true">
            <img
              src="/images/perspective/problem.jpg"
              alt=""
              width={1200}
              height={795}
              loading="lazy"
              decoding="async"
              className="slogan-photo slogan-photo-problem"
            />
          </span>{" "}
          <span className="slogan-word">PROBLEM</span>
        </span>
      </h2>
    </section>
  );
}
