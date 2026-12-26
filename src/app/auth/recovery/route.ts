import { finishRecovery } from "@/app/reset-password/session";
import { redirect } from "next/navigation";
import { customerAccountOrigin } from "@/lib/auth/customer-accounts";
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
      await finishRecovery(client);
    }
  }
  redirect("/reset-password?link=invalid");
}
