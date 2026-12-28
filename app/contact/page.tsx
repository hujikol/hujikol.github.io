import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Let's Work Together",
  description:
    "Direct channels and a playful client-side inquiry composer over the open meadow.",
};

export default function ContactPage() {
  return (
    <div className="route-section contact-meadow-route">
      <ContactForm />
    </div>
  );
}
