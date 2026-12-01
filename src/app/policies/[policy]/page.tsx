import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PolicyLinks } from "@/components/storefront/PolicyLinks";
import { StudioShell } from "@/components/studio/StudioShell";
import { checkoutMode } from "@/lib/checkout/mode";
import { livePolicyLinks } from "@/lib/customer-support";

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
    intro: "These terms describe the invitation staging trial.",
    sections: [
      [
        "Using the trial",
        "Use fictional invitation content and photos you have permission to share. Keep your sign-in details private. Demo invitations show sample content. A saved draft is visible to its owner.",
      ],
      [
        "Test checkout and sharing",
        "Razorpay Test Mode uses sample payment details and moves no money. When publishing is enabled, the owner can share the test invitation after YUGMA verifies the test receipt. Anyone with the link can open a published test invitation.",
      ],
      [
        "Staging availability",
        "Test invitations and links may be reset during staging. The trial does not place a commercial order or guarantee production hosting.",
      ],
    ],
  },
  "delivery-refunds": {
    title: "Delivery and refunds",
    intro: "What happens after a Razorpay Test Mode payment during staging.",
    sections: [
      [
        "Delivery",
        "Once YUGMA verifies the test receipt, review the saved invitation and publish it from Studio if staging publishing is enabled. Studio provides the guest link after publication. An authorized or processing payment is still awaiting verification.",
      ],
      [
        "Refunds",
        "Test Mode moves no money, so there is no payment to refund. A Test Mode refund or dispute made in Razorpay can disable guest access while the owner’s draft or receipt is kept for review.",
      ],
      [
        "Payment or link issues",
        "Check payment status from the existing checkout and contact YUGMA support if the status does not resolve. Include the reference and the status you see.",
      ],
    ],
  },
};

async function selectPolicy(params: PageProps<"/policies/[policy]">["params"]) {
  const { policy } = await params;
  if (!Object.hasOwn(policies, policy)) notFound();
  if (checkoutMode() === "live") {
    const url = livePolicyLinks()[policy as keyof typeof policies];
    if (!url) notFound();
    redirect(url);
  }
  return {
    path: `/policies/${policy}`,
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
  return (
    <StudioShell
      title={policy.title}
      back={
        <Link href="/support" className="studio-link">
          Support
        </Link>
      }
    >
      <p>
        <strong>Staging policy draft.</strong> {policy.intro}
      </p>
      {policy.sections.map(([heading, description]) => (
        <section key={heading} className="studio-panel grid gap-2">
          <h2 className="font-editorial text-2xl">{heading}</h2>
          <p>{description}</p>
        </section>
      ))}
      <PolicyLinks />
    </StudioShell>
  );
}
