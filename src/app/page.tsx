import { readAccountHeader } from "@/lib/account/store";
import type { Metadata } from "next";
import { Storefront } from "@/components/storefront/Storefront";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "YUGMA — Digital wedding invitations" },
  description:
    "Create a digital wedding invitation with your photos, music and event details. Share one link and collect guest RSVPs in YUGMA Studio.",
  verification: {
    google: "zTjEGt58oItmYAbLVWae6GgN6Pjg03nZmciegAmq6Ic",
    other: { "msvalidate.01": "C6723D8864E3D239B24576C76CEF1CB8" },
  },
  alternates: { canonical: "/" },
  openGraph: {
    title: "YUGMA",
    description:
      "Create a digital wedding invitation with your photos, music and event details. Share one link and collect guest RSVPs in YUGMA Studio.",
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
