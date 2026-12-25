"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  buildContactBody,
  buildContactSubject,
  buildMailtoHref,
  validateContactForm,
  type ContactFormErrors,
  type ContactFormValues,
} from "@/lib/contact";
import { CONTACT_TOPICS, SITE_PROFILE, type ContactTopic } from "@/lib/portfolio-data";

const INITIAL_VALUES: ContactFormValues = {
  name: "",
  email: "",
  topic: CONTACT_TOPICS[0],
  message: "",
};

export function ContactForm() {
  const [values, setValues] = useState<ContactFormValues>(INITIAL_VALUES);
  const [touched, setTouched] = useState<Partial<Record<keyof ContactFormValues, boolean>>>({});
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [submittedDraft, setSubmittedDraft] = useState<{
    subject: string;
    body: string;
    mailto: string;
  } | null>(null);
  const [emailCopied, setEmailCopied] = useState<string>("");
  const [draftCopied, setDraftCopied] = useState<string>("");

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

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
    setSubmittedDraft({ subject, body, mailto });
  };

  const copyText = async (text: string, onStatus: (msg: string) => void) => {
    try {
      await navigator.clipboard.writeText(text);
      onStatus("Copied to clipboard.");
    } catch {
      onStatus("Clipboard blocked. Copy the text manually.");
    }
  };

  return (
    <div className="contact-layout">
      <aside className="contact-direct">
        <h2>Direct channels</h2>
        <p>
          Open to IT Business Analyst roles, workflow and requirements audits,
          and technical discovery conversations.
        </p>

        <dl className="channel-list">
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${SITE_PROFILE.email}`}>{SITE_PROFILE.email}</a>
              <button
                type="button"
                className="btn-inline"
                onClick={() => copyText(SITE_PROFILE.email, setEmailCopied)}
              >
                Copy email
              </button>
              {emailCopied ? (
                <span className="copy-feedback" role="status" aria-live="polite">
                  {emailCopied}
                </span>
              ) : null}
            </dd>
          </div>
          <div>
            <dt>GitHub</dt>
            <dd>
              <a
                href={SITE_PROFILE.github}
                target="_blank"
                rel="noopener noreferrer"
              >
                github.com/hujikol
              </a>
            </dd>
          </div>
          <div>
            <dt>Instagram</dt>
            <dd>
              <a
                href={SITE_PROFILE.instagram}
                target="_blank"
                rel="noopener noreferrer"
              >
                @nicholas_nanda
              </a>
            </dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{SITE_PROFILE.location}</dd>
          </div>
        </dl>
      </aside>

      <section className="contact-form-panel" aria-labelledby="contact-form-heading">
        <h2 id="contact-form-heading">Send a brief</h2>
        <p className="form-lead">
          This static portfolio has no backend mail server. Submitting validates
          your brief and prepares a ready-to-send email draft.
        </p>

        {submittedDraft ? (
          <div className="draft-panel" role="status" aria-live="polite">
            <h3>Draft ready to send</h3>
            <p className="draft-subject">
              <strong>Subject:</strong> {submittedDraft.subject}
            </p>
            <pre className="draft-body">{submittedDraft.body}</pre>
            <div className="draft-actions">
              <a className="btn btn-primary" href={submittedDraft.mailto}>
                Open in email app
              </a>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  copyText(
                    `To: ${SITE_PROFILE.email}\nSubject: ${submittedDraft.subject}\n\n${submittedDraft.body}`,
                    setDraftCopied,
                  )
                }
              >
                Copy message draft
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSubmittedDraft(null);
                  setDraftCopied("");
                }}
              >
                Edit message
              </button>
            </div>
            {draftCopied ? <p className="copy-feedback">{draftCopied}</p> : null}
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="contact-name">
                Your name <span aria-hidden="true">*</span>
              </label>
              <input
                ref={nameRef}
                id="contact-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Your Name"
                value={values.name}
                required
                aria-invalid={Boolean(touched.name && errors.name) || undefined}
                aria-describedby={errors.name ? "contact-name-error" : undefined}
                onChange={(event) => updateField("name", event.target.value)}
                onBlur={() => handleBlur("name")}
              />
              {errors.name ? (
                <p id="contact-name-error" className="field-error" role="alert">
                  {errors.name}
                </p>
              ) : null}
            </div>

            <div className="field">
              <label htmlFor="contact-email">
                Email address <span aria-hidden="true">*</span>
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
                placeholder="email@example.com"
                value={values.email}
                required
                aria-invalid={Boolean(touched.email && errors.email) || undefined}
                aria-describedby={errors.email ? "contact-email-error" : undefined}
                onChange={(event) => updateField("email", event.target.value)}
                onBlur={() => handleBlur("email")}
              />
              {errors.email ? (
                <p id="contact-email-error" className="field-error" role="alert">
                  {errors.email}
                </p>
              ) : null}
            </div>

            <fieldset className="field fieldset">
              <legend>Topic</legend>
              <div className="radio-row">
                {CONTACT_TOPICS.map((topic: ContactTopic) => {
                  const id = `topic-${topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
                  return (
                    <label key={topic} htmlFor={id} className="radio-option">
                      <input
                        id={id}
                        type="radio"
                        name="topic"
                        value={topic}
                        checked={values.topic === topic}
                        onChange={() => updateField("topic", topic)}
                      />
                      <span>{topic}</span>
                    </label>
                  );
                })}
              </div>
              {errors.topic ? (
                <p className="field-error" role="alert">
                  {errors.topic}
                </p>
              ) : null}
            </fieldset>

            <div className="field">
              <label htmlFor="contact-message">
                Project or role details <span aria-hidden="true">*</span>
              </label>
              <textarea
                ref={messageRef}
                id="contact-message"
                name="message"
                rows={5}
                placeholder="Share timeline, context, or what you want to discuss."
                value={values.message}
                required
                aria-invalid={
                  Boolean(touched.message && errors.message) || undefined
                }
                aria-describedby={
                  errors.message ? "contact-message-error" : "contact-message-hint"
                }
                onChange={(event) => updateField("message", event.target.value)}
                onBlur={() => handleBlur("message")}
              />
              <span id="contact-message-hint" className="field-hint">
                Minimum 10 characters.
              </span>
              {errors.message ? (
                <p id="contact-message-error" className="field-error" role="alert">
                  {errors.message}
                </p>
              ) : null}
            </div>

            <button type="submit" className="btn btn-primary">
              Prepare email draft
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
