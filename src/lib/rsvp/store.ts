import { sharedRsvpDesigns } from "./designs";
import "server-only";
import { z } from "zod";
import { canCreatePrivateDraft, createServiceClient } from "@/lib/auth/service";
import type { getServerAuth } from "@/lib/auth/server";
import { existingPublicationMode, publishingMode } from "@/lib/publish/store";
import { draftIdSchema } from "@/lib/drafts/contract";
import type { RsvpSubmission } from "./contract";

export function rsvpOrigin() {
  const setting = process.env.SITE_URL;
  const url = setting && URL.parse(setting);
  if (!url || url.origin !== setting.replace(/\/$/, "")) return undefined;
  if (
    url.protocol === "https:" ||
    (url.protocol === "http:" &&
      ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname))
  )
    return url.origin;
}

export function stagingRsvpEnabled() {
  return (
    process.env.STAGING_INVITATION_RSVP === "true" &&
    publishingMode() === "test" &&
    canCreatePrivateDraft() &&
    Boolean(rsvpOrigin())
  );
}

export function invitationRsvpMode() {
  if (!canCreatePrivateDraft() || !rsvpOrigin()) return null;
  const mode = existingPublicationMode();
  return mode === "live" || (mode === "test" && stagingRsvpEnabled())
    ? mode
    : null;
}

const rsvpTemplateKeys = [
  ...sharedRsvpDesigns,
  "all-of-us",
  "after-hours",
  "wedding-gazette",
  "under-the-same-sky",
  "wedding-issue",
  "contact-sheet",
  "noor",
  "scribbled-with-love",
  "kalyani",
  "mazha",
  "nayanakavya",
];

export function templateHasOwnerResponses(key: string) {
  return Boolean(invitationRsvpMode() && rsvpTemplateKeys.includes(key));
}

export async function rsvpAvailable(slug: string) {
  const mode = invitationRsvpMode();
  if (!mode) return false;
  const { data, error } = await createServiceClient().rpc(
    "checkout_rsvp_is_open",
    {
      p_slug: slug,
      p_mode: mode,
    },
  );
  return !error && data === true;
}

export async function submitRsvp(slug: string, value: RsvpSubmission) {
  const mode = invitationRsvpMode();
  if (!mode) return "closed";
  const { data, error } = await createServiceClient().rpc(
    "record_checkout_rsvp",
    {
      p_slug: slug,
      p_mode: mode,
      p_request: value.requestId,
      p_name: value.name,
      p_guests:
        value.attendance.status === "attending" ? value.attendance.guests : 0,
      p_message: value.message || null,
    },
  );
  if (error) throw error;
  return z
    .enum(["saved", "duplicate", "conflict", "closed", "limited"])
    .parse(data);
}

export async function rsvpPublicationIds(
  client: NonNullable<Awaited<ReturnType<typeof getServerAuth>>>,
  owner: string,
  publicationIds: string[],
) {
  const mode = invitationRsvpMode();
  if (!mode || !publicationIds.length) return new Set<string>();
  const { data, error } = await client
    .from("invitations")
    .select(
      "id,template:templates!invitations_template_id_fkey!inner(registry_key)",
    )
    .eq("owner_id", owner)
    .eq("status", "published")
    .in("template.registry_key", rsvpTemplateKeys)
    .in("id", publicationIds);
  if (error) throw error;
  return new Set((data ?? []).map(({ id }) => draftIdSchema.parse(id)));
}

const row = z.object({
  guest_name: z.string(),
  guest_count: z.number().int().min(0).max(4),
  message: z.string().nullable(),
  created_at: z.string(),
});
export async function listRsvps(
  client: NonNullable<Awaited<ReturnType<typeof getServerAuth>>>,
  id: string,
  owner: string,
) {
  const { data, error } = await client
    .from("invitation_test_rsvps")
    .select("guest_name,guest_count,message,created_at")
    .eq("invitation_id", id)
    .eq("owner_id", owner)
    .order("created_at", { ascending: false })
    .limit(301);
  if (error) throw error;
  return row.array().parse(data);
}

export async function responseTotals(
  client: NonNullable<Awaited<ReturnType<typeof getServerAuth>>>,
  id: string,
  owner: string,
) {
  const { data, error } = await client
    .from("invitation_test_rsvps")
    .select("guest_count")
    .eq("invitation_id", id)
    .eq("owner_id", owner)
    .limit(301);
  if (error || !data) throw error ?? new Error("Responses unavailable");
  const counts = z
    .array(z.object({ guest_count: row.shape.guest_count }))
    .parse(data);
  return {
    replies: counts.length,
    guests: counts.reduce((sum, r) => sum + r.guest_count, 0),
    declined: counts.filter((r) => r.guest_count === 0).length,
  };
}
