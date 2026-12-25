import { CONTACT_TOPICS, SITE_PROFILE, type ContactTopic } from "./portfolio-data.ts";

export interface ContactFormValues {
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
}

export type ContactFormErrors = Partial<Record<keyof ContactFormValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContactForm(values: ContactFormValues): ContactFormErrors {
  const errors: ContactFormErrors = {};

  if (values.name.trim().length < 2) {
    errors.name = "Enter at least 2 characters for your name.";
  }

  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Enter a valid email address (for example, name@domain.com).";
  }

  if (!CONTACT_TOPICS.includes(values.topic)) {
    errors.topic = "Select one inquiry topic.";
  }

  if (values.message.trim().length < 10) {
    errors.message = "Share at least 10 characters about your project or role.";
  }

  return errors;
}

export function buildContactSubject(values: ContactFormValues): string {
  return `[Portfolio / ${values.topic}] Message from ${values.name.trim()}`;
}

export function buildContactBody(values: ContactFormValues): string {
  return [
    `Name: ${values.name.trim()}`,
    `Email: ${values.email.trim()}`,
    `Topic: ${values.topic}`,
    "",
    values.message.trim(),
  ].join("\n");
}

export function buildMailtoHref(values: ContactFormValues): string {
  const subject = encodeURIComponent(buildContactSubject(values));
  const body = encodeURIComponent(buildContactBody(values));
  return `mailto:${SITE_PROFILE.email}?subject=${subject}&body=${body}`;
}
