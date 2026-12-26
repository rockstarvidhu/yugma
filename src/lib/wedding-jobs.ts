import "server-only";
import { z } from "zod";
import { createServiceClient } from "@/lib/auth/service";
import { paymentReceiptConfig } from "@/lib/checkout/receipts";
import { sweepWedding } from "@/lib/media/sweep";

const notice = z.object({
  token: z.uuid(),
  recipient: z.email(),
  deletion_day: z.iso.date(),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
});
type Client = ReturnType<typeof createServiceClient>;
export async function notifyNext(client: Client) {
  const config = paymentReceiptConfig();
  if (
    !config ||
    config.sender !== "receipts@yugma.co.in" ||
    config.support !== "yugma.designs@gmail.com"
  )
    throw new Error("Check receipt configuration");
  const claim = await client.rpc("claim_wedding_notice").maybeSingle();
  if (claim.error) throw claim.error;
  if (!claim.data) return false;
  const { token, recipient, deletion_day, slug } = notice.parse(claim.data);
  const day = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeZone: "Asia/Kolkata",
  }).format(new Date(deletion_day + "T00:00:00+05:30"));
  const result = await fetch("https://api.resend.com/emails", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: "Bearer " + config.key,
      "Content-Type": "application/json",
      "Idempotency-Key": "wedding-preserved/" + token,
    },
    body: JSON.stringify({
      from: "YUGMA <" + config.sender + ">",
      to: [recipient],
      reply_to: config.support,
      subject: "Your YUGMA wedding invitation is now preserved",
      text: [
        "Your wedding invitation is now preserved as a memory of your special day. Customization is locked.",
        "Your loved ones can still view your invitation and photographs and respond to an open RSVP at https://www.yugma.co.in/i/" +
          slug,
        "At midnight India time at the start of " +
          day +
          ", three calendar months after your wedding, this link will stop working. We will permanently delete your invitation, photographs and associated RSVP data from YUGMA.",
        "Thank you for choosing YUGMA to share your special moments.",
      ].join("\n\n"),
    }),
  });
  if (
    !result.ok ||
    !z.object({ id: z.string().min(1) }).safeParse(await result.json()).success
  )
    throw new Error("Notification pending");
  const done = await client.rpc("complete_wedding_notice", { p_token: token });
  if (done.error) throw done.error;
  return true;
}
async function batch(work: () => Promise<boolean>) {
  let count = 0;
  while (count < 5 && (await work())) count++;
  return count;
}

export async function runPreservationEmails() {
  const client = createServiceClient();
  return batch(() => notifyNext(client));
}
export async function runWeddingCleanup(bucket: string) {
  const client = createServiceClient();
  const purge = batch(async () => {
    const next = await client.rpc("purge_due_wedding");
    if (next.error) throw next.error;
    return !!next.data;
  });
  const results = await Promise.allSettled([
    purge,
    // Include newly queued folders in this run even if a later purge failed.
    purge
      .catch(() => undefined)
      .then(() =>
        batch(async () => {
          const next = await client.rpc("claim_wedding_sweep");
          if (next.error) throw next.error;
          if (!next.data) return false;
          await sweepWedding(client, bucket, next.data);
          const complete = await client.rpc("complete_wedding_sweep", {
            p_id: next.data,
          });
          if (complete.error) throw complete.error;
          return true;
        }),
      ),
  ]);
  return {
    ok: results.every((r) => r.status === "fulfilled"),
    counts: results.map((r) => (r.status === "fulfilled" ? r.value : null)),
  };
}
