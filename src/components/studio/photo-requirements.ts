import { BAPTISM_ID, BAPTISM_ALBUM_LIMIT } from "@/templates/baptism/content";
import {
  TERRACE_DRAFT_PHOTO_SLOTS,
  THE_TERRACE_ID,
} from "@/templates/the-terrace/content";
import {
  MAZHA_ID,
  MAZHA_STUDIO_GALLERY_LIMIT,
} from "@/templates/mazha/content";
import { NAYANAKAVYA_ID } from "@/templates/entre-nous/content";
import {
  VELVET_SLOTS,
  VOW_IN_VELVET_ID,
} from "@/templates/vow-in-velvet/content";
import {
  entreNousPhotoSlots,
  scribbledPhotoSlots,
  kalyaniPhotoSlots,
  type InvitationDraft,
} from "@/lib/invitation-schema";
import {
  TEMPLE_ALBUM_LIMIT,
  TEMPLE_PORTRAITS,
  TEMPLE_ID,
} from "@/templates/temple-vows/content";
import {
  photoSection,
  photoPlan,
  placed,
  type Placement,
} from "./photo-layout";
const emptySlots = [] as const;
export function photoRequirements(
  key: string,
  draft: InvitationDraft,
  available = true,
) {
  const kalyani = key === "kalyani";
  const scrapbook = kalyani || key === "scribbled-with-love";
  const terrace = key === THE_TERRACE_ID;
  const velvet = key === VOW_IN_VELVET_ID;
  const baptism = key === BAPTISM_ID;
  const entreNous = key === NAYANAKAVYA_ID;
  const temple = key === TEMPLE_ID;
  const issue = key === "wedding-issue";
  const sheet = issue || key === "contact-sheet";
  const road = key === "the-long-way";
  const sky = key === "under-the-same-sky";
  const hours = key === "after-hours";
  const gazette = key === "wedding-gazette";
  const album = gazette || hours || sky || sheet || key === "all-of-us";
  const noor = key === "noor";
  const mazha = key === MAZHA_ID;
  const story = mazha && draft.mazha?.edition === "backwaters";
  const galleryTitle = photoSection(key, mazha && !story);
  const plan = photoPlan(
    key,
    draft.events?.map((e) => e.title || "Ceremony"),
  );
  const coverPanel =
    (mazha && !story) || noor
      ? "venue"
      : story || road || temple || kalyani
        ? "photos"
        : album
          ? plan[0].panel
          : "couple";
  const galleryPlan: Placement[] =
    baptism || (mazha && !story) || temple
      ? Array.from(
          {
            length: baptism
              ? BAPTISM_ALBUM_LIMIT
              : temple
                ? TEMPLE_ALBUM_LIMIT
                : MAZHA_STUDIO_GALLERY_LIMIT,
          },
          (_, i) => ({ label: "Gallery photo " + (i + 1), panel: "photos" }),
        )
      : noor
        ? plan.slice(0, 4)
        : road || story || album
          ? plan.slice(1)
          : [];
  if (temple)
    TEMPLE_PORTRAITS.forEach((position, i) => {
      galleryPlan[position] = {
        label: (i ? "Second" : "First") + " partner portrait",
        panel: "photos",
        optionalPortrait: true,
      };
    });
  const gallery = placed(draft.gallery);
  // Keep older drafts with additional album photographs editable.
  for (const { position } of gallery) {
    if (
      !galleryPlan[position] ||
      (galleryPlan[position].event ?? -1) >= (draft.events?.length ?? 0)
    ) {
      galleryPlan[position] = {
        panel: galleryTitle ? "photos" : "content",
        label: "Additional photo " + (position + 1),
      };
    }
  }
  const photoSlots = kalyani
    ? kalyaniPhotoSlots
    : scrapbook
      ? scribbledPhotoSlots
      : terrace
        ? TERRACE_DRAFT_PHOTO_SLOTS
        : velvet
          ? VELVET_SLOTS
          : emptySlots;

  const requirePhotos =
    available &&
    !baptism &&
    (album ||
      mazha ||
      road ||
      noor ||
      temple ||
      terrace ||
      velvet ||
      scrapbook ||
      entreNous);
  const requiredCover =
    requirePhotos && !entreNous && !velvet && coverPanel !== "venue";
  const requiredGallery = (slot: Placement) =>
    requirePhotos &&
    slot.panel !== "venue" &&
    !slot.optionalPortrait &&
    !slot.retired &&
    (slot.event === undefined || slot.event < (draft.events?.length ?? 0));
  const galleryCount = galleryPlan.length;
  const namedSlots = entreNous ? entreNousPhotoSlots : photoSlots;
  const requiredNamed = (slot: string) =>
    requirePhotos &&
    !(velvet && (slot === "storyPortrait" || slot === "storyDetail"));
  function missingPhotos() {
    const missing: string[] = [];
    if (!requirePhotos) return missing;
    if (requiredCover && !draft.coverImage?.src) missing.push("coverImage");
    galleryPlan.forEach((slot, i) => {
      if (
        requiredGallery(slot) &&
        !gallery.some((p) => p.position === i && p.src)
      )
        missing.push("gallery." + i);
    });
    if (entreNous)
      for (const slot of entreNousPhotoSlots) {
        if (!draft.entreNous?.photos?.[slot]?.src)
          missing.push("entreNous.photos." + slot);
      }
    for (const slot of photoSlots)
      if (requiredNamed(slot) && !draft.scribbled?.photos?.[slot]?.src)
        missing.push("scribbled.photos." + slot);
    return missing;
  }
  return {
    requirePhotos,
    requiredCover,
    requiredGallery,
    requiredNamed,
    missingPhotos,
    plan,
    coverPanel,
    galleryPlan,
    gallery,
    galleryCount,
    photoSlots,
    namedSlots,
    galleryTitle,
  };
}
