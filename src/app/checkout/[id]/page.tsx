import { isRetiredTemplate } from "@/lib/template-lifecycle";
import type { Metadata } from "next";
import Image from "next/image";
import { retentionMessage } from "@/lib/wedding";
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
  findTestOrder,
  loadCheckoutDraft,
} from "@/lib/checkout/store";
import { draftIdSchema } from "@/lib/drafts/contract";
import { loadDraft } from "@/lib/drafts/store";
import { checkoutIssues } from "@/lib/checkout/completion";
import { publishPath } from "@/lib/publish/contract";
import { loadOwnerPublication, publishingMode } from "@/lib/publish/store";
import { PolicyLinks } from "@/components/storefront/PolicyLinks";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import { CheckoutButton } from "./CheckoutButton";
import "./checkout.css";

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
      ? findTestOrder(createServiceClient(), user.id, { draftId: id })
          .then((order) => ({ order }))
          .catch(() => null)
      : null,
  ]).catch(() => null);
  const issues =
    loaded?.[0] && mode === "live" ? checkoutIssues(loaded[0].data) : [];
  const edit = (
    <Link
      href={`/studio/${id}${issues.length ? "?fix=checkout" : ""}`}
      className="studio-link"
      prefetch={false}
    >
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
  const complete = issues.length === 0;
  const keyId =
    eligible && complete ? getCheckoutKey(user.id, user.email) : undefined;
  const amount = payment?.order?.amount_paise ?? eligible?.amount;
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
  const names = [
    draft.data.couple?.partnerOne,
    draft.data.couple?.partnerTwo,
  ].filter(Boolean);
  const ceremonies = draft.data.events ?? [];
  const showPolicies = process.env.CHECKOUT_STAGING_POLICIES === "true";

  return (
    <StudioShell
      title={initialState === "verified" ? "Payment confirmed" : "Checkout"}
      back={edit}
    >
      <ol className="checkout-progress" aria-label="Checkout steps">
        <li>1. Invitation details</li>
        <li aria-current={initialState !== "verified" ? "step" : undefined}>
          2. Payment
        </li>
        <li aria-current={initialState === "verified" ? "step" : undefined}>
          3. Confirmation
        </li>
      </ol>
      <div className="checkout-layout">
        <section
          className="studio-panel checkout-summary"
          aria-labelledby="checkout-template"
        >
          {template && (
            <Image
              src={template.preview.src}
              alt=""
              width={template.preview.width}
              height={template.preview.height}
              sizes="(max-width: 38rem) 80px, 112px"
            />
          )}
          <div>
            <p className="checkout-label">Invitation template</p>
            <h2 className="font-editorial" id="checkout-template">
              {name}
            </h2>
            {template && <p>{template.description}</p>}
          </div>
          <div className="ux-checkout-contact">
            <h2>Contact details</h2>
            {accountEmail ? (
              <p>{accountEmail}</p>
            ) : (
              <p>Payment is linked to your signed-in account.</p>
            )}
          </div>
          <dl>
            <div>
              <dt>Names</dt>
              <dd>{names.join(" & ") || "To be added"}</dd>
            </div>
            <div>
              <dt>Ceremonies</dt>
              <dd>{ceremonies.length || "To be added"}</dd>
            </div>
          </dl>
        </section>
        <section
          className="studio-panel checkout-payment"
          aria-labelledby="checkout-payment"
        >
          <h2 id="checkout-payment">Order total</h2>
          <p className="font-editorial checkout-price">
            {priceFormat.format(amount / 100)}
          </p>
          <p>
            {mode === "test"
              ? "One-time test payment in INR. Use Razorpay test details. No money will be charged."
              : "One-time payment in INR through Razorpay. We’ll email your confirmation and payment receipt after verification."}
          </p>
          {mode === "live" && (
            <>
              <p>
                Preview your design before paying. Purchases are final for a
                change of mind.{" "}
                {draft.templateKey === "baptism"
                  ? "Your guest link remains open through the day three months after the ceremony."
                  : retentionMessage}
              </p>
              <PolicyLinks />
            </>
          )}
          {!complete && initialState !== "verified" && (
            <div role="status">
              <p>Your draft is saved. Before paying, complete these details:</p>
              <ul>
                {issues.map(({ message }, i) => (
                  <li key={i}>{message}</li>
                ))}
              </ul>
              <Link
                className="studio-link"
                prefetch={false}
                href={`/studio/${id}?fix=checkout`}
              >
                Complete missing details
              </Link>
            </div>
          )}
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
        </section>
      </div>
    </StudioShell>
  );
}
