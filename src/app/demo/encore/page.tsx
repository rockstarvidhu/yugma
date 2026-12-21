import type { Metadata } from "next";
import { ScribbledDemo } from "@/templates/scribbled-with-love/ScribbledDemo";

export const metadata: Metadata = {
  title: "Kalyani · A wedding invitation by YUGMA",
  robots: { index: false, follow: false },
};
export default async function EncorePage({
  searchParams,
}: {
  searchParams: Promise<{ personalize?: string }>;
}) {
  return (
    <ScribbledDemo
      encore
      startEditing={(await searchParams).personalize === "1"}
    />
  );
}
