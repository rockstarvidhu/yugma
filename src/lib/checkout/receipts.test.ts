// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { sendNextPaymentReceipt } from "./receipts";

const mocks = vi.hoisted(() => ({
  price: vi.fn(),
  rpc: vi.fn(),
  fetch: vi.fn<typeof fetch>(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/service", () => ({
  createServiceClient: () => ({
    rpc: mocks.rpc,
    from: () => ({ select: () => ({ eq: () => ({ single: mocks.price }) }) }),
  }),
}));

const orderId = "00112233-4455-6677-8899-aabbccddeeff";

beforeEach(() => {
  vi.stubEnv("YUGMA_PAYMENT_MODE", "live");
  vi.stubEnv("SITE_URL", "https://invites.example.test");
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("STAGING_INVITATION_PUBLISHING", "false");
  vi.stubEnv("CHECKOUT_STAGING_POLICIES", "false");
  vi.stubEnv("STOREFRONT_SUPPORT_EMAIL", "yugma.designs@gmail.com");
  vi.stubEnv("RESEND_API_KEY", "re_fixture");
  vi.stubEnv("YUGMA_RECEIPT_FROM", "receipts@yugma.co.in");
  vi.stubEnv(
    "YUGMA_RECEIPT_JOB_SECRET",
    "fixture-receipt-job-secret-123456789",
  );
  vi.stubGlobal("fetch", mocks.fetch);
  mocks.price.mockResolvedValue({ data: { promo_original_paise: null } });
  mocks.rpc.mockImplementation((name: string) => {
    if (name === "complete_payment_receipt") return { error: null };
    return {
      maybeSingle: async () => ({
        data: {
          order_id: orderId,
          recipient: "buyer@example.test",
          template_key: "mazha",
          amount_paise: 169900,
          currency: "INR",
          order_reference: "order_YugmaFixture",
          payment_reference: "pay_YugmaFixture",
          verified_at: "2026-12-10T08:30:00Z",
        },
        error: null,
      }),
    };
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it("emails the confirmed buyer a receipt and records the provider confirmation", async () => {
  mocks.fetch.mockResolvedValue(Response.json({ id: "email-fixture" }));
  await expect(sendNextPaymentReceipt(orderId)).resolves.toBe(true);
  const [url, request] = mocks.fetch.mock.calls[0];
  expect(url).toBe("https://api.resend.com/emails");
  expect(new Headers(request?.headers).get("idempotency-key")).toBe(
    `payment-receipt/${orderId}`,
  );
  const email = JSON.parse(String(request?.body));
  expect(email).toMatchObject({
    to: ["buyer@example.test"],
    reply_to: "yugma.designs@gmail.com",
    attachments: [{ filename: "YUGMA-payment-receipt.txt" }],
  });
  const receipt = Buffer.from(
    email.attachments[0].content,
    "base64",
  ).toString();
  expect(receipt).toContain("Mazha");
  expect(receipt).toContain("₹1,699.00 (INR)");
  expect(receipt).toContain("pay_YugmaFixture");
  expect(mocks.rpc).toHaveBeenLastCalledWith("complete_payment_receipt", {
    p_order_id: orderId,
    p_provider_id: "email-fixture",
  });
});

it("includes both the saved price and discount in a promo receipt", async () => {
  mocks.price.mockResolvedValue({ data: { promo_original_paise: 339800 } });
  mocks.fetch.mockResolvedValue(Response.json({ id: "email-fixture" }));
  await sendNextPaymentReceipt(orderId);
  const body = JSON.parse(String(mocks.fetch.mock.calls[0][1]?.body));
  expect(body.text).toContain("Original price: ₹3,398.00");
  expect(body.text).toContain("Promo discount (50%): −₹1,699.00");
});
it("leaves a failed provider request pending for retry", async () => {
  mocks.fetch.mockResolvedValue(new Response(null, { status: 503 }));
  await expect(sendNextPaymentReceipt()).rejects.toThrow("503");
  expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith("claim_payment_receipt", {
    p_order_id: null,
  });
});

it("sends no emails in Razorpay Test Mode", async () => {
  vi.stubEnv("YUGMA_PAYMENT_MODE", "test");
  await expect(sendNextPaymentReceipt(orderId)).resolves.toBe(false);
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(mocks.fetch).not.toHaveBeenCalled();
});
