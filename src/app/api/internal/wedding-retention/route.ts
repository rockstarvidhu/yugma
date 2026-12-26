import { scheduledJob } from "@/lib/scheduled-job";
import { runWeddingCleanup } from "@/lib/wedding-jobs";
export const runtime = "nodejs";
export const maxDuration = 60;
export function HEAD() {
  return new Response(null, { status: 405 });
}
export function GET(request: Request) {
  return scheduledJob(
    "wedding-retention",
    request,
    process.env.YUGMA_WEDDING_RETENTION === "enabled" &&
      process.env.YUGMA_AUTOMATIC_DELETION === "enabled",
    async () => {
      const bucket = process.env.SUPABASE_PRIVATE_MEDIA_BUCKET;
      if (bucket !== "yugma-production-photos")
        return new Response(null, { status: 503 });
      const result = await runWeddingCleanup(bucket);
      return Response.json(result, { status: result.ok ? 200 : 503 });
    },
  );
}
