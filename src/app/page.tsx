import { readAccountHeader } from "@/lib/account/store";
import type { Metadata } from "next";
import { Storefront } from "@/components/storefront/Storefront";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "YUGMA - Digital wedding and baptism invitations" },
  description: "Digital invitations for weddings and baptisms.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "YUGMA",
    description: "Digital invitations for weddings and baptisms.",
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
  return <Storefront account={await readAccountHeader()} />;
}
