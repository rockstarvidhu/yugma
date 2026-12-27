import { demoEditorProps } from "../editor-entry";
import type { Metadata } from "next";
import {
  createTerraceDemo,
  TERRACE_NAME,
} from "@/templates/the-terrace/content";
import { TerraceDemo } from "@/templates/the-terrace/TerraceDemo";

export const metadata: Metadata = {
  title: `${TERRACE_NAME} demo`,
  description:
    "A photographic wedding invitation with a personal story, wedding countdown, and photo album.",
  robots: { index: false, follow: false },
};

export default async function TerraceDemoPage({
  searchParams,
}: PageProps<"/demo/the-terrace">) {
  return (
    <TerraceDemo
      sample={createTerraceDemo()}
      {...await demoEditorProps(
        "the-terrace",
        (await searchParams).personalize,
      )}
    />
  );
}
