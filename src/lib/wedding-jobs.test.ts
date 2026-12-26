// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import {
  notifyNext,
  runWeddingCleanup,
  runPreservationEmails,
} from "./wedding-jobs";
import { sweepWedding } from "./media/sweep";
import { GET } from "@/app/api/internal/wedding-retention/route";
import { GET as notices } from "@/app/api/internal/preservation-emails/route";
const client = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/service", () => ({
  createServiceClient: () => client,
  getServiceConfig: () => ({ url: "https://dmdmbypjaxbrmjtamogs.supabase.co" }),
}));
vi.mock("@/lib/checkout/mode", () => ({ checkoutMode: () => "live" }));
vi.mock("@/lib/checkout/receipts", () => ({
  paymentReceiptConfig: () => ({
    sender: "receipts@yugma.co.in",
    support: "yugma.designs@gmail.com",
    key: "dummy",
  }),
}));
const token = crypto.randomUUID();
const row = {
  token,
  recipient: "fake@example.invalid",
  slug: "fixture-only",
  deletion_day: "2028-02-29",
};
const claim = { maybeSingle: async () => ({ data: row }) };
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});
it("reuses one provider key after an ambiguous response and records only success", async () => {
  const send = vi
    .fn()
    .mockRejectedValueOnce(new Error("timeout"))
    .mockResolvedValueOnce(Response.json({ id: "synthetic" }));
  vi.stubGlobal("fetch", send);
  client.rpc
    .mockReturnValueOnce(claim)
    .mockReturnValueOnce(claim)
    .mockResolvedValueOnce({ error: null });
  const db = client as unknown as Parameters<typeof notifyNext>[0];
  await expect(notifyNext(db)).rejects.toThrow("timeout");
  expect(client.rpc).toHaveBeenCalledTimes(1);
  expect(await notifyNext(db)).toBe(true);
  expect(client.rpc).toHaveBeenLastCalledWith("complete_wedding_notice", {
    p_token: token,
  });
  for (const [, req] of send.mock.calls) {
    expect(req.headers["Idempotency-Key"]).toBe("wedding-preserved/" + token);
    const body = JSON.parse(req.body);
    expect(body.reply_to).toBe("yugma.designs@gmail.com");
    expect(body.from).toContain("receipts@yugma.co.in");
    expect(body.text).toContain("29 February 2028");
    expect(body.text).toContain("https://www.yugma.co.in/i/fixture-only");
  }
});
it("runs cleanup independently of delivery failure", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("no network")));
  client.rpc.mockImplementation((name) =>
    name === "claim_wedding_notice" ? claim : { data: null },
  );
  await expect(runPreservationEmails()).rejects.toThrow("no network");
  expect(client.rpc).toHaveBeenCalledTimes(1);
  expect(await runWeddingCleanup("synthetic")).toEqual({
    ok: true,
    counts: [0, 0],
  });
  expect(client.rpc).toHaveBeenCalledWith("purge_due_wedding");
  expect(client.rpc).toHaveBeenCalledWith("claim_wedding_sweep");
});
it("recovers a partially failed sweep without crossing invitation folders", async () => {
  const a = crypto.randomUUID(),
    b = crypto.randomUUID();
  const list = vi
    .fn()
    .mockResolvedValueOnce({ data: [{ name: a }, { name: b }] })
    .mockResolvedValueOnce({ data: [{ name: b }] })
    .mockResolvedValue({ data: [] });
  const remove = vi
    .fn()
    .mockResolvedValueOnce({ error: true })
    .mockResolvedValue({ error: null });
  const db = {
    storage: { from: () => ({ list, remove }) },
  } as unknown as Parameters<typeof sweepWedding>[0];
  await expect(sweepWedding(db, "fixture", token)).rejects.toThrow();
  await sweepWedding(db, "fixture", token);
  expect(remove).toHaveBeenLastCalledWith(["draft-media/" + token + "/" + b]);
  await expect(sweepWedding(db, "fixture", "../bad")).rejects.toThrow();
  expect(remove).toHaveBeenCalledTimes(2);
});
it("keeps the worker closed by default, outside Production and without a valid secret", async () => {
  const req = new Request("https://example.invalid/");
  expect((await GET(req)).status).toBe(204);
  vi.stubEnv("YUGMA_AUTOMATIC_DELETION", "enabled");
  vi.stubEnv("YUGMA_WEDDING_RETENTION", "enabled");
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("CRON_SECRET", "a".repeat(32));
  vi.stubEnv("SUPABASE_PRIVATE_MEDIA_BUCKET", "yugma-production-photos");
  expect((await GET(req)).status).toBe(503);
  vi.stubEnv("VERCEL_ENV", "production");
  expect((await GET(req)).status).toBe(401);
  expect(client.rpc).not.toHaveBeenCalled();
});

it("isolates notices and requires both deletion approvals", async () => {
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("CRON_SECRET", "a".repeat(32));
  vi.stubEnv("SUPABASE_PRIVATE_MEDIA_BUCKET", "yugma-production-photos");
  const req = new Request("https://example.invalid/", {
    headers: { Authorization: "Bearer " + "a".repeat(32) },
  });
  expect((await notices(req)).status).toBe(204);
  vi.stubEnv("YUGMA_PRESERVATION_EMAILS", "enabled");
  expect((await notices(new Request(req.url))).status).toBe(401);
  client.rpc
    .mockReturnValueOnce({ maybeSingle: async () => ({ data: null }) })
    .mockResolvedValue({ data: null });
  expect((await notices(req)).status).toBe(200);
  vi.stubEnv("YUGMA_WEDDING_RETENTION", "enabled");
  expect((await GET(req)).status).toBe(204);
  vi.stubEnv("YUGMA_WEDDING_RETENTION", "disabled");
  vi.stubEnv("YUGMA_AUTOMATIC_DELETION", "enabled");
  expect((await GET(req)).status).toBe(204);
  expect(client.rpc.mock.calls).toEqual([["claim_wedding_notice"]]);
  vi.stubEnv("YUGMA_WEDDING_RETENTION", "enabled");
  expect((await GET(req)).status).toBe(200);
  expect(client.rpc.mock.calls.slice(1)).toEqual([
    ["purge_due_wedding"],
    ["claim_wedding_sweep"],
  ]);
});
