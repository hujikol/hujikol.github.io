import type { Metadata } from "next";
import { MeadowContactCallout } from "@/components/MeadowContactCallout";

export const metadata: Metadata = {
  title: "Let's Work Together",
  description:
    "Direct social links and resume download for Nicholas Nanda Sulaksana.",
};

export default function ContactPage() {
  return <MeadowContactCallout asPage />;
}
