import type { Metadata } from "next";
import Link from "next/link";
import { AccountShell } from "@/components/account/AccountShell";
import { AccountNameForm } from "@/components/account/AccountNameForm";
import { readAccountHeader, requireAccountReader } from "@/lib/account/store";
import { customerAccountOrigin } from "@/lib/auth/customer-accounts";

export const metadata: Metadata = {
  title: "Account settings",
  description: "Manage your YUGMA account and sign-in preferences.",
  robots: { index: false, follow: false },
};
export default async function AccountPage() {
  await requireAccountReader("/account");
  const account = await readAccountHeader();
  return (
    <AccountShell
      current="/account"
      title="Account settings"
      description="Manage your profile and sign-in details."
    >
      <section
        className="ux-panel ux-settings-panel"
        aria-labelledby="profile-heading"
      >
        <h2 id="profile-heading">Profile information</h2>
        <AccountNameForm
          name={account?.name === "YUGMA account" ? undefined : account?.name}
          email={account?.email}
        />
      </section>
      <section
        className="ux-panel ux-settings-panel"
        aria-labelledby="password-heading"
      >
        <h2 id="password-heading">Password</h2>
        {customerAccountOrigin() ? (
          <>
            <p>We’ll send a verification link to your email address.</p>
            <Link className="yv4-button" href="/reset-password">
              Reset password
            </Link>
          </>
        ) : (
          <p>
            Password reset is currently unavailable.{" "}
            <Link href="/support">Contact support</Link> if you need access.
          </p>
        )}
      </section>
    </AccountShell>
  );
}
