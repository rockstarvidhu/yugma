import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MazhaInvitation } from "@/templates/mazha/MazhaInvitation";
import { coupleSchema } from "@/lib/invitation-schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mazha — YUGMA development preview",
  description: "A Kerala monsoon wedding invitation by YUGMA.",
  robots: { index: false, follow: false },
};

const couple = coupleSchema.parse({ partnerOne: "Anand", partnerTwo: "Meera" });

export default function MazhaPreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    (process.env.YUGMA_MAZHA_PREVIEW !== "1" || process.env.VERCEL)
  ) {
    notFound();
  }
  return <MazhaInvitation couple={couple} />;
}
