import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { InvitationRenderer } from "@/invitations/renderer/InvitationRenderer";
import { invitationDescription, invitationPath } from "@/lib/publish/contract";
import { loadTestScrapbook, scrapbookPhotoPath } from "@/lib/publish-scrapbook";
import { loadNoorPublication, noorPhotoPath } from "@/lib/publish-noor";
import { invitationSchema } from "@/lib/invitation-schema";
import type { PublishedScrapbookPhotos } from "@/templates/types";
import { rsvpAvailable } from "@/lib/rsvp/store";
import { loadPublicInvitation } from "@/lib/publish/store";
import { brandSocialImage } from "@/lib/site-metadata";

export const dynamic = "force-dynamic";
const load = cache(loadPublicInvitation);

export async function generateMetadata({
  params,
}: PageProps<"/i/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const invitation = await load(slug);
  if (!invitation) notFound();
  const title = invitation.title;
  const description = invitationDescription(title);
  const url = invitationPath(slug);
  return {
    title,
    description,
    robots: { index: false, follow: false },
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      images: [brandSocialImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [brandSocialImage.url],
    },
  };
}

export default async function InvitationPage({
  params,
}: PageProps<"/i/[slug]">) {
  const { slug } = await params;
  const invitation = await load(slug);
  if (!invitation) notFound();
  const publishedCover = invitation.cover
    ? { ...invitation.cover, src: `${invitationPath(slug)}/cover` }
    : undefined;
  const isScrapbook = invitation.registry_key === "scribbled-with-love";
  const scrapbook = isScrapbook ? await loadTestScrapbook(slug) : null;
  if (isScrapbook && !scrapbook) notFound();
  const isNoor = invitation.registry_key === "noor";
  const noor = isNoor ? await loadNoorPublication(slug) : null;
  if (isNoor && !noor) notFound();
  const content = invitationSchema.safeParse({
    ...invitation.data,
    ...scrapbook?.content,
    ...noor?.content,
  });
  if (!content.success) notFound();
  const liveRsvp =
    (isScrapbook || isNoor) && (await rsvpAvailable(slug).catch(() => false));
  const invitationData =
    isNoor && !liveRsvp ? { ...content.data, rsvp: undefined } : content.data;
  const photos: PublishedScrapbookPhotos = {};
  for (const item of scrapbook?.media ?? []) {
    const { slot, alt, focalPosition, caption } = item;
    photos[slot] = {
      src: scrapbookPhotoPath(slug, slot),
      alt,
      focalPosition,
      caption,
    };
  }
  return (
    <InvitationRenderer
      existingInvitation
      templateId={invitation.registry_key}
      invitation={invitationData}
      publishedCover={publishedCover}
      publishedPhotos={photos}
      publishedGallery={noor?.media.map(
        ({ alt, caption, focalPosition }, ordinal) => ({
          src: noorPhotoPath(slug, ordinal),
          alt,
          caption,
          focalPosition,
        }),
      )}
      liveRsvpSlug={liveRsvp ? slug : undefined}
    />
  );
}
