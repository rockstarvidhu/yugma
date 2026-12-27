import { isStorefrontTemplate } from "@/lib/storefront-catalogue";
import { DeleteDraft } from "@/components/studio/DeleteDraft";
import { RefreshReplies } from "@/components/studio/RefreshReplies";
import type { Metadata } from "next";
import Link from "next/link";
import { AccountShell } from "@/components/account/AccountShell";
import { InvitationSummary } from "@/components/account/InvitationSummary";
import { StudioDraftLink } from "@/components/studio/StudioDraftLink";
import { requireAccountReader, orderDisplayStatus } from "@/lib/account/store";
import { checkoutMode } from "@/lib/checkout/mode";
import { canCreatePrivateDraft, createServiceClient } from "@/lib/auth/service";
import { listCartOrders } from "@/lib/checkout/store";
import { draftIdSchema } from "@/lib/drafts/contract";
import { listDrafts, loadOwnedPublishedInvitation } from "@/lib/drafts/store";
import { invitationPath, publishPath } from "@/lib/publish/contract";
import {
  listOwnerPublications,
  loadPublicInvitation,
} from "@/lib/publish/store";
import { RsvpOverview } from "@/components/studio/RsvpOverview";
import {
  responseTotals,
  rsvpPublicationIds,
  invitationRsvpMode,
} from "@/lib/rsvp/store";
import { studioTemplateVisible } from "@/lib/mazha-preview";
import { templateRegistry } from "@/templates/registry";

export const metadata: Metadata = {
  title: "My invitations",
  robots: { index: false, follow: false },
};
const filters = [
  ["all", "All"],
  ["drafts", "Drafts"],
  ["published", "Published"],
] as const;

export default async function StudioPage({
  searchParams,
}: PageProps<"/studio">) {
  const reader = await requireAccountReader("/studio");
  const query = await searchParams;
  const view =
    query.view === "drafts" || query.view === "published" ? query.view : "all";
  const cursor = draftIdSchema.safeParse(query.after);
  const [result, publications] = await Promise.all([
    view === "published"
      ? null
      : listDrafts(reader, cursor.success ? cursor.data : null).catch(
          () => null,
        ),
    view === "drafts" ? [] : listOwnerPublications(reader).catch(() => null),
  ]);
  const drafts =
    result?.drafts.filter((draft) => {
      const design = templateRegistry.get(draft.templateKey);
      return !design || studioTemplateVisible(design);
    }) ?? [];
  const mode = checkoutMode();
  const draftOrders =
    drafts.length && mode && canCreatePrivateDraft()
      ? await listCartOrders(
          createServiceClient(),
          reader.ownerId,
          drafts.map((x) => x.id),
        ).catch(() => null)
      : [];
  const paymentByDraft = new Map(
    draftOrders?.map((order) => [order.invitation_id, order]),
  );
  const publishedIds = publications?.map(({ id }) => id) ?? [];
  const rsvpIds =
    publishedIds.length && invitationRsvpMode()
      ? await rsvpPublicationIds(
          reader.client,
          reader.ownerId,
          publishedIds,
        ).catch(() => null)
      : new Set<string>();
  const published = await Promise.all(
    (publications ?? []).map(async (publication) => {
      const [draft, guest] = await Promise.all([
        loadOwnedPublishedInvitation(reader, publication.id).catch(() => null),
        loadPublicInvitation(publication.share_slug).catch(() => null),
      ]);
      const totals = rsvpIds?.has(publication.id)
        ? await responseTotals(
            reader.client,
            publication.id,
            reader.ownerId,
          ).catch(() => null)
        : undefined;
      return { publication, draft, guest, totals };
    }),
  );

  return (
    <AccountShell
      current="/studio"
      title="My invitations"
      description="Create, manage and share your wedding invitations."
      action={
        <Link className="yv4-button yv4-button--solid" href="/templates">
          Create invitation
        </Link>
      }
    >
      {!!rsvpIds?.size && <RefreshReplies interval={60000} />}
      <nav className="ux-tabs" aria-label="Filter invitations">
        {filters.map(([key, label]) => (
          <Link
            key={key}
            href={key === "all" ? "/studio" : `/studio?view=${key}`}
            aria-current={view === key ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      {query.error === "sign-out" && (
        <p role="alert">We couldn’t sign you out. Please try again.</p>
      )}
      {((view !== "published" && !result) ||
        !publications ||
        !draftOrders ||
        !rsvpIds) && (
        <p role="alert">
          Some invitations or payment statuses couldn’t be loaded. Try again.
        </p>
      )}
      {!drafts.length &&
        !published.length &&
        ((view === "published" && publications) || result) && (
          <section className="ux-panel">
            <h2>
              {view === "published"
                ? "No published invitations"
                : cursor.success
                  ? "No more invitations"
                  : "No invitations yet"}
            </h2>
            <p>
              {view === "published"
                ? "Published guest links appear here."
                : "Choose a template to start an invitation."}
            </p>
            <Link className="yv4-button" href="/templates">
              Explore templates
            </Link>
          </section>
        )}
      <div className="ux-list">
        {drafts.map((draft) => {
          const order = paymentByDraft.get(draft.id);
          const status = order
            ? orderDisplayStatus(order)
            : draftOrders
              ? "Draft"
              : "Payment status unavailable";
          const paid = status === "Paid";
          const title =
            [draft.data.couple?.partnerOne, draft.data.couple?.partnerTwo]
              .filter(Boolean)
              .join(" & ") || "invitation";
          return (
            <InvitationSummary
              key={draft.id}
              draft={draft}
              status={status}
              actions={
                <>
                  {paid ? (
                    <Link
                      className="yv4-button yv4-button--solid"
                      href={publishPath(draft.id)}
                    >
                      Review and publish
                    </Link>
                  ) : (
                    <>
                      <StudioDraftLink id={draft.id} title={title} />
                      {order && (
                        <Link
                          className="yv4-button"
                          href={`/checkout/${draft.id}`}
                          prefetch={false}
                        >
                          Payment details
                        </Link>
                      )}
                    </>
                  )}{" "}
                  {isStorefrontTemplate(draft.templateKey) && (
                    <Link
                      className="yv4-button"
                      prefetch={false}
                      href={"/create/" + draft.templateKey + "?new=1"}
                    >
                      Start another
                    </Link>
                  )}
                  {!order && status === "Draft" && (
                    <DeleteDraft
                      id={draft.id}
                      title={title}
                      version={draft.version}
                    />
                  )}
                </>
              }
            />
          );
        })}
        {published.map(({ publication, draft, guest, totals }) => (
          <InvitationSummary
            key={publication.id}
            draft={draft}
            title={publication.test_publication_title}
            status={guest ? "Published" : "Guest link unavailable"}
            actions={
              <>
                {mode && (
                  <Link
                    className="yv4-button"
                    href={publishPath(publication.id)}
                  >
                    {guest ? "Manage and share" : "Manage invitation"}
                  </Link>
                )}
                {guest && (
                  <Link
                    className="yv4-button"
                    href={invitationPath(publication.share_slug)}
                  >
                    View invitation
                  </Link>
                )}
              </>
            }
          >
            {totals !== undefined && (
              <RsvpOverview
                totals={totals}
                enabled={!!draft?.data.rsvp?.enabled && !!guest}
                id={publication.id}
              />
            )}
          </InvitationSummary>
        ))}
      </div>
      {view !== "published" && (cursor.success || result?.nextCursor) && (
        <nav className="ux-row-actions" aria-label="Draft pages">
          {cursor.success && (
            <Link href={`/studio?view=${view}`}>First page</Link>
          )}
          {result?.nextCursor && (
            <Link href={`/studio?view=${view}&after=${result.nextCursor}`}>
              More drafts
            </Link>
          )}
        </nav>
      )}
    </AccountShell>
  );
}
