import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  customerAccountOrigin,
  recoveryCookie,
} from "@/lib/auth/customer-accounts";
import { getServerAuth } from "@/lib/auth/server";

export async function GET(request: Request) {
  if (!customerAccountOrigin()) return new Response(null, { status: 404 });
  const query = new URL(request.url).searchParams;
  const code = query.get("code");
  if (code && code.length <= 256) {
    const client = await getServerAuth({ writeCookies: true });
    const flowId = query.get("sb_flow_id") ?? undefined;
    const result = await client?.auth.exchangeCodeForSession(code, { flowId });
    if (
      client &&
      result &&
      !result.error &&
      "redirectType" in result.data &&
      result.data.redirectType === "recovery"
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
  }
  redirect("/reset-password?link=invalid");
}
