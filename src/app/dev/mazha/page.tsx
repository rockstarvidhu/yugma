import type { Metadata } from "next";
import { headers } from "next/headers";
import { mazhaReviewSoundtrack } from "@/templates/mazha/content";
import { notFound } from "next/navigation";
import { MazhaSamplePreview } from "@/templates/mazha/MazhaSamplePreview";
import {
  mazhaAudioRequestAllowed,
  mazhaPreviewEnabled,
} from "@/lib/mazha-preview";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mazha — YUGMA development preview",
  description: "A Kerala monsoon wedding invitation by YUGMA.",
  robots: { index: false, follow: false },
};

export default async function MazhaPreview() {
  if (!mazhaPreviewEnabled()) notFound();
  return (
    <MazhaSamplePreview
      gestureSoundtrack={
        mazhaAudioRequestAllowed(await headers())
          ? mazhaReviewSoundtrack.src
          : undefined
      }
    />
  );
}
