import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/account/AuthFrame";
import { defaultAccountReturn } from "@/lib/auth/account-return";
import { getSupabaseConfig } from "@/lib/auth/client";
import { customerAccountOrigin } from "@/lib/auth/customer-accounts";
import { getServerAuth, getStudioUser } from "@/lib/auth/server";
import { customerReturnPath } from "@/lib/auth/studio-path";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in">) {
  const query = await searchParams;
  const returnTo = customerReturnPath(query.next) ?? "";
  const registration = Boolean(customerAccountOrigin());
  const creating = registration && query.mode === "signup";
  const configured = Boolean(getSupabaseConfig());
  const user = configured && (await getStudioUser());
  if (user) {
    const client = await getServerAuth();
    redirect(
      returnTo || (client ? await defaultAccountReturn(client, user.id) : "/"),
    );
  }

  return (
    <AuthFrame
      title={creating ? "Create your YUGMA account" : "Sign in to YUGMA"}
      intro={
        creating
          ? "Start saving and managing your invitations."
          : "Welcome back. Enter your details to continue."
      }
    >
      {configured ? (
        <>
          <SignInForm
            key={String(creating)}
            returnTo={returnTo}
            creating={creating}
          />
          {registration && !creating && (
            <Link
              className="underline justify-self-start"
              href="/reset-password"
            >
              Forgot your password?
            </Link>
          )}
          {registration && (
            <Link
              className="underline justify-self-start"
              href={`/sign-in?next=${encodeURIComponent(returnTo)}${creating ? "" : "&mode=signup"}`}
            >
              {creating
                ? "Already have an account? Sign in"
                : "Create an account"}
            </Link>
          )}
          {query.confirmation === "failed" && (
            <p role="alert">
              This confirmation link couldn’t be used. Try signing in or
              creating an account again.
            </p>
          )}
        </>
      ) : (
        <p>Sign-in is currently unavailable.</p>
      )}
    </AuthFrame>
  );
}
