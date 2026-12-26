// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST, HEAD } from "./route";
const job = vi.hoisted(() => ({ mode: vi.fn(), send: vi.fn() }));
vi.mock("@/lib/checkout/mode", () => ({ checkoutMode: job.mode }));
vi.mock("@/lib/checkout/receipts", () => ({
  paymentReceiptConfig: () => ({ jobSecret: "a".repeat(32) }),
  sendNextPaymentReceipt: job.send,
}));
const req = (token = "a".repeat(32)) =>
  new Request("https://unit.invalid", {
    headers: { Authorization: "Bearer " + token },
  });
vi.mock("@/lib/auth/service", () => ({
  getServiceConfig: () => ({ url: "https://dmdmbypjaxbrmjtamogs.supabase.co" }),
}));
afterEach(() => vi.unstubAllEnvs());
beforeEach(() => {
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("CRON_SECRET", "a".repeat(32));
  vi.stubEnv("YUGMA_RECEIPT_RETRIES", "enabled");
  vi.resetAllMocks();
  job.mode.mockReturnValue("live");
});
it("ignores HEAD, invalid credentials and test mode", async () => {
  expect(HEAD().status).toBe(405);
  expect((await GET(req("b".repeat(32)))).status).toBe(401);
  expect((await POST(req(""))).status).toBe(401);
  job.mode.mockReturnValue("test");
  expect((await GET(req())).status).toBe(503);
  expect(job.send).not.toHaveBeenCalled();
});
it("limits each authorized run and stops at an empty queue", async () => {
  job.send.mockResolvedValue(true);
  expect(await (await GET(req())).json()).toEqual({ sent: 3 });
  job.send.mockResolvedValue(false);
  expect(await (await POST(req())).json()).toEqual({ sent: 0 });
  expect(job.send).toHaveBeenCalledTimes(4);
});
it("signals transient failures without disclosing provider details", async () => {
  const logger = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    job.send.mockRejectedValue(new Error("provider detail"));
    const response = await GET(req());
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ sent: 0 });
  } finally {
    logger.mockRestore();
  }
});

it("never sends on preview or when disabled", async () => {
  vi.stubEnv("VERCEL_ENV", "preview");
  expect((await GET(req())).status).toBe(503);
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("YUGMA_RECEIPT_RETRIES", "disabled");
  expect((await POST(req())).status).toBe(204);
  expect(job.send).not.toHaveBeenCalled();
});
