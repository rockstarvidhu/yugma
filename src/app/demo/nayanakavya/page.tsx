import { demoEditorProps } from "../editor-entry";
import type { Metadata } from "next";
import { EntreNousDemo } from "@/templates/entre-nous/EntreNousDemo";
import { NAYANAKAVYA_NAME } from "@/templates/entre-nous/content";

export const metadata: Metadata = {
  title: `${NAYANAKAVYA_NAME} demo`,
  description: "Arjun and Radha’s cinematic wedding invitation.",
  robots: { index: false, follow: false },
};

export default async function NayanakavyaPage({
  searchParams,
}: PageProps<"/demo/nayanakavya">) {
  return (
    <EntreNousDemo
      {...await demoEditorProps(
        "nayanakavya",
        (await searchParams).personalize,
      )}
    />
  );
}
