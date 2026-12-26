import { scheduledJob } from "@/lib/scheduled-job";
import { runPreservationEmails } from "@/lib/wedding-jobs";
export const runtime = "nodejs";
export const maxDuration = 60;
export function HEAD() {
  return new Response(null, { status: 405 });
}
export function GET(request: Request) {
  return scheduledJob(
    "preservation-emails",
    request,
    process.env.YUGMA_PRESERVATION_EMAILS === "enabled",
    async () => {
      return Response.json({ sent: await runPreservationEmails() });
    },
  );
}
