import type { Metadata } from "next";
import { ScribbledDemo } from "@/templates/scribbled-with-love/ScribbledDemo";

export const metadata: Metadata = {
  title: "Scribbled With Love demo",
  description: "A handwritten wedding invitation sample on warm paper.",
  robots: { index: false, follow: false },
};

export default function ScribbledWithLoveDemoPage() {
  return <ScribbledDemo />;
}
