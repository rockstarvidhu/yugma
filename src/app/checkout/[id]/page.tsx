import { isRetiredTemplate } from "@/lib/template-lifecycle";
import type { Metadata } from "next";
import { CheckoutView } from "./CheckoutView";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { StudioShell } from "@/components/studio/StudioShell";
import { getServerAuth, requireStudioUser } from "@/lib/auth/server";
import { canCreatePrivateDraft, createServiceClient } from "@/lib/auth/service";
import { CHECKOUT_CURRENCY } from "@/lib/checkout/contract";
import { getCheckoutKey } from "@/lib/checkout/gateway";
import { checkoutMode } from "@/lib/checkout/mode";
import {
  checkoutState,
  checkoutSummary,
  loadCheckoutDraft,
} from "@/lib/checkout/store";
import { draftIdSchema } from "@/lib/drafts/contract";
import { loadDraft } from "@/lib/drafts/store";
import { photoRequirements } from "@/components/studio/photo-requirements";
import { invitationSchema } from "@/lib/invitation-schema";
import { publishPath } from "@/lib/publish/contract";
import { loadOwnerPublication, publishingMode } from "@/lib/publish/store";
import { PolicyLinks } from "@/components/storefront/PolicyLinks";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import { CheckoutButton } from "./CheckoutButton";

export const metadata: Metadata = {
  title: "Invitation checkout",
  description:
    "Review your personalised invitation and payment details before placing your order.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
  params,
}: PageProps<"/checkout/[id]">) {
  const { id } = await params;
  const mode = checkoutMode();
  if (!draftIdSchema.safeParse(id).success) notFound();
  const user = await requireStudioUser(`/checkout/${id}`);
  const client = await getServerAuth();
  if (!client) notFound();
  const session = { client, ownerId: user.id };
  const loaded = await Promise.all([
    loadDraft(session, id),
    mode ? loadCheckoutDraft(session, id) : null,
    mode && canCreatePrivateDraft()
      ? checkoutSummary(createServiceClient(), user.id, id).catch(() => null)
      : null,
  ]).catch(() => null);
  const edit = (
    <Link href={`/studio/${id}`} className="studio-link" prefetch={false}>
      Edit draft
    </Link>
  );
  if (!loaded)
    return (
      <StudioShell title="Invitation checkout" back={edit}>
        <p role="alert">We couldn’t load this checkout.</p>
        <Link href={`/checkout/${id}`} className="studio-link" prefetch={false}>
          Reload checkout
        </Link>
      </StudioShell>
    );
  const [draft, eligible, payment] = loaded;
  if (!draft) {
    if (mode && (await loadOwnerPublication(session, id)))
      redirect(publishPath(id));
    notFound();
  }
  if (!mode)
    return (
      <StudioShell title="Your draft is saved" back={edit}>
        <p>
          Checkout is currently closed. You can return to Studio to review your
          invitation.
        </p>
        <Link href={`/studio/${id}`} className="studio-link" prefetch={false}>
          Return to Studio
        </Link>
      </StudioShell>
    );
  const template = getStorefrontCatalogue().find(
    ({ templateId }) => templateId === draft.templateKey,
  );
  const accountEmail = user.email;
  const previewable = invitationSchema.safeParse(draft.data).success;
  const needsPhotos =
    mode === "live" &&
    !payment?.order &&
    photoRequirements(draft.templateKey, draft.data).missingPhotos().length > 0;
  const complete = mode === "test" || (!needsPhotos && previewable);
  const keyId =
    eligible && complete ? getCheckoutKey(user.id, user.email) : undefined;
  const amount =
    payment?.order?.amount_paise ??
    (eligible
      ? (payment?.reservation?.amount_paise ?? eligible.amount)
      : undefined);
  const currency =
    payment?.order?.currency ?? eligible?.currency ?? CHECKOUT_CURRENCY;
  const existingOrder =
    isRetiredTemplate(draft.templateKey) && Boolean(payment?.order);
  const name = template?.name ?? "Existing invitation";
  if (amount === undefined || (!template && !existingOrder))
    return (
      <StudioShell title="Invitation checkout" back={edit}>
        <p>This invitation is currently unavailable for checkout.</p>
      </StudioShell>
    );
  const initialState = checkoutState(payment?.order ?? null);
  const priceFormat = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: amount % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
  const showPolicies = process.env.CHECKOUT_STAGING_POLICIES === "true";
  return (
    <CheckoutView
      draft={draft}
      previewable={previewable}
      template={template}
      email={accountEmail}
      state={initialState}
      total={priceFormat.format(amount / 100)}
      original={
        payment?.order?.promo_original_paise ??
        payment?.reservation?.promo_original_paise ??
        undefined
      }
      eligiblePrice={
        payment &&
        !payment.order &&
        !payment.reservation &&
        keyId &&
        amount >= 200 &&
        Date.now() < Date.parse("2027-02-01T00:00:00+05:30")
          ? amount
          : undefined
      }
      live={mode === "live"}
      policies={
        <>
          {mode === "live" && <PolicyLinks />}
          {showPolicies && (
            <nav
              aria-label="Test checkout information"
              className="checkout-policy-links"
            >
              <Link className="studio-link" href="/checkout/information#terms">
                Terms
              </Link>
              <Link
                className="studio-link"
                href="/checkout/information#refunds-delivery"
              >
                Refunds and delivery
              </Link>
              <Link
                className="studio-link"
                href="/checkout/information#privacy"
              >
                Privacy
              </Link>
              <Link
                className="studio-link"
                href="/checkout/information#support"
              >
                Support
              </Link>
            </nav>
          )}
        </>
      }
    >
      {needsPhotos ? (
        <p>
          <Link className="studio-link" href={"/studio/" + id}>
            Add your required photos in Studio
          </Link>{" "}
          before paying.
        </p>
      ) : (
        !complete && <p>Complete your invitation in Studio before paying.</p>
      )}

      {payment && (keyId || payment.order) ? (
        <CheckoutButton
          key={`${id}:${initialState}:${amount}`}
          draftId={id}
          amount={amount}
          currency={currency}
          initialState={initialState}
          paymentMode={mode}
          templateName={name}
          keyId={keyId}
          orderReference={payment.order?.gateway_order_id}
          publishUrl={publishingMode() ? publishPath(id) : undefined}
        />
      ) : (
        complete && (
          <p role="status">
            Checkout is temporarily unavailable. Your draft is saved.
          </p>
        )
      )}
    </CheckoutView>
  );
}
