import type { Invitation } from "@/lib/invitation-schema";

// Only use fictional parent names on the public demo, never in editable drafts.
export function withDemoFamily(
  invitation: Invitation,
  partnerOne: string,
  partnerTwo: string,
): Invitation {
  return {
    ...invitation,
    weddingStory: { ...invitation.weddingStory, partnerOne, partnerTwo },
  };
}
