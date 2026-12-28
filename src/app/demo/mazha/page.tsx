import type { Metadata } from "next";
import { guestTracks } from "@/templates/guest-tracks";
import { MazhaSamplePreview } from "@/templates/mazha/MazhaSamplePreview";

export const metadata: Metadata = {
  title: "Mazha wedding invitation demo",
  description: "An illustrated Kerala monsoon wedding invitation by YUGMA.",
  robots: { index: false, follow: false },
};

export default function MazhaDemoPage() {
  return <MazhaSamplePreview gestureSoundtrack={guestTracks.mazha} />;
}
