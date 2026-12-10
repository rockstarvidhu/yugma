import type { Metadata } from "next";
import Link from "next/link";
import { StorefrontAccountPage } from "@/components/storefront/StorefrontAccountPage";
import { customerAccountOrigin } from "@/lib/auth/customer-accounts";
import { requireStudioUser } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Account settings",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const user = await requireStudioUser("/account");

  return (
    <StorefrontAccountPage title="Account settings">
      <section className="yv4-account-panel" aria-labelledby="account-details">
        <h2 id="account-details">Sign-in details</h2>
        {user.email && (
          <dl>
            <dt>Email address</dt>
            <dd>{user.email}</dd>
          </dl>
        )}
        {customerAccountOrigin() && (
          <Link
            href="/reset-password"
            className="yv4-button yv4-button--outline"
          >
            Reset password
          </Link>
        )}
      </section>
    </StorefrontAccountPage>
  );
}
