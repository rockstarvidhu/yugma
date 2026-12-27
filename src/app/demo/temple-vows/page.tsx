import { demoEditorProps } from "../editor-entry";
import type { Metadata } from "next";
import { TempleDemo } from "@/templates/temple-vows/TempleDemo";
import { TEMPLE_NAME } from "@/templates/temple-vows/content";
export const metadata: Metadata = {
  title: `${TEMPLE_NAME} wedding invitation`,
  description: "An illustrated South Indian temple wedding invitation.",
  robots: { index: false, follow: false },
};
export default async function TempleDemoPage({
  searchParams,
}: PageProps<"/demo/temple-vows">) {
  return (
    <TempleDemo
      {...await demoEditorProps(
        "temple-vows",
        (await searchParams).personalize,
      )}
    />
  );
}
