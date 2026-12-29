import type { Invitation, InvitationImage } from "@/lib/invitation-schema";
import { photoRequirements } from "./photo-requirements";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import type {
  PublishedScrapbookPhotos,
  InvitationTemplateProps,
} from "@/templates/types";
export const placeholder = {
  src: "/studio-photo-placeholder.svg",
  alt: "Photo placeholder",
};
// Editor only. Never write placeholder paths into the invitation.
export function previewFrames(
  key: string,
  invitation: Invitation,
  draftId: string,
  pending?: { field: string; source?: { src: string; alt: string } },
): Pick<
  InvitationTemplateProps,
  "publishedGallery" | "publishedCover" | "publishedPhotos"
> {
  const { galleryCount, namedSlots: named } = photoRequirements(
    key,
    invitation,
  );
  // Distinct fragments keep repeated frames separate in templates that deduplicate
  // by source. The browser still loads just one placeholder asset.
  const empty = (slot: string) => ({
    ...placeholder,
    src: placeholder.src + "#" + slot,
  });
  const candidate = pending?.source?.src.startsWith("blob:")
    ? pending.source
    : undefined;
  function privateImage(photo?: InvitationImage) {
    const id = privatePhotoId(photo?.src);
    return id && photo
      ? { ...photo, src: draftMediaPath(draftId, id) }
      : undefined;
  }
  const publishedPhotos: PublishedScrapbookPhotos = {};
  const photos =
    key === "nayanakavya"
      ? invitation.entreNous?.photos
      : invitation.scribbled?.photos;
  for (const slot of named) {
    const photo =
      photos && Object.prototype.hasOwnProperty.call(photos, slot)
        ? (photos as Partial<Record<string, InvitationImage>>)[slot]
        : undefined;
    publishedPhotos[slot] =
      (candidate && pending?.field.endsWith(".photos." + slot)
        ? candidate
        : privateImage(photo)) ?? placeholder;
  }
  if (key === "wedding-issue" && invitation.issueVenue)
    publishedPhotos.issueVenue = privateImage(invitation.issueVenue);
  if (candidate && pending?.field === "issueVenue")
    publishedPhotos.issueVenue = candidate;
  const publishedGallery = Array.from(
    { length: galleryCount },
    (_, position): InvitationImage => ({
      ...empty("gallery-" + position),
      position,
    }),
  );
  invitation.gallery?.forEach((p, i) => {
    const image = privateImage(p);
    const position = p.position ?? i;
    if (image) publishedGallery[position] = { ...image, position };
  });
  if (candidate && pending?.field.startsWith("gallery.")) {
    const position = Number(pending.field.slice(8));
    if (publishedGallery[position])
      publishedGallery[position] = { ...candidate, position };
  }
  return {
    publishedGallery,
    publishedCover:
      candidate && pending?.field === "coverImage"
        ? candidate
        : (privateImage(invitation.coverImage) ?? placeholder),
    publishedPhotos,
  };
}
