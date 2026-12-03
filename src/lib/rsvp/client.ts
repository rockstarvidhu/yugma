import { rsvpPath, type RsvpSubmission } from "./contract";

/** Rehearsals never call this transport. The API verifies invitation eligibility. */
export function sendInvitationRsvp(slug: string, submission: RsvpSubmission) {
  return fetch(rsvpPath(slug), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(submission),
    signal: AbortSignal.timeout(12000),
  });
}
