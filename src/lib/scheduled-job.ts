import { timingSafeEqual } from "node:crypto";
import { getServiceConfig } from "@/lib/auth/service";
import { checkoutMode } from "@/lib/checkout/mode";
type Job =
  | "preservation-emails"
  | "wedding-retention"
  | "payment-receipts"
  | "reconciliation";
export async function scheduledJob(
  name: Job,
  request: Request,
  enabled: boolean,
  work: () => Promise<Response>,
) {
  const start = Date.now();
  const finish = (response: Response) => {
    response.headers.set("Cache-Control", "private, no-store");
    if (response.status !== 204) {
      const log = response.ok ? console.info : console.error;
      log(
        JSON.stringify({
          event: "yugma.job",
          job: name,
          at: Date.now(),
          status: response.status,
          durationMs: Date.now() - start,
        }),
      );
    }
    return response;
  };
  const stop = (status: number) => finish(new Response(null, { status }));
  if (!enabled) return stop(204);
  try {
    const secret = process.env.CRON_SECRET?.trim();
    if (
      process.env.VERCEL_ENV !== "production" ||
      checkoutMode() !== "live" ||
      !secret ||
      secret.length < 32 ||
      getServiceConfig()?.url !== "https://dmdmbypjaxbrmjtamogs.supabase.co"
    )
      return stop(503);
    const expected = Buffer.from("Bearer " + secret),
      actual = Buffer.from(request.headers.get("authorization") ?? "");
    if (actual.length !== expected.length || !timingSafeEqual(expected, actual))
      return stop(401);
    return finish(await work());
  } catch {
    return stop(503);
  }
}
