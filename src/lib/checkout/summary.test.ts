// @vitest-environment node
import { expect, it, vi } from "vitest";
import { checkoutSummary, checkoutState } from "./store";
vi.mock("server-only", () => ({}));
vi.mock("./mode", () => ({ checkoutMode: () => "live" }));
function reader(row: unknown) {
  const query = {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    maybeSingle: async () => ({ data: row, error: null }),
  };
  return {
    query,
    read: () =>
      checkoutSummary(
        query as unknown as Parameters<typeof checkoutSummary>[0],
        "owner",
        "draft",
      ),
  };
}
const reservation = {
  status: "test_reserving",
  amount_paise: 200,
  currency: "INR",
  gateway_order_id: null,
};
it("uses only the owner's reserved total in the current mode without granting payment status", async () => {
  const { query, read } = reader(reservation);
  const result = await read();
  expect(query.eq.mock.calls).toEqual([
    ["payment_mode", "live"],
    ["owner_id", "owner"],
    ["invitation_id", "draft"],
  ]);
  expect(query.in.mock.calls[0][1]).toContain("test_reserving");
  expect(result.reservation?.amount_paise).toBe(200);
  expect(result.order).toBeNull();
  expect(checkoutState(result.order)).toBe("ready");
});
it("leaves normal catalogue checkout untouched", async () => {
  expect(await reader(null).read()).toEqual({ order: null, reservation: null });
});
it("keeps actual orders on the payment verification path", async () => {
  const row = {
    ...reservation,
    id: "629f83d9-fa80-4ac5-900e-2c1c0e1c8df7",
    status: "test_created",
    gateway_order_id: "order_abc",
    gateway_payment_id: null,
    test_entitlement: null,
    amount_paise: 169900,
  };
  const result = await reader(row).read();
  expect(result.order).toEqual(row);
  expect(result.reservation).toBeNull();
  expect(checkoutState(result.order)).toBe("pending");
});
it.each([
  { amount_paise: 0 },
  { currency: "USD" },
  { gateway_order_id: "order_wrong" },
])("rejects malformed reservations %o", async (change) => {
  await expect(reader({ ...reservation, ...change }).read()).rejects.toThrow();
});
