// @vitest-environment node
import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { GET, HEAD } from "./route";
const job = vi.hoisted(() => ({ run: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/checkout/http", () => ({ reconcileLiveOrders: job.run }));
vi.mock("@/lib/checkout/mode", () => ({ checkoutMode: () => "live" }));
vi.mock("@/lib/auth/service", () => ({
  createServiceClient: () => ({ rpc: job.rpc }),
  getServiceConfig: () => ({ url: "https://dmdmbypjaxbrmjtamogs.supabase.co" }),
}));
const request = (token = "a".repeat(32)) =>
  new Request("https://unit.invalid", {
    headers: { authorization: "Bearer " + token },
  });
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("CRON_SECRET", "a".repeat(32));
  vi.stubEnv("YUGMA_RECONCILIATION", "enabled");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
it("never touches orders on preview, HEAD, disabled or unauthorized requests", async () => {
  expect(HEAD().status).toBe(405);
  expect((await GET(request("b".repeat(32)))).status).toBe(401);
  vi.stubEnv("VERCEL_ENV", "preview");
  expect((await GET(request())).status).toBe(503);
  vi.stubEnv("YUGMA_RECONCILIATION", "disabled");
  expect((await GET(request())).status).toBe(204);
  expect(job.run).not.toHaveBeenCalled();
});
it("reports a backlog without exposing provider errors", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  job.run.mockResolvedValue({ failed: 0 });
  job.rpc.mockResolvedValue({
    data: { payments: 0, receipts: 0, preservations: 0, expired: 0, media: 0 },
  });
  expect((await GET(request())).status).toBe(200);
  job.rpc.mockResolvedValue({
    data: { payments: 0, receipts: 0, preservations: 0, expired: 0, media: 1 },
  });
  expect((await GET(request())).status).toBe(503);
  job.rpc.mockResolvedValue({ data: { media: "private detail" } });
  expect((await GET(request())).status).toBe(503);
  expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(
    "private detail",
  );
  job.run.mockRejectedValue(new Error("private detail"));
  expect(await (await GET(request())).text()).toBe("");
});

it("reports sanitized, timestamped job outcomes and prevents caching", async () => {
  const info = vi.spyOn(console, "info").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  job.run.mockResolvedValue({ failed: 0 });
  job.rpc.mockResolvedValue({
    data: { payments: 0, receipts: 0, preservations: 0, expired: 0, media: 0 },
  });
  const ok = await GET(request());
  expect(ok.headers.get("Cache-Control")).toContain("no-store");
  expect(JSON.parse(info.mock.calls[0][0])).toEqual({
    event: "yugma.job",
    job: "reconciliation",
    status: 200,
    at: expect.any(Number),
    durationMs: expect.any(Number),
  });
  job.run.mockRejectedValue(new Error("private detail"));
  expect((await GET(request())).status).toBe(503);
  expect(JSON.parse(error.mock.calls[0][0])).toEqual({
    event: "yugma.job",
    job: "reconciliation",
    status: 503,
    at: expect.any(Number),
    durationMs: expect.any(Number),
  });
});
