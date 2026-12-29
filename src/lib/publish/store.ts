import "server-only";
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getSupabaseConfig } from "@/lib/auth/client";
import type { getServerAuth } from "@/lib/auth/server";
import { createServiceClient } from "@/lib/auth/service";
import { checkoutMode } from "@/lib/checkout/mode";
import { DRAFT_SCHEMA_VERSION, draftIdSchema } from "@/lib/drafts/contract";
import {
  entreNousPhotoSlots,
  focalPositionSchema,
  invitationSchema,
  MAX_GALLERY_IMAGES,
  kalyaniPhotoSlots,
} from "@/lib/invitation-schema";
import { MAX_PHOTO_BYTES } from "@/lib/media/contract";
import { isRetiredTemplate } from "@/lib/template-lifecycle";
import { isStorefrontTemplate } from "@/lib/storefront-catalogue";
import {
  invitationPath,
  invitationTitle,
  publicationTitleSchema,
  shareSlugSchema,
  type publishRequestSchema,
} from "./contract";

type Reader = {
  client: NonNullable<Awaited<ReturnType<typeof getServerAuth>>>;
  ownerId: string;
};

export function stagingPublishingEnabled() {
  return process.env.STAGING_INVITATION_PUBLISHING === "true";
}

export function publishingMode() {
  const mode = checkoutMode();
  return mode === "live" || (mode === "test" && stagingPublishingEnabled())
    ? mode
    : null;
}

// Existing paid guest links remain available while new orders and publishing are paused.
// Database functions still enforce entitlement, expiry and the publication's payment mode.
export function existingPublicationMode() {
  const mode = publishingMode();
  if (mode) return mode;
  return process.env.VERCEL_ENV === "production" &&
    process.env.SITE_URL === "https://www.yugma.co.in" &&
    process.env.SUPABASE_URL === "https://dmdmbypjaxbrmjtamogs.supabase.co" &&
    process.env.YUGMA_PAYMENT_MODE === "disabled" &&
    process.env.YUGMA_ENABLE_LIVE_CHECKOUT === "false" &&
    !stagingPublishingEnabled() &&
    process.env.CHECKOUT_STAGING_POLICIES !== "true"
    ? "live"
    : null;
}

export function suggestSlug(title: string) {
  const prefix = title
    .normalize("NFKD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 55)
    .replace(/-+$/, "");
  return `${prefix || "invitation"}-${randomBytes(6).toString("hex")}`;
}

const ownerPublication = z.object({
  id: draftIdSchema,
  share_slug: shareSlugSchema,
  test_publication_title: publicationTitleSchema,
});

function ownedPublications(
  ownerId: string,
  mode: "test" | "live",
  id?: string,
) {
  return createServiceClient().rpc("list_checkout_publications", {
    p_owner: ownerId,
    p_mode: mode,
    p_id: id ?? null,
  });
}

export async function loadOwnerPublication(reader: Reader, id: string) {
  const mode = existingPublicationMode();
  if (!mode) return null;
  const { data, error } = await ownedPublications(
    reader.ownerId,
    mode,
    id,
  ).maybeSingle();
  if (error) throw error;
  return data ? ownerPublication.parse(data) : null;
}

export async function listOwnerPublications(reader: Reader) {
  const mode = existingPublicationMode();
  if (!mode) return [];
  const { data, error } = await ownedPublications(reader.ownerId, mode);
  if (error) throw error;
  return ownerPublication.array().parse(data);
}

export async function publishTestInvitation(
  ownerId: string,
  id: string,
  input: z.output<typeof publishRequestSchema>,
) {
  const mode = publishingMode();
  if (!mode) return "missing";
  const { data, error } = await createServiceClient().rpc(
    "publish_checkout_invitation",
    {
      p_owner: ownerId,
      p_id: id,
      p_version: input.expectedVersion,
      p_title: input.title,
      p_slug: input.slug,
      p_mode: mode,
    },
  );
  if (error) throw error;
  return z
    .enum([
      "published",
      "missing",
      "unpaid",
      "invalid",
      "invalid_media",
      "stale",
      "slug_taken",
    ])
    .parse(data);
}

const publicRow = z.object({
  registry_key: z.string(),
  schema_version: z.literal(DRAFT_SCHEMA_VERSION),
  data: invitationSchema,
});
const testPublicRow = publicRow.extend({
  data: z.unknown(),
  title: publicationTitleSchema,
  cover_draft_id: draftIdSchema.nullable(),
  cover_asset_id: draftIdSchema.nullable(),
  cover_size: z.number().int().min(1).max(MAX_PHOTO_BYTES).nullable(),
  cover: z
    .object({
      alt: z.string().min(1).max(240),
      focalPosition: focalPositionSchema.optional(),
    })
    .nullable(),
});

export async function loadTestPublication(slug: string) {
  const mode = existingPublicationMode();
  if (!mode || !shareSlugSchema.safeParse(slug).success) return null;
  const { data, error } = await createServiceClient()
    .rpc("get_checkout_publication", { p_slug: slug, p_mode: mode })
    .maybeSingle();
  if (error) throw error;
  const parsed = testPublicRow.safeParse(data);
  return parsed.success &&
    (isStorefrontTemplate(parsed.data.registry_key) ||
      isRetiredTemplate(parsed.data.registry_key))
    ? parsed.data
    : null;
}

const namedPhotoSlot = z.enum([
  "issueVenue",
  ...kalyaniPhotoSlots,
  ...entreNousPhotoSlots,
]);
const galleryPhotoSlot = z.string().regex(/^(gallery|noor)-(0|[1-9][0-9]?)$/);

const guestContentRow = z.object({
  content: invitationSchema,
  media: z
    .array(
      z.object({
        slot: z.union([namedPhotoSlot, galleryPhotoSlot]),
        draftId: draftIdSchema,
        assetId: draftIdSchema,
        bytes: z.number().int().min(1).max(MAX_PHOTO_BYTES),
        alt: z.string().trim().min(1).max(240),
        position: z
          .number()
          .int()
          .min(0)
          .max(MAX_GALLERY_IMAGES - 1)
          .optional(),
        caption: z.string().max(500).optional(),
        focalPosition: focalPositionSchema.optional(),
      }),
    )
    .max(MAX_GALLERY_IMAGES),
});

export async function loadCheckoutGuestContent(slug: string) {
  const mode = existingPublicationMode();
  if (!mode || !shareSlugSchema.safeParse(slug).success) return null;
  const { data, error } = await createServiceClient()
    .rpc("get_checkout_guest_content", { p_slug: slug, p_mode: mode })
    .maybeSingle();
  if (error) throw error;
  const parsed = guestContentRow.safeParse(data);
  return parsed.success ? parsed.data : null;
}

export function guestPhotoPath(slug: string, slot: string) {
  return `${invitationPath(slug)}/photos/${slot}`;
}

export async function loadPublicInvitation(slug: string) {
  if (!shareSlugSchema.safeParse(slug).success) return null;
  // Both reads independently verify the same guest link and entitlement.
  const [test, guest] = await Promise.all([
    loadTestPublication(slug),
    loadCheckoutGuestContent(slug).catch(() => null),
  ]);
  if (test) {
    const { registry_key, title, data, cover } = test;
    if (isStorefrontTemplate(registry_key)) {
      return guest
        ? {
            registry_key,
            title,
            data: guest.content,
            cover,
            media: guest.media,
            coverFile:
              test.cover &&
              test.cover_asset_id &&
              test.cover_draft_id &&
              test.cover_size
                ? {
                    slot: "cover",
                    assetId: test.cover_asset_id,
                    draftId: test.cover_draft_id,
                    bytes: test.cover_size,
                    focalPosition: test.cover.focalPosition,
                  }
                : null,
          }
        : null;
    }
    const legacy = invitationSchema.safeParse(data);
    return legacy.success
      ? { registry_key, title, data: legacy.data, cover, media: [] }
      : null;
  }

  const config = getSupabaseConfig();
  if (!config) return null;
  const client = createClient(config.url, config.key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  });
  const { data, error } = await client
    .rpc("get_published_invitation", { p_slug: slug })
    .maybeSingle();
  if (error) throw error;
  const parsed = publicRow.safeParse(data);
  if (!parsed.success || !isRetiredTemplate(parsed.data.registry_key))
    return null;
  return {
    ...parsed.data,
    title: invitationTitle(parsed.data.data.couple),
    cover: null,
    media: [],
  };
}
