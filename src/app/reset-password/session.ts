import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { recoveryCookie } from "@/lib/auth/customer-accounts";
import type { getServerAuth } from "@/lib/auth/server";
export async function finishRecovery(
  client: NonNullable<Awaited<ReturnType<typeof getServerAuth>>>,
) {
  const { data } = await client.auth.getClaims();
  const sessionId = data?.claims.session_id;
  if (typeof sessionId === "string") {
    (await cookies()).set(recoveryCookie, sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/reset-password",
      maxAge: 15 * 60,
    });
    redirect("/reset-password");
  }
}
