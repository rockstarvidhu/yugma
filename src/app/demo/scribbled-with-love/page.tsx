import type { Metadata } from "next";
import { localInvitationAudioEnabled } from "@/lib/local-invitation-audio";
import { ScribbledDemo } from "@/templates/scribbled-with-love/ScribbledDemo";

export const metadata: Metadata = {
  title: "Scribbled With Love demo",
  description: "A handwritten wedding invitation sample on warm paper.",
  robots: { index: false, follow: false },
};

export default async function ScribbledWithLoveDemoPage({
  searchParams,
}: PageProps<"/demo/scribbled-with-love">) {
  return (
    <ScribbledDemo
      startEditing={(await searchParams).personalize === "1"}
      localSoundtrack={await localInvitationAudioEnabled()}
    />
  );
}
