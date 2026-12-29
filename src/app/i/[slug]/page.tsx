import { siteMetadataBase } from "@/lib/site-metadata";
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
import { sharingImage } from "@/lib/publish/share-image";
import { weddingCard, ringsImage } from "@/lib/publish/sharing";

export const dynamic = "force-dynamic";
const load = cache(loadPublicInvitation);

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/i/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const invitation = await load(slug);
  if (!invitation) notFound();
  const title = invitation.title;
  const card =
    invitation.registry_key === "baptism"
      ? { title, description: invitationDescription(title) }
      : weddingCard(title);
  const { description } = card;
  const url = invitationPath(slug);
  const selected = await sharingImage(slug, invitation).catch(() => null);
  const revision = (await searchParams)?.v;
  const imagePath = selected ? url + "/share/" + selected.version + ".jpg" : "";
  const image = selected
    ? {
        url: imagePath,
        secureUrl: new URL(imagePath, siteMetadataBase()).href,
        width: 600,
        height: 600,
        type: "image/jpeg",
        alt: title,
      }
    : ringsImage;
  return {
    title,
    description,
    robots: { index: false, follow: false },
    alternates: { canonical: url },
    openGraph: {
      title: card.title,
      description,
      url:
        typeof revision === "string" && /^[1-9]\d{0,9}$/.test(revision)
          ? url + "?v=" + revision
          : url,
      type: "website",
      images: [image],
    },
    twitter: {
      card: "summary",
      title: card.title,
      description,
      images: [image.url],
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
