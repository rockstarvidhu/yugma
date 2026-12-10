"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  customerAccountOrigin,
  recoveryCookie,
} from "@/lib/auth/customer-accounts";
import { getServerAuth } from "@/lib/auth/server";

type RecoveryState = { message: string; sent?: boolean } | null;

export async function sendRecoveryEmail(
  _state: RecoveryState,
  formData: FormData,
): Promise<RecoveryState> {
  const origin = customerAccountOrigin();
  const email = z
    .string()
    .trim()
    .max(254)
    .pipe(z.email())
    .safeParse(formData.get("email"));
  if (!email.success) return { message: "Enter a valid email address." };
  const client = origin && (await getServerAuth({ writeCookies: true }));
  if (!origin || !client)
    return { message: "Password recovery is currently unavailable." };

  const { error } = await client.auth.resetPasswordForEmail(email.data, {
    redirectTo: new URL("/auth/recovery", origin).href,
  });
  if (error?.status && error.status >= 500)
    return { message: "We couldn’t send the email. Try again in a moment." };
  return {
    message:
      "If this address has an account, you’ll receive a reset link. Open it in the browser you used to request it.",
    sent: true,
  };
}

export async function resetPassword(
  _state: RecoveryState,
  formData: FormData,
): Promise<RecoveryState> {
  const origin = customerAccountOrigin();
  const client = origin && (await getServerAuth({ writeCookies: true }));
  const store = await cookies();
  const recoverySession = store.get(recoveryCookie)?.value;
  const result =
    recoverySession && client ? await client.auth.getClaims() : null;
  if (
    !client ||
    !result?.data ||
    result.data.claims.session_id !== recoverySession
  )
    redirect("/reset-password?link=invalid");

  const password = z
    .string()
    .min(8)
    .max(1024)
    .safeParse(formData.get("password"));
  if (!password.success) return { message: "Use at least eight characters." };
  if (password.data !== formData.get("confirmation"))
    return { message: "Enter the same password in both fields." };

  const { error } = await client.auth.updateUser({ password: password.data });
  if (error) return { message: "Choose a different password and try again." };
  store.set(recoveryCookie, "", { path: "/reset-password", maxAge: 0 });
  redirect("/templates");
}
