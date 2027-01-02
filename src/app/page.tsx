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
    title: "YUGMA | Digital Wedding Invitations",
    description:
      "Personalise your invitation with photos and music. Share wedding details and collect RSVPs through one link.",
    type: "website",
    url: "/",
    images: [
      {
        url: "/brand/yugma-icon.png",
        type: "image/png",
        width: 1080,
        height: 1080,
        alt: "YUGMA interlocking rings",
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
  const site = "https://www.yugma.co.in/";
  const identity = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": site + "#organization",
        name: "YUGMA",
        logo: site + "brand/yugma-icon.png",
        url: site,
        description: metadata.description,
      },
      {
        "@type": "WebSite",
        name: "YUGMA",
        alternateName: "YUGMA Digital Wedding Invitations",
        url: site,
        description: metadata.description,
        publisher: { "@id": site + "#organization" },
      },
    ],
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(identity).replace(/</g, "\\u003c"),
        }}
      />
      <Storefront account={await readAccountHeader()} />
    </>
  );
}
