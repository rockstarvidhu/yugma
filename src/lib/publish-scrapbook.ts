import "server-only";
import { z } from "zod";
import { canCreatePrivateDraft, createServiceClient } from "@/lib/auth/service";
import { draftIdSchema } from "@/lib/drafts/contract";
import {
  focalPositionSchema,
  invitationSchema,
  scribbledPhotoSlots,
} from "@/lib/invitation-schema";
import { shareSlugSchema, invitationPath } from "@/lib/publish/contract";
import { publishingMode } from "@/lib/publish/store";
import { MAX_PHOTO_BYTES } from "@/lib/media/contract";

export const scrapbookSlot = z.enum(scribbledPhotoSlots);
const projection = z.object({
  content: z.object({
    scribbled: invitationSchema.shape.scribbled,
    events: invitationSchema.shape.events,
  }),
  media: z
    .array(
      z.object({
        slot: scrapbookSlot,
        draftId: draftIdSchema,
        assetId: draftIdSchema,
        bytes: z.number().int().positive().max(MAX_PHOTO_BYTES),
        alt: z.string().trim().min(1).max(240),
        caption: z.string().max(500).optional(),
        focalPosition: focalPositionSchema.optional(),
      }),
    )
    .max(scribbledPhotoSlots.length),
});

export async function loadTestScrapbook(slug: string) {
  if (
    publishingMode() !== "test" ||
    !canCreatePrivateDraft() ||
    !shareSlugSchema.safeParse(slug).success
  )
    return null;
  const { data, error } = await createServiceClient()
    .rpc("get_test_scrapbook", { p_slug: slug })
    .maybeSingle();
  if (error) throw error;
  const parsed = projection.safeParse(data);
  return parsed.success ? parsed.data : null;
}

export function scrapbookPhotoPath(
  slug: string,
  slot: z.output<typeof scrapbookSlot>,
) {
  return invitationPath(slug) + "/photos/" + slot;
}
