import type { Metadata } from "next";
import { headers } from "next/headers";
import { mazhaReviewSoundtrack } from "@/templates/mazha/content";
import { notFound } from "next/navigation";
import { MazhaInvitation } from "@/templates/mazha/MazhaInvitation";
import { mazhaSample, mazhaSamplePhotos } from "@/templates/mazha/sample";
import {
  mazhaAudioRequestAllowed,
  mazhaPreviewEnabled,
} from "@/lib/mazha-preview";
import { DemoWatermark } from "@/components/preview/DemoWatermark";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mazha — YUGMA development preview",
  description: "A Kerala monsoon wedding invitation by YUGMA.",
  robots: { index: false, follow: false },
};

export default async function MazhaPreview() {
  if (!mazhaPreviewEnabled()) notFound();
  return (
    <div className="mazha-demo-surface">
      <DemoWatermark mode="sample" />
      <MazhaInvitation
        invitation={mazhaSample}
        demoPhotos={mazhaSamplePhotos}
        gestureSoundtrack={
          mazhaAudioRequestAllowed(await headers())
            ? mazhaReviewSoundtrack.src
            : undefined
        }
      />
    </div>
  );
}
