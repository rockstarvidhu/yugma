// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { readCheckoutPrices } from "./checkout/catalogue";
import { readDraftTemplateKeys } from "./drafts/eligibility";

const api = vi.hoisted(() => ({
  read: vi.fn(),
  session: vi.fn(),
  key: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("./auth/server", () => ({
  getServerAuth: async () => ({ auth: { getSession: api.session } }),
  getStudioUser: async () => null,
}));
vi.mock("./auth/service", () => ({ canCreatePrivateDraft: () => true }));
vi.mock("./checkout/gateway", () => ({ getCheckoutKey: api.key }));
vi.mock("./checkout/mode", () => ({ checkoutMode: () => "test" }));
vi.mock("./eligible-listings", () => ({ readEligibleListings: api.read }));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

it("keeps eligibility separate from the active INR price checks", async () => {
  vi.stubEnv("CHECKOUT_STAGING_POLICIES", "true");
  api.key.mockReturnValue("test");
  api.session.mockResolvedValue({ data: { session: {} } });
  const valid = {
    registry_key: "noor",
    currency: "INR",
    status: "active",
    price_in_paise: 129900,
  };
  api.read.mockResolvedValue([
    valid,
    { ...valid, registry_key: "mazha", status: "inactive" },
    { ...valid, registry_key: "kalyani", currency: "USD" },
    { ...valid, registry_key: "all-of-us", price_in_paise: 99 },
  ]);
  expect(await readCheckoutPrices()).toEqual({ noor: 129900 });
  expect(await readDraftTemplateKeys()).toEqual([
    "noor",
    "mazha",
    "kalyani",
    "all-of-us",
  ]);
});
it("skips draft lookups for guests and prices when checkout is unavailable", async () => {
  api.session.mockResolvedValue({ data: { session: null } });
  vi.stubEnv("CHECKOUT_STAGING_POLICIES", "false");
  expect(await readCheckoutPrices()).toEqual({});
  expect(await readDraftTemplateKeys()).toEqual([]);
  expect(api.read).not.toHaveBeenCalled();
});
