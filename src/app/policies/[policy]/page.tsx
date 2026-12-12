import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PolicyLinks } from "@/components/storefront/PolicyLinks";
import { StudioShell } from "@/components/studio/StudioShell";
import { checkoutMode } from "@/lib/checkout/mode";
import { livePolicyLinks, supportMailbox } from "@/lib/customer-support";
import { configuredSiteOrigin } from "@/lib/site-metadata";

const policies = {
  privacy: {
    title: "Privacy",
    intro: "How YUGMA uses information in the invitation staging trial.",
    sections: [
      [
        "Accounts and drafts",
        "We use your account email to sign you in and keep access to drafts tied to their owners. Keep invitation names, contact details and uploaded photos fictional during the trial.",
      ],
      [
        "Services and published links",
        "Supabase provides authentication and stores drafts and checkout records. Uploaded photos are kept in private storage. Razorpay receives the test order reference, amount and currency. Publishing makes the invitation and its selected cover available to anyone with the link.",
      ],
      [
        "Data requests",
        "Contact YUGMA support for access, correction or removal requests. The team can confirm what can be removed from active storage, backups and provider records.",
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
        "Once payment is verified, you can review your invitation in Studio and publish it to get a shareable guest link. Anyone with the link can open and forward it. Include only details you are comfortable sharing. The standard guest access period runs through the end of the day three calendar months after your wedding date, in the invitation’s time zone.",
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
    intro: "What to expect after buying a YUGMA wedding invitation.",
    sections: [
      [
        "Delivery",
        "When YUGMA verifies your payment, we send a confirmation and payment receipt to your account email. Review your invitation in Studio and publish it to get your shareable guest link. The link stays open through the end of the day three calendar months after your wedding date, in your invitation’s time zone.",
      ],
      [
        "Refunds",
        "We do not offer refunds for a change of mind after purchase. Please preview the template before buying. This policy preserves your rights under applicable law.",
      ],
    ],
  },
};

async function selectPolicy(params: PageProps<"/policies/[policy]">["params"]) {
  const { policy } = await params;
  if (!Object.hasOwn(policies, policy)) notFound();
  const path = `/policies/${policy}`;
  const isLive = checkoutMode() === "live";
  if (isLive) {
    const url = livePolicyLinks()[policy as keyof typeof policies];
    if (!url) notFound();
    if (url !== path && url !== `${configuredSiteOrigin()?.origin}${path}`)
      redirect(url);
    if (policy === "privacy") notFound();
  }
  return {
    path,
    isLive,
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
    robots: { index: false, follow: false },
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
      {!policy.isLive && policy.path !== "/policies/terms" && (
        <p>
          <strong>Staging preview.</strong> Razorpay Test Mode moves no money
          and sends no purchase emails. Test invitations may be reset.
        </p>
      )}
      <p>{policy.intro}</p>
      {policy.sections.map(([heading, description]) => (
        <section key={heading} className="studio-panel grid gap-2">
          <h2 className="font-editorial text-2xl">{heading}</h2>
          <p>{description}</p>
        </section>
      ))}
      {policy.paymentHelp && (
        <section className="studio-panel grid gap-2">
          <h2 className="font-editorial text-2xl">Payment and delivery help</h2>
          <p>
            For duplicate or incorrect charges, delivery issues, or other
            payment questions, email{" "}
            <a className="studio-link" href={`mailto:${support}`}>
              {support}
            </a>
            . Include the order or payment reference if you have it.
          </p>
        </section>
      )}
      {policy.path === "/policies/terms" && (
        <p>
          Prepared with{" "}
          <a
            className="studio-link"
            href="https://termly.io/products/terms-and-conditions-generator/"
          >
            Termly’s Terms and Conditions Generator
          </a>
          .
        </p>
      )}
      <PolicyLinks />
    </StudioShell>
  );
}
