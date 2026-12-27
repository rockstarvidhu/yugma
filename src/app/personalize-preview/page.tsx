import type { Metadata } from "next";
import { GuestPreviewScreen } from "@/components/studio/GuestPreviewScreen";

export const metadata: Metadata = {
  title: "Invitation preview",
  description:
    "See how your personalised invitation looks on a phone or laptop.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <GuestPreviewScreen />;
}
