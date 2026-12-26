import { getVerifiedSession } from "@/lib/auth/server";
import { draftIdSchema } from "@/lib/drafts/contract";
import { loadOwnedPublishedInvitation } from "@/lib/drafts/store";
import { loadOwnerPublication } from "@/lib/publish/store";
import { responsesCsv } from "@/lib/rsvp/export";
import {
  invitationRsvpMode,
  listRsvps,
  templateHasOwnerResponses,
} from "@/lib/rsvp/store";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/studio/[id]/rsvp/export">,
) {
  const { id } = await params;
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (!draftIdSchema.safeParse(id).success || !invitationRsvpMode())
    return new Response(null, { status: 404, headers });
  try {
    const session = await getVerifiedSession();
    if (!session) return new Response(null, { status: 401, headers });
    const [draft, publication] = await Promise.all([
      loadOwnedPublishedInvitation(session, id),
      loadOwnerPublication(session, id),
    ]);
    if (!draft || !publication || !templateHasOwnerResponses(draft.templateKey))
      return new Response(null, { status: 404, headers });
    const rows = await listRsvps(session.client, id, session.ownerId);
    return new Response("\uFEFF" + responsesCsv(rows), {
      headers: {
        ...headers,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="YUGMA-RSVP-${id.slice(0, 8)}.csv"`,
      },
    });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
