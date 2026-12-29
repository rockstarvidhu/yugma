import {
  invitationDraftSchema,
  type InvitationDraft,
} from "@/lib/invitation-schema";

// Arrays and event-dependent photo positions must stay together. Never merge
// individual indices when a different tab might have reordered ceremonies.
export function reconcileDraft(
  base: InvitationDraft,
  local: InvitationDraft,
  remote: InvitationDraft,
) {
  const groups = [
    "events",
    "gallery",
    "sharingPhoto",
    "coverImage",
    "scribbled",
    "entreNous",
    "issueVenue",
    "showVenueImage",
    "temple",
    "timeZone",
  ];
  const keys = Array.from(
    new Set([
      ...Object.keys(base),
      ...Object.keys(local),
      ...Object.keys(remote),
    ]),
  );
  const units = [
    groups,
    ...keys.filter((key) => !groups.includes(key)).map((key) => [key]),
  ];
  const merged: Record<string, unknown> = { ...local };
  for (const unit of units) {
    const value = (draft: InvitationDraft) =>
      JSON.stringify(unit.map((key) => draft[key as keyof InvitationDraft]));
    if (value(remote) === value(base) || value(remote) === value(local))
      continue;
    if (value(local) !== value(base)) return;
    for (const key of unit) {
      if (Object.hasOwn(remote, key))
        merged[key] = remote[key as keyof InvitationDraft];
      else delete merged[key];
    }
  }
  const result = invitationDraftSchema.safeParse(merged);
  if (result.success) return result.data;
}
