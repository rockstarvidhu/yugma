import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getServerAuth, requireStudioUser } from "@/lib/auth/server";
import { StudioShell } from "@/components/studio/StudioShell";
import { draftIdSchema } from "@/lib/drafts/contract";
import { loadOwnerPublication } from "@/lib/publish/store";
import { loadOwnedPublishedInvitation } from "@/lib/drafts/store";
import { listRsvps, stagingRsvpEnabled } from "@/lib/rsvp/store";

export const metadata: Metadata = {
  title: "Guest responses",
  robots: { index: false, follow: false },
};

export default async function RsvpPage({
  params,
}: PageProps<"/studio/[id]/rsvp">) {
  const { id } = await params;
  if (!stagingRsvpEnabled() || !draftIdSchema.safeParse(id).success) notFound();
  const user = await requireStudioUser("/studio/" + id + "/rsvp");
  const client = await getServerAuth();
  if (!client) notFound();
  const session = { client, ownerId: user.id };
  const [draft, publication] = await Promise.all([
    loadOwnedPublishedInvitation(session, id),
    loadOwnerPublication(session, id),
  ]);
  if (!publication || draft?.templateKey !== "scribbled-with-love") notFound();
  const responses = await listRsvps(client, id, user.id).catch(() => null);
  return (
    <StudioShell
      title="Guest responses"
      back={
        <Link href="/studio" className="studio-link">
          Back to Studio
        </Link>
      }
    >
      {responses ? (
        <>
          <p>Test responses only.</p>
          <p>
            {responses.filter((r) => r.guest_count > 0).length} attending
            responses · {responses.reduce((sum, r) => sum + r.guest_count, 0)}{" "}
            guests · {responses.filter((r) => r.guest_count === 0).length}{" "}
            declined
          </p>
          <ul className="grid gap-3">
            {responses.map((r, index) => (
              <li
                key={r.created_at + "-" + index}
                className="studio-panel break-words"
              >
                <strong>{r.guest_name}</strong> ·{" "}
                {r.guest_count ? r.guest_count + " attending" : "Declined"}
                {r.message && <p>{r.message}</p>}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p role="alert">The responses could not be loaded. Try again.</p>
      )}
    </StudioShell>
  );
}
