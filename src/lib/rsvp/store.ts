import "server-only";
import { z } from "zod";
import { canCreatePrivateDraft, createServiceClient } from "@/lib/auth/service";
import type { getServerAuth } from "@/lib/auth/server";
import { stagingPublishingEnabled } from "@/lib/publish/store";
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
    stagingPublishingEnabled() &&
    canCreatePrivateDraft() &&
    Boolean(rsvpOrigin())
  );
}

export async function rsvpAvailable(slug: string) {
  if (!stagingRsvpEnabled()) return false;
  const { data, error } = await createServiceClient().rpc("test_rsvp_is_open", {
    p_slug: slug,
  });
  return !error && data === true;
}

export async function submitRsvp(slug: string, value: RsvpSubmission) {
  const { data, error } = await createServiceClient().rpc("record_test_rsvp", {
    p_slug: slug,
    p_request: value.requestId,
    p_name: value.name,
    p_guests:
      value.attendance.status === "attending" ? value.attendance.guests : 0,
    p_message: value.message || null,
  });
  if (error) throw error;
  return z
    .enum(["saved", "duplicate", "conflict", "closed", "limited"])
    .parse(data);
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
