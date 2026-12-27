import { RefreshReplies } from "@/components/studio/RefreshReplies";
import { publishPath } from "@/lib/publish/contract";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getServerAuth, requireStudioUser } from "@/lib/auth/server";
import { GuestResponses } from "@/components/studio/GuestResponses";
import { AccountShell } from "@/components/account/AccountShell";
import { V4Icon } from "@/components/storefront/V4Icon";
import { ExportReplies } from "@/components/studio/ExportReplies";
import { draftIdSchema } from "@/lib/drafts/contract";
import { loadOwnerPublication, publishingMode } from "@/lib/publish/store";
import { loadOwnedPublishedInvitation } from "@/lib/drafts/store";
import {
  listRsvps,
  invitationRsvpMode,
  templateHasOwnerResponses,
} from "@/lib/rsvp/store";

export const metadata: Metadata = {
  title: "Guest responses",
  description:
    "Read guest messages, check attendance and export responses for this invitation.",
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
      description={
        publication.test_publication_title +
        (invitationRsvpMode() === "test" ? " · Test mode" : "")
      }
      action={
        <div className="reply-actions">
          <Link className="yv4-button" href="/studio?view=published">
            <V4Icon name="back" size={16} />
            Published
          </Link>
          {!!responses?.length && <ExportReplies id={id} />}
        </div>
      }
    >
      <RefreshReplies />
      {responses ? (
        <GuestResponses
          responses={responses}
          manageHref={publishingMode() ? publishPath(id) : undefined}
        />
      ) : (
        <p role="alert">The responses could not be loaded. Try again.</p>
      )}
    </AccountShell>
  );
}
