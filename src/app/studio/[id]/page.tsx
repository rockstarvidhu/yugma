import { listDismissedCartIds, readAccountHeader } from "@/lib/account/store";
import { createServiceClient } from "@/lib/auth/service";
import { checkoutState, findTestOrder } from "@/lib/checkout/store";
import { getCheckoutKey } from "@/lib/checkout/gateway";
import { loadCheckoutDraft } from "@/lib/checkout/store";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { MAZHA_ID } from "@/templates/mazha/content";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { StudioEditor } from "@/components/studio/StudioEditor";
import { StudioShell } from "@/components/studio/StudioShell";
import { getServerAuth, requireStudioUser } from "@/lib/auth/server";
import { canCreatePrivateDraft } from "@/lib/auth/service";
import { checkoutMode } from "@/lib/checkout/mode";
import { draftIdSchema } from "@/lib/drafts/contract";
import {
  loadDraft,
  loadOwnedPublishedInvitation,
  weddingLocked,
} from "@/lib/drafts/store";
import { privateMediaConfigured } from "@/lib/media/storage";
import { publishPath } from "@/lib/publish/contract";
import {
  loadOwnerPublication,
  loadPublicInvitation,
} from "@/lib/publish/store";
import { noorReviewAudioFile } from "@/lib/noor-preview";
import { localInvitationAudioEnabled } from "@/lib/local-invitation-audio";
import { templateRegistry } from "@/templates/registry";
import {
  mazhaAudioRequestAllowed,
  studioTemplateVisible,
} from "@/lib/mazha-preview";

export const metadata: Metadata = {
  title: "Edit private invitation",
  description:
    "Edit wedding details, arrange photos and preview your private invitation.",
  robots: { index: false, follow: false },
};

export default async function DraftStudioPage({
  params,
  searchParams,
}: PageProps<"/studio/[id]">) {
  const { id } = await params;
  if (!draftIdSchema.safeParse(id).success) notFound();
  const user = await requireStudioUser(`/studio/${id}`);
  const client = await getServerAuth();
  if (!client) notFound();
  const session = { client, ownerId: user.id };
  void readAccountHeader().catch(() => undefined);
  // These owner-filtered reads only need the validated route ID.
  const orderRequest = canCreatePrivateDraft()
    ? findTestOrder(createServiceClient(), user.id, { draftId: id }).catch(
        () => null,
      )
    : null;
  const dismissedRequest = listDismissedCartIds(session, [id]).catch(
    (): string[] => [],
  );
  const result = await loadDraft(session, id)
    .then((draft) => ({ draft }))
    .catch(() => null);
  if (!result)
    return (
      <StudioShell title="Private Studio">
        <p role="alert">We couldn’t load the saved draft.</p>
        <div className="flex flex-wrap gap-4">
          <Link href={`/studio/${id}`} prefetch={false} className="studio-link">
            Retry loading
          </Link>
          <Link href="/studio" className="studio-link">
            Back to Studio
          </Link>
        </div>
      </StudioShell>
    );
  const published = !result.draft;
  const draft =
    result.draft ?? (await loadOwnedPublishedInvitation(session, id));
  if (!draft) notFound();
  if (published) {
    const publication = await loadOwnerPublication(session, id);
    if (
      !publication ||
      !draft.locksAt ||
      !(await loadPublicInvitation(publication.share_slug))
    )
      redirect(publishPath(id));
  }
  if (draft.locksAt && (await weddingLocked(draft))) redirect(publishPath(id));

  const design = templateRegistry.get(draft.templateKey);
  if (design && !studioTemplateVisible(design)) notFound();
  const templateName =
    design?.draftOnlyName ?? design?.listing?.name ?? "invitation";

  const [eligible, order, account, dismissed] = await Promise.all([
    getCheckoutKey(user.id, user.email)
      ? loadCheckoutDraft(session, id).catch(() => null)
      : null,
    orderRequest,
    readAccountHeader(),
    dismissedRequest,
  ]);
  if (!published && order && checkoutState(order) === "verified")
    redirect(publishPath(id));
  const eligibleCheckout = !published && Boolean(eligible || order);

  return (
    <StudioEditor
      key={draft.id}
      initialDraft={draft}
      startInPreview={(await searchParams)?.preview === "1"}
      published={published}
      account={account}
      cartDismissed={dismissed.includes(id) && Boolean(eligible)}
      templateName={templateName}
      mediaAvailable={privateMediaConfigured() && canCreatePrivateDraft()}
      localSoundtrack={
        draft.templateKey === MAZHA_ID
          ? mazhaAudioRequestAllowed(await headers())
          : draft.templateKey === "noor"
            ? Boolean(noorReviewAudioFile(await headers()))
            : await localInvitationAudioEnabled()
      }
      checkoutUrl={eligibleCheckout ? `/checkout/${id}` : undefined}
      checkoutLabel={
        checkoutMode() === "live" ? "Continue to checkout" : undefined
      }
    />
  );
}
