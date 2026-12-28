"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  buildContactBody,
  buildContactSubject,
  buildMailtoHref,
  validateContactForm,
  type ContactFormErrors,
  type ContactFormValues,
} from "@/lib/contact";
import {
  CONTACT_TOPICS,
  SITE_PROFILE,
  type ContactTopic,
} from "@/lib/portfolio-data";
import { useSky } from "./SkyContext";

const INITIAL_VALUES: ContactFormValues = {
  name: "",
  email: "",
  topic: CONTACT_TOPICS[0],
  message: "",
};

function PaperPlaneIcon() {
  return (
    <svg
      className="contact-plane-icon"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.5 11.8L20.5 4.2L15.4 19.6L11.2 13.7L3.5 11.8Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M20.5 4.2L11.2 13.7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ContactForm() {
  const { setMeadowSunBloom, pulseMeadowSeeds, triggerContactSend } = useSky();
  const [values, setValues] = useState<ContactFormValues>(INITIAL_VALUES);
  const [touched, setTouched] = useState<
    Partial<Record<keyof ContactFormValues, boolean>>
  >({});
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [submittedDraft, setSubmittedDraft] = useState<{
    subject: string;
    body: string;
    mailto: string;
  } | null>(null);
  const [showDraftText, setShowDraftText] = useState(false);
  const [emailCopied, setEmailCopied] = useState<string>("");
  const [draftCopied, setDraftCopied] = useState<string>("");
  const [flightCount, setFlightCount] = useState(0);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    return () => {
      setMeadowSunBloom(false);
    };
  }, [setMeadowSunBloom]);

  const handleChannelEnter = () => {
    setMeadowSunBloom(true);
    pulseMeadowSeeds();
  };

  const handleChannelLeave = () => {
    setMeadowSunBloom(false);
  };

  const updateField = <K extends keyof ContactFormValues>(
    field: K,
    nextValue: ContactFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: nextValue }));
    if (errors[field]) {
      setErrors((current) => {
        const copy = { ...current };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleBlur = (field: keyof ContactFormValues) => {
    setTouched((current) => ({ ...current, [field]: true }));
    const nextErrors = validateContactForm(values);
    setErrors((current) => ({
      ...current,
      [field]: nextErrors[field],
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateContactForm(values);
    setTouched({ name: true, email: true, topic: true, message: true });
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) {
        nameRef.current?.focus();
      } else if (nextErrors.email) {
        emailRef.current?.focus();
      } else if (nextErrors.message) {
        messageRef.current?.focus();
      }
      return;
    }

    const subject = buildContactSubject(values);
    const body = buildContactBody(values);
    const mailto = buildMailtoHref(values);
    setDraftCopied("");
    setShowDraftText(false);
    setSubmittedDraft({ subject, body, mailto });
    setFlightCount((c) => c + 1);
    triggerContactSend();
  };

  const copyText = async (text: string, onStatus: (msg: string) => void) => {
    try {
      await navigator.clipboard.writeText(text);
      onStatus("Copied");
      pulseMeadowSeeds();
    } catch {
      onStatus("Copy manually");
    }
  };

  return (
    <div className="contact-meadow-layout">
      {/* Left open-sky column: airy title + calm sunlit channel links */}
      <div className="contact-sky-column">
        <header className="contact-open-header">
          <p className="eyebrow contact-eyebrow">Contact / Open Meadow</p>
          <h1>Let&apos;s work together</h1>
          <p className="contact-open-lead">
            Open for Business Analyst, Systems Analyst, and Technical Analyst roles
            in Jakarta or remote. Reach out directly or send a short note.
          </p>
        </header>

        <nav
          className="breeze-channels"
          aria-label="Direct contact channels"
        >
          <div className="breeze-channel-row">
            <span className="breeze-channel-tag">01 / Email</span>
            <div className="breeze-channel-action">
              <a
                href={`mailto:${SITE_PROFILE.email}`}
                className="breeze-link"
                onPointerEnter={handleChannelEnter}
                onPointerLeave={handleChannelLeave}
                onFocus={handleChannelEnter}
                onBlur={handleChannelLeave}
              >
                <span className="breeze-link-text">{SITE_PROFILE.email}</span>
                <span className="breeze-link-arrow" aria-hidden="true">
                  &#8599;
                </span>
                <span className="breeze-sun-filament" aria-hidden="true" />
              </a>
              <button
                type="button"
                className="breeze-chip"
                onClick={() => copyText(SITE_PROFILE.email, setEmailCopied)}
              >
                {emailCopied || "Copy"}
              </button>
            </div>
          </div>

          <div className="breeze-channel-row">
            <span className="breeze-channel-tag">02 / LinkedIn</span>
            <a
              href={SITE_PROFILE.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="breeze-link"
              onPointerEnter={handleChannelEnter}
              onPointerLeave={handleChannelLeave}
              onFocus={handleChannelEnter}
              onBlur={handleChannelLeave}
            >
              <span className="breeze-link-text">in/nicholasnandasulaksana</span>
              <span className="breeze-link-arrow" aria-hidden="true">
                &#8599;
              </span>
              <span className="breeze-sun-filament" aria-hidden="true" />
            </a>
          </div>

          <div className="breeze-channel-row">
            <span className="breeze-channel-tag">03 / GitHub</span>
            <a
              href={SITE_PROFILE.github}
              target="_blank"
              rel="noopener noreferrer"
              className="breeze-link"
              onPointerEnter={handleChannelEnter}
              onPointerLeave={handleChannelLeave}
              onFocus={handleChannelEnter}
              onBlur={handleChannelLeave}
            >
              <span className="breeze-link-text">github.com/hujikol</span>
              <span className="breeze-link-arrow" aria-hidden="true">
                &#8599;
              </span>
              <span className="breeze-sun-filament" aria-hidden="true" />
            </a>
          </div>

          <div className="breeze-channel-row">
            <span className="breeze-channel-tag">04 / Instagram</span>
            <a
              href={SITE_PROFILE.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="breeze-link"
              onPointerEnter={handleChannelEnter}
              onPointerLeave={handleChannelLeave}
              onFocus={handleChannelEnter}
              onBlur={handleChannelLeave}
            >
              <span className="breeze-link-text">@nicholas_nanda</span>
              <span className="breeze-link-arrow" aria-hidden="true">
                &#8599;
              </span>
              <span className="breeze-sun-filament" aria-hidden="true" />
            </a>
          </div>
        </nav>
      </div>

      {/* Right seamless translucent composer leaving the hill & lone tree visible */}
      <section
        className="contact-open-composer"
        aria-labelledby="contact-form-heading"
      >
        <div className="composer-head">
          <h2 id="contact-form-heading">Send a note</h2>
          <p className="composer-sub">
            Folds an instant email draft client-side and launches a paper glider
            across the meadow.
          </p>
        </div>

        {submittedDraft ? (
          <div
            className="draft-sky-card"
            role="status"
            aria-live="polite"
            data-flights={flightCount}
          >
            <div className="draft-sky-head">
              <span className="draft-sky-badge">
                <PaperPlaneIcon />
                In flight
              </span>
              <button
                type="button"
                className="breeze-chip"
                onClick={() => {
                  setFlightCount((c) => c + 1);
                  triggerContactSend();
                }}
              >
                Replay glider
              </button>
            </div>

            <h3 className="draft-sky-title">Draft folded and ready</h3>
            <p className="draft-sky-subject">
              <span>Subject:</span> {submittedDraft.subject}
            </p>

            {showDraftText ? (
              <pre className="draft-sky-body">{submittedDraft.body}</pre>
            ) : null}

            <div className="draft-sky-actions">
              <a
                className="btn-meadow-primary"
                href={submittedDraft.mailto}
              >
                <PaperPlaneIcon />
                Open in email app
              </a>
              <button
                type="button"
                className="btn-meadow-ghost"
                onClick={() =>
                  copyText(
                    `To: ${SITE_PROFILE.email}\nSubject: ${submittedDraft.subject}\n\n${submittedDraft.body}`,
                    setDraftCopied,
                  )
                }
              >
                {draftCopied ? "Draft copied" : "Copy draft"}
              </button>
              <button
                type="button"
                className="btn-meadow-ghost"
                onClick={() => setShowDraftText((v) => !v)}
              >
                {showDraftText ? "Hide text" : "View text"}
              </button>
              <button
                type="button"
                className="btn-meadow-ghost"
                onClick={() => {
                  setSubmittedDraft(null);
                  setDraftCopied("");
                }}
              >
                Edit
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="composer-form" noValidate>
            <div className="composer-row-2">
              <div className="composer-field">
                <label htmlFor="contact-name">
                  Your name <span aria-hidden="true">*</span>
                </label>
                <input
                  ref={nameRef}
                  id="contact-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  value={values.name}
                  required
                  aria-invalid={
                    Boolean(touched.name && errors.name) || undefined
                  }
                  aria-describedby={
                    errors.name ? "contact-name-error" : undefined
                  }
                  onChange={(event) => updateField("name", event.target.value)}
                  onBlur={() => handleBlur("name")}
                />
                {errors.name ? (
                  <p id="contact-name-error" className="composer-error" role="alert">
                    {errors.name}
                  </p>
                ) : null}
              </div>

              <div className="composer-field">
                <label htmlFor="contact-email">
                  Email <span aria-hidden="true">*</span>
                </label>
                <input
                  ref={emailRef}
                  id="contact-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="you@company.com"
                  value={values.email}
                  required
                  aria-invalid={
                    Boolean(touched.email && errors.email) || undefined
                  }
                  aria-describedby={
                    errors.email ? "contact-email-error" : undefined
                  }
                  onChange={(event) => updateField("email", event.target.value)}
                  onBlur={() => handleBlur("email")}
                />
                {errors.email ? (
                  <p id="contact-email-error" className="composer-error" role="alert">
                    {errors.email}
                  </p>
                ) : null}
              </div>
            </div>

            <fieldset className="composer-field composer-fieldset">
              <legend>Topic</legend>
              <div className="composer-topic-row">
                {CONTACT_TOPICS.map((topic: ContactTopic) => {
                  const id = `topic-${topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
                  const selected = values.topic === topic;
                  return (
                    <label
                      key={topic}
                      htmlFor={id}
                      className={
                        selected
                          ? "composer-topic-pill is-selected"
                          : "composer-topic-pill"
                      }
                    >
                      <input
                        id={id}
                        type="radio"
                        name="topic"
                        value={topic}
                        checked={selected}
                        onChange={() => updateField("topic", topic)}
                      />
                      <span>{topic}</span>
                    </label>
                  );
                })}
              </div>
              {errors.topic ? (
                <p className="composer-error" role="alert">
                  {errors.topic}
                </p>
              ) : null}
            </fieldset>

            <div className="composer-field">
              <label htmlFor="contact-message">
                Brief or note <span aria-hidden="true">*</span>
              </label>
              <textarea
                ref={messageRef}
                id="contact-message"
                name="message"
                rows={3}
                placeholder="Share your timeline, workflow challenge, or role details..."
                value={values.message}
                required
                aria-invalid={
                  Boolean(touched.message && errors.message) || undefined
                }
                aria-describedby={
                  errors.message
                    ? "contact-message-error"
                    : "contact-message-hint"
                }
                onChange={(event) => updateField("message", event.target.value)}
                onBlur={() => handleBlur("message")}
              />
              <span id="contact-message-hint" className="composer-hint">
                At least 10 characters.
              </span>
              {errors.message ? (
                <p
                  id="contact-message-error"
                  className="composer-error"
                  role="alert"
                >
                  {errors.message}
                </p>
              ) : null}
            </div>

            <div className="composer-submit-row">
              <button
                type="submit"
                className="btn-meadow-primary"
              >
                <PaperPlaneIcon />
                Send note
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
