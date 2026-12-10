import type { Metadata } from "next";
import { Storefront } from "@/components/storefront/Storefront";

import { readCheckoutPrices } from "@/lib/checkout/catalogue";
import { checkoutMode } from "@/lib/checkout/mode";
import { readDraftTemplateKeys } from "@/lib/drafts/eligibility";
import { getStudioUser } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "YUGMA — Digital wedding invitations" },
  description: "Digital wedding invitations for the story only you can tell.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "YUGMA",
    description: "Digital wedding invitations for the story only you can tell.",
    type: "website",
    url: "/",
    images: [
      {
        url: "/brand/yugma-og-brand.png",
        width: 1200,
        height: 630,
        alt: "YUGMA — thoughtfully crafted digital invitations",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "YUGMA",
    images: ["/brand/yugma-og-brand.png"],
  },
};

export default async function Home() {
  const [prices, drafts, user] = await Promise.all([
    readCheckoutPrices().catch(() => ({})),
    readDraftTemplateKeys().catch(() => []),
    getStudioUser().catch(() => null),
  ]);
  return (
    <Storefront
      prices={prices}
      drafts={drafts}
      signedIn={Boolean(user)}
      test={checkoutMode() === "test"}
      supportEmail={process.env.STOREFRONT_SUPPORT_EMAIL}
    />
  );
}
