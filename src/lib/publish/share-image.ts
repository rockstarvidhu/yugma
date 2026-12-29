import "server-only";
import { createHash } from "node:crypto";
import { createServiceClient } from "@/lib/auth/service";
import { choosePhoto } from "./sharing";
import type { loadPublicInvitation } from "./store";
import type { FocalPosition } from "@/lib/invitation-schema";

type Published = NonNullable<Awaited<ReturnType<typeof loadPublicInvitation>>>;
type File = {
  slot: string;
  assetId: string;
  draftId: string;
  bytes: number;
  focalPosition?: FocalPosition;
};

export async function sharingImage(slug: string, invitation: Published) {
  const files: File[] = invitation.media.filter((p) => p.slot !== "issueVenue");
  if ("coverFile" in invitation && invitation.coverFile)
    files.unshift(invitation.coverFile);
  if (!files.length) return null;
  // Read only the selection. A stored ID can never grant access to an unpublished file.
  const { data, error } = await createServiceClient()
    .from("invitations")
    .select("choice:data->>sharingPhoto")
    .eq("id", files[0].draftId)
    .eq("share_slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error || !data) return null;
  const photo = choosePhoto(files, data.choice);
  if (!photo) return null;
  const version = createHash("sha256")
    .update(JSON.stringify(["v2", slug, photo.assetId, photo.focalPosition]))
    .digest("hex")
    .slice(0, 16);
  return { photo, version };
}
