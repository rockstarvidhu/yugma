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
    title: "Terms",
    intro:
      "These terms apply to purchases of YUGMA digital wedding invitations.",
    sections: [
      [
        "Preview before you buy",
        "Open the template preview and review the design, layout, and available features before you pay. Buy the template only if it suits your celebration. Purchases are final for change of mind.",
      ],
      [
        "Publishing and guest access",
        "After payment is verified, you can review and publish your personalised invitation in Studio. Anyone with the guest link can open the invitation through the end of the day three calendar months after your wedding date, in your invitation’s time zone.",
      ],
      [
        "Invitation content",
        "Keep your account secure and use only photos and other content you have permission to share.",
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
      {!policy.isLive && (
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
      <PolicyLinks />
    </StudioShell>
  );
}
