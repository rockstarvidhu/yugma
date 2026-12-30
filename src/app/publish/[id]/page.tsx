import { isStorefrontTemplate } from "@/lib/storefront-catalogue";
import { isRetiredTemplate } from "@/lib/template-lifecycle";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { storefrontPhotoReviewEnabled } from "@/lib/home-hero-assets";
import { invitationPath } from "@/lib/publish/contract";
import "./ready.css";
import { StudioShell } from "@/components/studio/StudioShell";
import { InvitationRenderer } from "@/invitations/renderer/InvitationRenderer";
import { getServerAuth, requireStudioUser } from "@/lib/auth/server";
import { createServiceClient } from "@/lib/auth/service";
import { getCheckoutStatus } from "@/lib/checkout/http";
import { checkoutState, findTestOrder } from "@/lib/checkout/store";
import { draftIdSchema } from "@/lib/drafts/contract";
import {
  loadDraft,
  loadOwnedPublishedInvitation,
  withinEditWindow,
  weddingLocked,
} from "@/lib/drafts/store";
import { invitationSchema } from "@/lib/invitation-schema";
import { invitationTitle, publishPath } from "@/lib/publish/contract";
import {
  loadOwnerPublication,
  publishingMode,
  suggestSlug,
} from "@/lib/publish/store";
import { PublishForm } from "./PublishForm";
import { ShareInvitation } from "./ShareInvitation";

export const metadata: Metadata = {
  title: "Publish invitation",
  description:
    "Review your wedding invitation and prepare its shareable guest link.",
  robots: { index: false, follow: false },
};

export default async function PublishPage({
  params,
}: PageProps<"/publish/[id]">) {
  const { id } = await params;
  const mode = publishingMode();
  if (!mode || !draftIdSchema.safeParse(id).success) notFound();
  const user = await requireStudioUser(publishPath(id));
  const client = await getServerAuth();
  if (!client) notFound();
  const session = { client, ownerId: user.id };
  const loaded = await Promise.all([
    loadOwnerPublication(session, id),
    loadDraft(session, id),
    Promise.resolve()
      .then(() =>
        findTestOrder(createServiceClient(), user.id, { draftId: id }),
      )
      .then((saved) => ({ saved }))
      .catch(() => null),
  ]).catch(() => null);
  if (!loaded)
    return (
      <StudioShell title="Publish invitation">
        <p role="alert">
          Couldn’t load your invitation. Reload this page to try again.
        </p>
      </StudioShell>
    );

  const [publication, draft, order] = loaded;
  let state = checkoutState(order?.saved ?? null);
  if (publication && order?.saved?.test_entitlement === "unconfirmed") {
    const response = await getCheckoutStatus(id);
    if (response.ok) {
      const latest: { state?: string } = await response.json();
      if (latest.state === "verified") state = "verified";
    }
  }
  const verified = state === "verified";

  const published =
    publication && verified
      ? await loadOwnedPublishedInvitation(session, id)
      : null;
  if (publication && verified)
    return (
      <main
        className="ready-page"
        data-art={storefrontPhotoReviewEnabled() ? "review" : "brand"}
      >
        <div className="ready-content">
          <div className="ready-story">
            <BrandLogo
              variant="emblem"
              tone="sand"
              decorative
              className="ready-mark"
            />
            <h1>Your invitation is ready.</h1>
            <p>{publication.test_publication_title}</p>
            {published?.locksAt && (await weddingLocked(published)) && (
              <p>
                Customization is locked. Your guests can still view your
                invitation until the three-month anniversary.
              </p>
            )}
            <a
              className="ready-view"
              href={invitationPath(publication.share_slug)}
            >
              View My Invitation <span aria-hidden="true">→</span>
            </a>
            <div className="ready-links">
              {withinEditWindow(published) && (
                <Link
                  className="ready-manage"
                  prefetch={false}
                  href={"/studio/" + id}
                >
                  Edit invitation
                </Link>
              )}
              <Link className="ready-manage" href="/studio">
                Manage Invitation
              </Link>
            </div>
          </div>
          <ShareInvitation
            version={published?.version}
            slug={publication.share_slug}
            title={publication.test_publication_title}
          />
        </div>
      </main>
    );
  if (publication) {
    const saved = await loadOwnedPublishedInvitation(session, id);
    const invitation = invitationSchema.safeParse(saved?.data);
    return (
      <StudioShell title="Guest access unavailable">
        <p>
          Only you can see this invitation here. Your share link is reserved
          while guest access is disabled.
        </p>
        {invitation.success && saved && (
          <InvitationRenderer
            existingInvitation
            templateId={saved.templateKey}
            invitation={invitation.data}
            privateDraftId={id}
            embedded
          />
        )}
      </StudioShell>
    );
  }
  if (
    !draft ||
    (!isStorefrontTemplate(draft.templateKey) &&
      !(isRetiredTemplate(draft.templateKey) && order?.saved))
  )
    notFound();

  const invitation = invitationSchema.safeParse(draft.data);
  const title = invitation.success
    ? draft.templateKey === "baptism" && invitation.data.babyName
      ? "Baptism of " + invitation.data.babyName
      : invitationTitle(invitation.data.couple)
    : "";
  const edit =
    verified && draft.locksAt && (await weddingLocked(draft)) ? (
      <span>Customization is locked</span>
    ) : (
      <Link className="studio-link" href={`/studio/${id}`} prefetch={false}>
        Edit draft
      </Link>
    );

  return (
    <StudioShell title="Review and publish" back={edit}>
      <div className="publish-review">
        <section
          className="studio-panel grid gap-3"
          aria-labelledby="publication-heading"
        >
          <h2 id="publication-heading" className="font-editorial text-2xl">
            Publish your invitation
          </h2>
          {verified ? (
            <p className="publish-paid">
              {mode === "test" ? "Test payment" : "Payment"} verified. You can
              still edit your draft before publishing.
            </p>
          ) : (
            <>
              <p>
                {state === "suspended" || state === "revoked"
                  ? "Guest access is disabled for this payment. Your invitation is saved."
                  : order
                    ? "Verify your payment to publish this invitation."
                    : "Payment status is temporarily unavailable."}
              </p>
              <Link
                className="studio-link"
                href={`/checkout/${id}`}
                prefetch={false}
              >
                Check payment status
              </Link>
            </>
          )}
          {!invitation.success && (
            <p>
              Complete both names, the timezone and every ceremony’s details to
              publish.
            </p>
          )}
          {verified && invitation.success && (
            <PublishForm
              id={id}
              title={title}
              slug={suggestSlug(title)}
              version={draft.version}
            />
          )}
        </section>
        {invitation.success && (
          <section className="studio-panel" aria-labelledby="review-preview">
            <h2 id="review-preview" className="font-editorial text-2xl">
              Guest preview
            </h2>
            <div
              className="publish-window"
              tabIndex={0}
              role="region"
              aria-label="Invitation preview"
            >
              <InvitationRenderer
                existingInvitation
                templateId={draft.templateKey}
                invitation={invitation.data}
                privateDraftId={id}
                embedded
              />
            </div>
          </section>
        )}
      </div>
    </StudioShell>
  );
}
