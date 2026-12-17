import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  catalogueItems,
  personaliseHref,
} from "@/components/storefront/v4-catalogue";
import { getStudioUser } from "@/lib/auth/server";
import { readDraftTemplateKeys } from "@/lib/drafts/eligibility";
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

  const [drafts, user] = await Promise.all([
    readDraftTemplateKeys().catch(() => []),
    getStudioUser().catch(() => null),
  ]);
  const [item] = catalogueItems([listing], {}, drafts);

  return (
    <DevicePreview
      name={listing.name}
      editHref={personaliseHref(item, Boolean(user))}
      invitationUrl={`${listing.demoUrl}?view=full`}
    />
  );
}
