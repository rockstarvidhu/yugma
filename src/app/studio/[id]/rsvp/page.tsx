import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getServerAuth, requireStudioUser } from "@/lib/auth/server";
import { GuestResponses } from "@/components/studio/GuestResponses";
import { AccountShell } from "@/components/account/AccountShell";
import { InvitationSummary } from "@/components/account/InvitationSummary";
import { draftIdSchema } from "@/lib/drafts/contract";
import { loadOwnerPublication } from "@/lib/publish/store";
import { loadOwnedPublishedInvitation } from "@/lib/drafts/store";
import {
  listRsvps,
  invitationRsvpMode,
  templateHasOwnerResponses,
} from "@/lib/rsvp/store";

export const metadata: Metadata = {
  title: "Guest responses",
  robots: { index: false, follow: false },
};

export default async function RsvpPage({
  params,
}: PageProps<"/studio/[id]/rsvp">) {
  const { id } = await params;
  if (!invitationRsvpMode() || !draftIdSchema.safeParse(id).success) notFound();
  const user = await requireStudioUser("/studio/" + id + "/rsvp");
  const client = await getServerAuth();
  if (!client) notFound();
  const session = { client, ownerId: user.id };
  const [draft, publication] = await Promise.all([
    loadOwnedPublishedInvitation(session, id),
    loadOwnerPublication(session, id),
  ]);
  if (!publication || !draft || !templateHasOwnerResponses(draft.templateKey))
    notFound();
  const responses = await listRsvps(client, id, user.id).catch(() => null);
  return (
    <AccountShell
      current="/studio"
      title="RSVP responses"
      description="Review and export guest responses for this invitation."
      action={
        responses?.length ? (
          <a className="yv4-button" href={`/studio/${id}/rsvp/export`} download>
            Export CSV
          </a>
        ) : undefined
      }
    >
      <InvitationSummary
        draft={draft}
        title={publication.test_publication_title}
        status={invitationRsvpMode() === "test" ? "Test Mode" : "Published"}
        actions={
          <Link className="yv4-button" href={`/publish/${id}`}>
            Manage invitation
          </Link>
        }
      >
        <p>
          {draft.data.events
            ?.map((event) => event.title)
            .filter(Boolean)
            .join(" · ")}
        </p>
      </InvitationSummary>
      {responses ? (
        <GuestResponses
          responses={responses}
          test={invitationRsvpMode() === "test"}
        />
      ) : (
        <p role="alert">The responses could not be loaded. Try again.</p>
      )}
    </AccountShell>
  );
}
