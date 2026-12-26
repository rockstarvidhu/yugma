import { timingSafeEqual } from "node:crypto";
import { getServiceConfig } from "@/lib/auth/service";
import { checkoutMode } from "@/lib/checkout/mode";
import { runWeddingJobs } from "@/lib/wedding-jobs";

export const runtime = "nodejs";
export const maxDuration = 60;
export function HEAD() {
  return new Response(null, { status: 405 });
}
export async function GET(request: Request) {
  if (
    process.env.VERCEL_ENV === "production" &&
    process.env.YUGMA_WEDDING_RETENTION !== "enabled"
  )
    return new Response(null, { status: 204 });
  const secret = process.env.CRON_SECRET?.trim();
  const bucket = process.env.SUPABASE_PRIVATE_MEDIA_BUCKET;
  if (
    process.env.YUGMA_WEDDING_RETENTION !== "enabled" ||
    process.env.VERCEL_ENV !== "production" ||
    checkoutMode() !== "live" ||
    !secret ||
    secret.length < 32 ||
    bucket !== "yugma-production-photos" ||
    getServiceConfig()?.url !== "https://dmdmbypjaxbrmjtamogs.supabase.co"
  )
    return new Response(null, { status: 503 });
  const expected = Buffer.from("Bearer " + secret);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  if (actual.length !== expected.length || !timingSafeEqual(expected, actual))
    return new Response(null, { status: 401 });
  const result = await runWeddingJobs(
    bucket,
    process.env.YUGMA_PRESERVATION_EMAILS === "enabled",
  );
  if (!result.ok) console.error("YUGMA wedding job failed", result.counts);
  return Response.json(result, {
    status: result.ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
