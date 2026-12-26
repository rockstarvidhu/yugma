import { reconcileLiveOrders } from "@/lib/checkout/http";
import { z } from "zod";
import { scheduledJob } from "@/lib/scheduled-job";
import { createServiceClient } from "@/lib/auth/service";
const count = z.number().int().nonnegative();
const backlog = z.strictObject({
  receipts: count,
  preservations: count,
  expired: count,
  media: count,
  payments: count,
});
export const runtime = "nodejs";
export const maxDuration = 60;
export function HEAD() {
  return new Response(null, { status: 405 });
}
export async function GET(request: Request) {
  return scheduledJob(
    "reconciliation",
    request,
    process.env.YUGMA_RECONCILIATION === "enabled",
    async () => {
      const result = await reconcileLiveOrders();
      const { data: raw, error } =
        await createServiceClient().rpc("launch_job_backlog");
      const data = backlog.parse(raw);
      if (error) throw new Error("Backlog check unavailable");
      const alert = result.failed > 0 || Object.values(data).some((n) => n > 0);
      if (alert)
        console.error(
          JSON.stringify({
            event: "yugma.backlog",
            failed: result.failed,
            ...data,
          }),
        );
      return Response.json(
        { ...result, backlog: data },
        { status: alert ? 503 : 200, headers: { "Cache-Control": "no-store" } },
      );
    },
  );
}
