import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { templateRegistry } from "@/templates/registry";
import { DevicePreview } from "./DevicePreview";

function findDemo(slug: string) {
  return templateRegistry
    .list()
    .find(({ listing }) => listing?.demoUrl === `/demo/${slug}`)?.listing;
}

export async function generateMetadata({
  params,
}: PageProps<"/demo/[slug]/devices">): Promise<Metadata> {
  const listing = findDemo((await params).slug);
  if (!listing) notFound();

  return {
    title: `${listing.name} live demo`,
    description: listing.description,
    robots: { index: false, follow: false },
  };
}

export default async function DeviceDemoPage({
  params,
}: PageProps<"/demo/[slug]/devices">) {
  const listing = findDemo((await params).slug);
  if (!listing) notFound();

  return (
    <DevicePreview
      name={listing.name}
      invitationUrl={`${listing.demoUrl}?view=full`}
    />
  );
}
