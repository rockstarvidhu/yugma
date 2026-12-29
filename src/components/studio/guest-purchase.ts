import {
  kalyaniPhotoSlots,
  type InvitationImage,
} from "@/lib/invitation-schema";
import type { Draft } from "@/lib/drafts/contract";
import { privatePhotoReference } from "@/lib/media/contract";
import { preparePhotoPreview } from "@/lib/media/prepare-photo";
import { uploadPrivatePhoto } from "@/lib/media/upload-client";
import { sendMusic } from "./StudioMusic";
import { saveStudioDraft } from "@/lib/studio/draft-client";
import type { EncorePhotos } from "@/templates/encore/Encore";

// Only transfer client-selected photos after an authenticated draft exists.
export async function saveGuestPhotos(
  draft: Draft,
  photos: EncorePhotos,
  music?: File,
  album?: Record<number, { file: File; image: InvitationImage }>,
) {
  const data = structuredClone(draft.data);
  const signal = new AbortController().signal;
  async function upload(file: File) {
    const prepared = await preparePhotoPreview(file, signal);
    URL.revokeObjectURL(prepared.src);
    const asset = await uploadPrivatePhoto(
      draft.id,
      prepared.file,
      signal,
      () => {},
    );
    return privatePhotoReference(asset);
  }
  for (const [slot, { file, image }] of Object.entries(album ?? {})) {
    const index = Number(slot);
    const saved = { ...image, src: await upload(file) };
    const noor = draft.templateKey === "noor";
    if (draft.templateKey === "wedding-issue" && index === 20) {
      data.issueVenue = saved;
      data.showVenueImage = true;
    } else if (index === (noor ? 4 : 0)) data.coverImage = saved;
    else {
      data.gallery ??= [];
      data.gallery.push({ ...saved, position: noor ? index : index - 1 });
    }
  }
  for (const slot of ["cover", ...kalyaniPhotoSlots] as const) {
    const photo = photos[slot];
    if (!photo?.src.startsWith("blob:" + window.location.origin + "/"))
      continue;
    const response = await fetch(photo.src);
    if (!response.ok) throw new Error("Photo is no longer available");
    const blob = await response.blob();
    const file = new File([blob], "invitation-photo", { type: blob.type });
    const image = {
      src: await upload(file),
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
  if (music) {
    const uploaded = await sendMusic(draft.id, music);
    if (!uploaded.uploadId) throw new Error("Could not save music");
    data.music = {
      enabled: true,
      useUpload: true,
      uploadId: uploaded.uploadId,
    };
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
