import { demoEditorProps } from "../editor-entry";
import type { Metadata } from "next";
import { createPhotoboothDemo } from "@/templates/vow-in-velvet/content";
import { VowInVelvetDemo } from "@/templates/vow-in-velvet/VowInVelvetDemo";

export const metadata: Metadata = {
  title: "Vow in Velvet demo",
  description: "An Art Deco wedding invitation with an animated photo strip.",
  robots: { index: false, follow: false },
};

export default async function VowInVelvetDemoPage({
  searchParams,
}: PageProps<"/demo/vow-in-velvet">) {
  return (
    <VowInVelvetDemo
      sample={createPhotoboothDemo()}
      {...await demoEditorProps(
        "vow-in-velvet",
        (await searchParams).personalize,
      )}
    />
  );
}
