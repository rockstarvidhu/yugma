import { kalyaniPhotoSlots } from "@/lib/invitation-schema";
import type { Draft } from "@/lib/drafts/contract";
import { privatePhotoReference } from "@/lib/media/contract";
import { preparePhotoPreview } from "@/lib/media/prepare-photo";
import { uploadPrivatePhoto } from "@/lib/media/upload-client";
import { saveStudioDraft } from "@/lib/studio/draft-client";
import type { EncorePhotos } from "@/templates/encore/Encore";

// Only transfer client-selected photos after an authenticated draft exists.
export async function saveGuestPhotos(draft: Draft, photos: EncorePhotos) {
  const data = structuredClone(draft.data);
  const signal = new AbortController().signal;
  for (const slot of ["cover", ...kalyaniPhotoSlots] as const) {
    const photo = photos[slot];
    if (!photo?.src.startsWith("blob:" + window.location.origin + "/"))
      continue;
    const response = await fetch(photo.src);
    if (!response.ok) throw new Error("Photo is no longer available");
    const blob = await response.blob();
    const file = new File([blob], "invitation-photo", { type: blob.type });
    const prepared = await preparePhotoPreview(file, signal);
    URL.revokeObjectURL(prepared.src);
    const asset = await uploadPrivatePhoto(
      draft.id,
      prepared.file,
      signal,
      () => {},
    );
    const image = {
      src: privatePhotoReference(asset),
      alt: photo.alt,
      caption: photo.caption || undefined,
      focalPosition: photo.zoom
        ? { ...(photo.focalPosition ?? { x: 0.5, y: 0.5 }), zoom: photo.zoom }
        : photo.focalPosition,
    };
    if (slot === "cover") data.coverImage = image;
    else {
      data.scribbled ??= {};
      data.scribbled.photos ??= {};
      data.scribbled.photos[slot] = image;
    }
  }
  const result = await saveStudioDraft(draft.id, {
    data,
    expectedVersion: draft.version,
    schemaVersion: draft.schemaVersion,
  });
  if (
    !("draft" in result) ||
    result.draft.id !== draft.id ||
    result.draft.version <= draft.version
  )
    throw new Error("Could not confirm draft photos");
}
