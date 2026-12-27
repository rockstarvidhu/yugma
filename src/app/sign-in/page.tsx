import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/account/AuthFrame";
import { Button } from "@/components/ui/Button";
import { defaultAccountReturn } from "@/lib/auth/account-return";
import { getSupabaseConfig } from "@/lib/auth/client";
import {
  customerAccountOrigin,
  googleSignInOrigin,
} from "@/lib/auth/customer-accounts";
import { getServerAuth, getStudioUser } from "@/lib/auth/server";
import { customerReturnPath } from "@/lib/auth/studio-path";
import { signInWithGoogle } from "./actions";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to YUGMA to personalise invitations and return to your saved designs.",
  robots: { index: false, follow: false },
};

export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in">) {
  const query = await searchParams;
  const returnTo = customerReturnPath(query.next) ?? "";
  const signInUrl = `/sign-in?next=${encodeURIComponent(returnTo)}`;
  const registration = Boolean(customerAccountOrigin());
  const creating = registration && query.mode === "signup";
  const googleSignIn = !creating && Boolean(googleSignInOrigin());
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
          {creating && (
            <Link className="underline justify-self-start" href={signInUrl}>
              Already have an account? Sign in
            </Link>
          )}
          {registration && !creating && (
            <div>
              Don&rsquo;t have an account?{" "}
              <Link className="underline" href={`${signInUrl}&mode=signup`}>
                Sign up
              </Link>
            </div>
          )}
          {googleSignIn && (
            <form action={signInWithGoogle} className="grid gap-3">
              <div
                aria-hidden="true"
                className="flex items-center gap-3 text-sm"
              >
                <span className="h-px flex-1 bg-current opacity-25" />
                or
                <span className="h-px flex-1 bg-current opacity-25" />
              </div>
              <input type="hidden" name="next" value={returnTo} />
              <Button
                type="submit"
                variant="secondary"
                className="w-full gap-3 border! border-[var(--ux-line,#d8d1c5)]! bg-white! text-[var(--ux-primary,#173d29)]! hover:bg-[var(--ux-sage,#e0e8db)]!"
              >
                <svg
                  aria-hidden="true"
                  className="size-[18px]"
                  viewBox="0 0 48 48"
                >
                  <path
                    fill="#4285F4"
                    d="M43.61 24.46c0-1.36-.12-2.66-.35-3.92H24v7.42h11a9.4 9.4 0 0 1-4.08 6.16v5.12h6.6c3.87-3.57 6.09-8.83 6.09-14.78Z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 44c5.51 0 10.13-1.83 13.51-4.76l-6.6-5.12c-1.83 1.23-4.18 1.96-6.91 1.96-5.33 0-9.84-3.59-11.45-8.42H5.73v5.28A20 20 0 0 0 24 44Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M12.55 27.66a12 12 0 0 1 0-7.32v-5.28H5.73a20 20 0 0 0 0 17.88l6.82-5.28Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M24 11.92c3 0 5.69 1.03 7.81 3.06l5.85-5.85A19.43 19.43 0 0 0 24 4 20 20 0 0 0 5.73 15.06l6.82 5.28c1.61-4.83 6.12-8.42 11.45-8.42Z"
                  />
                </svg>
                Continue with Google
              </Button>
            </form>
          )}
          {query.google === "failed" && (
            <p role="alert">
              Couldn&rsquo;t sign in with Google. Try again or sign in with your
              email.
            </p>
          )}
          {query.confirmation === "failed" && (
            <p role="alert">
              This confirmation link couldn&rsquo;t be used. Try signing in or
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
