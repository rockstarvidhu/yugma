import { timingSafeEqual } from "node:crypto";
import { createServiceClient, getServiceConfig } from "@/lib/auth/service";
import { checkoutMode } from "@/lib/checkout/mode";
import { reconcileLiveOrders } from "@/lib/checkout/http";
export const runtime = "nodejs";
export const maxDuration = 60;
export function HEAD() {
  return new Response(null, { status: 405 });
}
export async function GET(request: Request) {
  if (process.env.YUGMA_RECONCILIATION !== "enabled")
    return new Response(null, { status: 204 });
  const secret = process.env.CRON_SECRET?.trim();
  if (
    process.env.VERCEL_ENV !== "production" ||
    checkoutMode() !== "live" ||
    !secret ||
    secret.length < 32 ||
    getServiceConfig()?.url !== "https://dmdmbypjaxbrmjtamogs.supabase.co"
  )
    return new Response(null, { status: 503 });
  const a = Buffer.from(request.headers.get("authorization") ?? ""),
    b = Buffer.from("Bearer " + secret);
  if (a.length !== b.length || !timingSafeEqual(a, b))
    return new Response(null, { status: 401 });
  try {
    const result = await reconcileLiveOrders();
    const { data, error } =
      await createServiceClient().rpc("launch_job_backlog");
    if (error || !data) throw new Error("Backlog check unavailable");
    const alert =
      result.failed > 0 ||
      Object.values(data).some((n) => typeof n === "number" && n > 0);
    if (alert) console.error("YUGMA reconciliation backlog", result, data);
    return Response.json(
      { ...result, backlog: data },
      { status: alert ? 503 : 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    console.error("YUGMA reconciliation job failed");
    return new Response(null, { status: 503 });
  }
}
