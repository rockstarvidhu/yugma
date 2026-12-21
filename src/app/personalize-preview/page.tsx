import type { Metadata } from "next";
import { GuestPreviewScreen } from "@/components/studio/GuestPreviewScreen";

export const metadata: Metadata = {
  title: "Invitation preview",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <GuestPreviewScreen />;
}
