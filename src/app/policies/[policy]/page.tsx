import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AnalyticsSettings } from "@/components/storefront/AnalyticsChoice";
import { PolicyLinks } from "@/components/storefront/PolicyLinks";
import { StudioShell } from "@/components/studio/StudioShell";
import { checkoutMode } from "@/lib/checkout/mode";
import { livePolicyLinks, supportMailbox } from "@/lib/customer-support";
import { configuredSiteOrigin } from "@/lib/site-metadata";

const analyticsHeading = "Optional analytics cookies";

const policies = {
  privacy: {
    title: "Privacy policy",
    intro:
      "How YUGMA uses your information when you create, buy, view or respond to a digital wedding invitation.",
    sections: [
      [
        "Accounts and drafts",
        "We use your email address to sign you in and send account and order messages. We save the event details and photos you add so you can edit and publish your invitation from your account. We use cookies to keep you signed in.",
      ],
      [
        analyticsHeading,
        "If you accept analytics cookies, Google receives the public page address, browser and device information and cookie identifiers to help us measure visits. We exclude query strings, Studio, checkout, guest invitations and sign-in pages. We store your choice in this browser. You can change your preference here at any time. Turning analytics off clears these cookies.",
      ],
      [
        "Published invitations and RSVPs",
        "Anyone with a published invitation link can view and share the details and photos included in that invitation. If a design supports RSVPs, we collect the guest names, attendance details and optional messages guests submit, and make those responses available to the invitation owner.",
      ],
      [
        "Orders and service providers",
        "We use order details and payment status to verify payments, send receipts and resolve purchase issues. Our payment provider receives the details needed to process your payment. We also use providers for sign-in, hosting, storage and email delivery.",
      ],
      [
        "How long we keep information",
        "We lock customization of purchased wedding invitations four days after the wedding. At midnight India time at the start of the three-month anniversary, the link expires and we delete the invitation, photographs and guest replies. In shorter months we use the last day. Original photos are stored only in private Supabase Storage. Your account remains. We retain payment and reconciliation records for legal obligations and purchase issues. When you contact us about your information, we may ask you to verify your identity before acting on the request.",
      ],
    ],
  },
  terms: {
    title: "Terms and Conditions",
    intro:
      "These terms cover your use of YUGMA and purchases of digital wedding invitations by customers in India.",
    sections: [
      [
        "Using YUGMA",
        "You can browse and preview templates and personalise supported designs in YUGMA Studio. Features, including photo uploads and RSVPs, vary by design. Check the template preview and its listed features before placing an order. Keep your sign-in details private and notify YUGMA if someone accesses your account without permission.",
      ],
      [
        "Orders and payment",
        "For paid orders, checkout shows the total in Indian rupees before you pay. Razorpay processes your one-time payment. Your order is confirmed after YUGMA verifies payment. Check the event date, time zone, venue and other invitation details before you publish.",
      ],
      [
        "Publishing and guest access",
        "Once payment is verified, you can review your invitation in Studio and publish it to get a shareable guest link. Anyone with the link can open and forward it. Include only details you are comfortable sharing. Wedding customization locks at midnight India time four days after the wedding. Guests can still view photos and RSVP until midnight at the start of the three-month anniversary (the last day in shorter months). We then remove the link and delete the invitation, photos and RSVPs. Account and required payment records remain.",
      ],
      [
        "Refunds and payment issues",
        "Change-of-mind refunds are unavailable after purchase. Contact YUGMA support if you experience a duplicate or incorrect charge, a delivery issue or a problem with the service. Include your order or payment reference if you have it. Your rights and remedies under applicable law continue to apply.",
      ],
      [
        "Your photos and invitation content",
        "You keep your rights in the photos, wording and other material you submit. Upload and share only content you have permission to use. You give YUGMA permission to store, process and display that content as needed to provide and support your invitation, including displaying published content to people who open your guest link. Any use of your invitation content for YUGMA marketing requires separate permission.",
      ],
      [
        "Invitation designs and acceptable use",
        "A purchase lets you personalise, publish and share the selected design for your own wedding event. YUGMA and its licensors retain their rights in the templates, artwork and software they supply. You may share your guest link. Reselling templates, redistributing design assets or extracting source files requires permission. Do not use YUGMA to infringe someone’s rights, distribute unlawful content or interfere with the service.",
      ],
      [
        "Applicable law and disputes",
        "Indian law governs these terms. You can contact YUGMA support about an order or a concern with the service. You retain access to any competent consumer commission, court or other authority available to you under applicable law.",
      ],
    ],
  },
  "delivery-refunds": {
    title: "Delivery and refunds",
    intro:
      "How YUGMA delivers digital invitations and handles refund requests.",
    sections: [
      [
        "Digital delivery",
        "After YUGMA verifies your payment, we send a confirmation and receipt to your account email. Open your invitation in YUGMA Studio, review the details and publish it to create a shareable guest link.",
      ],
      [
        "Guest access",
        "Wedding customization locks at midnight India time four days after the wedding. Guests can still view photos and RSVP until midnight at the start of the three-month anniversary (the last day in shorter months). We then remove the link and delete the invitation, photos and RSVPs. Account and required payment records remain.",
      ],
      [
        "Refunds",
        "Change-of-mind refunds are unavailable after purchase. If you were charged incorrectly, your order was not delivered as promised, or the service differs from what you bought, contact YUGMA support. Your rights to refunds and other remedies under applicable law continue to apply.",
      ],
    ],
  },
};

async function selectPolicy(params: PageProps<"/policies/[policy]">["params"]) {
  const { policy } = await params;
  if (!Object.hasOwn(policies, policy)) notFound();
  const path = `/policies/${policy}`;
  if (checkoutMode() === "live") {
    const url = livePolicyLinks()[policy as keyof typeof policies];
    if (!url) notFound();
    if (url !== path && url !== `${configuredSiteOrigin()?.origin}${path}`)
      redirect(url);
  }
  return {
    path,
    paymentHelp: policy !== "privacy",
    ...policies[policy as keyof typeof policies],
  };
}

export async function generateMetadata({
  params,
}: PageProps<"/policies/[policy]">): Promise<Metadata> {
  const policy = await selectPolicy(params);
  return {
    title: policy.title,
    description: policy.intro,
    alternates: { canonical: policy.path },
  };
}

export default async function PolicyPage({
  params,
}: PageProps<"/policies/[policy]">) {
  const policy = await selectPolicy(params);
  const support = supportMailbox() ?? "yugma.designs@gmail.com";
  return (
    <StudioShell
      title={policy.title}
      back={
        <Link href="/support" className="studio-link">
          Support
        </Link>
      }
    >
      <p>{policy.intro}</p>
      {policy.sections.map(([heading, description]) => (
        <section
          key={heading}
          id={heading === analyticsHeading ? "analytics" : undefined}
          className="studio-panel grid gap-2"
        >
          <h2 className="font-editorial text-2xl">{heading}</h2>
          <p>{description}</p>
          {heading === analyticsHeading && <AnalyticsSettings />}
        </section>
      ))}
      <section className="studio-panel grid gap-2">
        <h2 className="font-editorial text-2xl">
          {policy.paymentHelp
            ? "Payment and delivery help"
            : "Privacy requests"}
        </h2>
        <p>
          {policy.paymentHelp
            ? "For duplicate or incorrect charges, delivery issues, or other payment questions, email "
            : "To ask a privacy question or request access, correction or deletion of your information, email "}
          <a className="studio-link" href={`mailto:${support}`}>
            {support}
          </a>
          {policy.paymentHelp
            ? ". Include the order or payment reference if you have it."
            : "."}
        </p>
      </section>
      <PolicyLinks publicPath={policy.path} />
    </StudioShell>
  );
}
