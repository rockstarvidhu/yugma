import type { Metadata } from "next";
import Link from "next/link";
import { StudioShell } from "@/components/studio/StudioShell";
import { PolicyLinks } from "@/components/storefront/PolicyLinks";

export const metadata: Metadata = {
  title: "Invitation support",
  description:
    "Get help with a private draft, Test Mode checkout, or a shared wedding invitation.",
  alternates: { canonical: "/support" },
};

export const dynamic = "force-dynamic";

export default function SupportPage() {
  const email = (
    process.env.STOREFRONT_SUPPORT_EMAIL || process.env.CHECKOUT_SUPPORT_EMAIL
  )?.trim();
  const mailbox =
    email && /^[^?&#\s@]+@[^?&#\s@]+\.[^?&#\s@]+$/.test(email)
      ? email
      : undefined;
  return (
    <StudioShell
      title="Invitation support"
      back={
        <Link href="/" className="studio-link">
          YUGMA home
        </Link>
      }
    >
      <section className="studio-panel grid gap-3">
        <h2 className="font-editorial text-2xl">Get in touch</h2>
        {mailbox ? (
          <a
            className="studio-link justify-self-start"
            href={`mailto:${mailbox}`}
          >
            {mailbox}
          </a>
        ) : (
          <p>
            For help during staging, contact the YUGMA teammate who invited you.
          </p>
        )}
        <p>
          Include the page you were on and what you expected to happen. Owners
          can include their draft or order reference. Keep passwords and payment
          details out of your message.
        </p>
      </section>
      <section className="studio-panel grid gap-3">
        <h2 className="font-editorial text-2xl">Common questions</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Find your saved invitations in{" "}
            <Link className="underline" href="/studio">
              Private Studio
            </Link>{" "}
            after signing in.
          </li>
          <li>
            If Test Mode checkout is still processing, reopen the same order and
            use Check payment status.
          </li>
          <li>
            If a guest link is unavailable, ask the invitation owner to check
            its status in Studio.
          </li>
        </ul>
      </section>
      <PolicyLinks />
    </StudioShell>
  );
}
