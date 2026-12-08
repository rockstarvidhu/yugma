import "server-only";
import { z } from "zod";
import { canCreatePrivateDraft, createServiceClient } from "@/lib/auth/service";
import { draftIdSchema } from "@/lib/drafts/contract";
import {
  focalPositionSchema,
  invitationSchema,
  MAX_GALLERY_IMAGES,
} from "@/lib/invitation-schema";
import { MAX_PHOTO_BYTES } from "@/lib/media/contract";
import { publishingMode } from "@/lib/publish/store";
import { invitationPath, shareSlugSchema } from "@/lib/publish/contract";

const galleryItem = z.object({
  draftId: draftIdSchema,
  assetId: draftIdSchema,
  bytes: z.number().int().min(1).max(MAX_PHOTO_BYTES),
  alt: z.string().trim().min(1).max(240),
  caption: z.string().max(500).optional(),
  focalPosition: focalPositionSchema.optional(),
});
const projection = z.object({
  content: invitationSchema,
  media: z.array(galleryItem).max(MAX_GALLERY_IMAGES),
});

export async function loadNoorPublication(slug: string) {
  const mode = publishingMode();
  if (
    !mode ||
    !canCreatePrivateDraft() ||
    !shareSlugSchema.safeParse(slug).success
  )
    return null;
  const { data, error } = await createServiceClient()
    .rpc("get_noor_public_content", { p_slug: slug, p_mode: mode })
    .maybeSingle();
  if (error) throw error;
  const result = projection.safeParse(data);
  return result.success ? result.data : null;
}
export function noorPhotoPath(slug: string, ordinal: number) {
  return invitationPath(slug) + "/photos/noor-" + ordinal;
}
