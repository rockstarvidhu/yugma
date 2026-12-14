"use server";

import { defaultAccountReturn } from "@/lib/auth/account-return";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  customerAccountOrigin,
  googleSignInOrigin,
} from "@/lib/auth/customer-accounts";
import { getServerAuth } from "@/lib/auth/server";
import { customerReturnPath } from "@/lib/auth/studio-path";

const credentialsSchema = z.object({
  email: z.string().trim().max(254).pipe(z.email()),
  password: z.string().min(1).max(1024),
});

export async function signIn(_error: string | null, formData: FormData) {
  const credentials = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!credentials.success) return "Enter your email address and password.";

  const client = await getServerAuth({ writeCookies: true });
  if (!client) return "Sign-in is currently unavailable.";

  const { data, error } = await client.auth.signInWithPassword(
    credentials.data,
  );
  if (error)
    return "We couldn’t sign you in. Check your details and try again.";

  redirect(
    customerReturnPath(formData.get("next")) ??
      (await defaultAccountReturn(client, data.user?.id)),
  );
}

export async function signInWithGoogle(formData: FormData) {
  const next = customerReturnPath(formData.get("next"));
  const origin = googleSignInOrigin();
  const client = origin && (await getServerAuth({ writeCookies: true }));
  if (origin && client) {
    const callback = new URL("/auth/confirm", origin);
    callback.searchParams.set("source", "google");
    if (next) callback.searchParams.set("next", next);

    const { data, error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.href, skipBrowserRedirect: true },
    });
    if (!error && data.url) redirect(data.url);
  }

  redirect(`/sign-in?next=${encodeURIComponent(next ?? "")}&google=failed`);
}

type SignUpState = { message: string; confirmed?: boolean } | null;

export async function signUp(
  _state: SignUpState,
  formData: FormData,
): Promise<SignUpState> {
  const origin = customerAccountOrigin();
  if (!origin) return { message: "Account creation is currently unavailable." };
  const credentials = credentialsSchema
    .extend({ password: z.string().min(8).max(1024) })
    .safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });
  if (!credentials.success)
    return {
      message:
        "Enter a valid email and a password with at least eight characters.",
    };
  const client = await getServerAuth({ writeCookies: true });
  if (!client) return { message: "Account creation is currently unavailable." };
  const next = customerReturnPath(formData.get("next"));
  const callback = new URL("/auth/confirm", origin);
  if (next) callback.searchParams.set("next", next);
  const { data, error } = await client.auth.signUp({
    ...credentials.data,
    options: { emailRedirectTo: callback.href },
  });
  if (error)
    return {
      message:
        "Couldn’t create the account. Check your details or try signing in.",
    };
  if (data.session)
    redirect(next ?? (await defaultAccountReturn(client, data.user?.id)));
  return {
    message:
      "Check your email for the confirmation link, then sign in to continue.",
    confirmed: true,
  };
}
