import type { InvitationDraft, InvitationImage } from "@/lib/invitation-schema";
import { privatePhotoId } from "@/lib/media/contract";

export function weddingCard(title: string) {
  return {
    title: title + " Wedding Invitation",
    description:
      "Join us in celebrating the wedding of " +
      title +
      ". View the invitation and event details.",
  };
}

export function choosePhoto<T extends { assetId: string; slot: string }>(
  photos: T[],
  choice?: string | null,
) {
  const selected = photos.find((p) => p.assetId === choice);
  if (selected) return selected;
  // Prefer a couple portrait over individual, childhood or detail shots.
  for (const slot of [
    "cover",
    "galleryTogether",
    "storyPortrait",
    "galleryPortrait",
  ]) {
    const photo = photos.find((p) => p.slot === slot);
    if (photo) return photo;
  }
  return (
    photos.find((p) => /^(gallery|noor)-\d+$/.test(p.slot)) ??
    photos.find(
      (p) => !p.slot.startsWith("childhood") && !p.slot.endsWith("Eyes"),
    )
  );
}

export function sharingOptions(draft: InvitationDraft) {
  const options: {
    slot: string;
    assetId: string;
    photo: InvitationImage;
    label: string;
  }[] = [];
  function add(slot: string, photo?: InvitationImage, label?: string) {
    const assetId = privatePhotoId(photo?.src);
    if (!assetId || !photo || options.some((p) => p.assetId === assetId))
      return;
    const name = slot.replace(/([A-Z])/g, " $1").toLowerCase();
    options.push({
      slot,
      assetId,
      photo,
      label: label ?? name[0].toUpperCase() + name.slice(1),
    });
  }
  add("cover", draft.coverImage, "Cover photo");
  draft.gallery?.forEach((p, i) =>
    add("gallery-" + i, p, "Gallery photo " + ((p.position ?? i) + 1)),
  );
  for (const group of [draft.scribbled?.photos, draft.entreNous?.photos]) {
    for (const [slot, photo] of Object.entries(group ?? {})) add(slot, photo);
  }
  return options;
}

export const ringsImage = {
  url: "/invitations/scribbled-with-love/v3/events/wedding-rings.png",
  width: 306,
  height: 255,
  alt: "Wedding rings",
};
