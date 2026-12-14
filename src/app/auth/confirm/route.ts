import { defaultAccountReturn } from "@/lib/auth/account-return";
import { redirect } from "next/navigation";
import { customerAccountOrigin } from "@/lib/auth/customer-accounts";
import { getServerAuth } from "@/lib/auth/server";
import { customerReturnPath } from "@/lib/auth/studio-path";

export async function GET(request: Request) {
  if (!customerAccountOrigin()) return new Response(null, { status: 404 });
  const query = new URL(request.url).searchParams;
  const code = query.get("code");
  const next = customerReturnPath(query.get("next"));
  if (code && code.length <= 256) {
    const client = await getServerAuth({ writeCookies: true });
    const flowId = query.get("sb_flow_id") ?? undefined;
    const result = await client?.auth.exchangeCodeForSession(code, { flowId });
    if (client && result && !result.error)
      redirect(
        next ?? (await defaultAccountReturn(client, result.data.user?.id)),
      );
  }
  const error = query.get("source") === "google" ? "google" : "confirmation";
  redirect(`/sign-in?next=${encodeURIComponent(next ?? "")}&${error}=failed`);
}
