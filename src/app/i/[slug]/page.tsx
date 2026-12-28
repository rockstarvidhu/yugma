import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { InvitationRenderer } from "@/invitations/renderer/InvitationRenderer";
import {
  invitationDescription,
  invitationPath,
  shareSlugSchema,
} from "@/lib/publish/contract";
import type { InvitationImage } from "@/lib/invitation-schema";
import type { PublishedScrapbookPhotos } from "@/templates/types";
import {
  invitationRsvpMode,
  rsvpAvailable,
  templateHasOwnerResponses,
} from "@/lib/rsvp/store";
import { guestPhotoPath, loadPublicInvitation } from "@/lib/publish/store";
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
  if (!shareSlugSchema.safeParse(slug).success) notFound();
  // Both RPCs independently enforce guest access. Never render an RSVP
  // until publication and template eligibility have also been checked.
  const [invitation, acceptingReplies] = await Promise.all([
    load(slug),
    rsvpAvailable(slug).catch(() => false),
  ]);
  if (!invitation) notFound();
  const publishedCover = invitation.cover
    ? { ...invitation.cover, src: `${invitationPath(slug)}/cover` }
    : undefined;
  const liveRsvp =
    templateHasOwnerResponses(invitation.registry_key) && acceptingReplies;
  const photos: PublishedScrapbookPhotos = {};
  const gallery: InvitationImage[] = [];
  for (const {
    slot,
    alt,
    focalPosition,
    caption,
    position,
  } of invitation.media) {
    const photo = {
      src: guestPhotoPath(slug, slot),
      alt,
      focalPosition,
      ...(position === undefined ? {} : { position }),
      caption,
    };
    if (slot.startsWith("noor-") || slot.startsWith("gallery-"))
      gallery.push(photo);
    else photos[slot as keyof PublishedScrapbookPhotos] = photo;
  }
  return (
    <InvitationRenderer
      guestSlug={slug}
      existingInvitation
      templateId={invitation.registry_key}
      invitation={{
        ...invitation.data,
        rsvp: liveRsvp ? { enabled: true } : undefined,
      }}
      publishedCover={publishedCover}
      publishedPhotos={photos}
      publishedGallery={gallery}
      liveRsvpSlug={liveRsvp ? slug : undefined}
      productionRsvp={liveRsvp && invitationRsvpMode() === "live"}
    />
  );
}
