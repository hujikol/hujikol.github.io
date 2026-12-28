export function SloganShowcase() {
  return (
    <section
      id="perspective-section"
      className="slogan-section"
      aria-labelledby="slogan-heading"
    >
      <p className="eyebrow slogan-eyebrow">01 / Perspective</p>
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
              className="slogan-photo"
            />
          </span>
        </span><span className="visually-hidden"> </span>

        <span className="slogan-row slogan-row-2">
          <span className="slogan-strip-wrap" aria-hidden="true">
            <span className="slogan-strip slogan-strip-photo">
              <img
                src="/images/perspective/decision.jpg"
                alt=""
                width={1200}
                height={727}
                loading="lazy"
                decoding="async"
                className="slogan-photo"
              />
            </span>
            <span className="slogan-strip-dot" />
          </span>{" "}
          <span className="slogan-word">A DECISION</span>
        </span><span className="visually-hidden"> </span>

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
              className="slogan-photo"
            />
          </span>
        </span><span className="visually-hidden"> </span>

        <span className="slogan-row slogan-row-4">
          <span className="slogan-strip slogan-strip-photo" aria-hidden="true">
            <img
              src="/images/perspective/problem.jpg"
              alt=""
              width={1200}
              height={801}
              loading="lazy"
              decoding="async"
              className="slogan-photo"
            />
          </span>{" "}
          <span className="slogan-word">PROBLEM</span>
        </span>
      </h2>

      <div className="slogan-footnote">
        <p>Every software screen encodes a decision about how work gets done.</p>
        <p className="slogan-credit">Photography from Unsplash</p>
      </div>
    </section>
  );
}
