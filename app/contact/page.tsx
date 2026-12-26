import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Let's Work Together",
  description:
    "Direct email links and a validated inquiry brief builder to contact Nicholas Nanda.",
};

export default function ContactPage() {
  return (
    <div className="route-section">
      <section className="page-header-open">
        <p className="eyebrow">Contact / Collaboration</p>
        <h1>Let&apos;s work together</h1>
        <p className="lead">
          Reach out directly by email or assemble a quick project or role brief
          below. Every link and form control works client-side with zero
          tracking.
        </p>
      </section>
      <ContactForm />
    </div>
  );
}
