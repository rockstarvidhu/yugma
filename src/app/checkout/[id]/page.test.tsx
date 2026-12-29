import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import CheckoutPage from "./page";

const mocks = vi.hoisted(() => ({
  mode: vi.fn<() => null | "live">(() => null),
  key: vi.fn(),
  read: vi.fn(),
  checkout: vi.fn(),
  session: vi.fn(async () => ({ id: "qa" })),
}));
vi.mock("@/lib/auth/service", () => ({
  canCreatePrivateDraft: () => true,
  createServiceClient: () => ({}),
}));
vi.mock("@/lib/checkout/gateway", () => ({ getCheckoutKey: mocks.key }));
vi.mock("@/lib/publish/store", () => ({ publishingMode: () => false }));
vi.mock("@/components/storefront/PolicyLinks", () => ({
  PolicyLinks: () => null,
}));
vi.mock("./CheckoutButton", () => ({
  CheckoutButton: () => <button>Mock payment</button>,
}));
vi.mock("@/lib/auth/server", () => ({
  requireStudioUser: mocks.session,
  getServerAuth: async () => ({}),
}));
vi.mock("@/lib/checkout/mode", () => ({ checkoutMode: mocks.mode }));
vi.mock("@/lib/checkout/store", () => ({
  loadCheckoutDraft: mocks.checkout,
  findTestOrder: async () => null,
  checkoutState: () => "ready",
}));
vi.mock("@/lib/drafts/store", () => ({ loadDraft: mocks.read }));

const id = "629f83d9-fa80-4ac5-900e-2c1c0e1c8df7";
const page = () =>
  CheckoutPage({
    params: Promise.resolve({ id }),
    searchParams: Promise.resolve({}),
  });

it("takes the owner back to their saved draft without requesting checkout", async () => {
  mocks.read.mockResolvedValueOnce({ id });
  render(await page());
  expect(mocks.session).toHaveBeenCalledWith("/checkout/" + id);
  expect(mocks.read).toHaveBeenCalledWith(
    expect.objectContaining({ ownerId: "qa" }),
    id,
  );
  expect(
    screen.getByRole("link", { name: "Return to Studio" }),
  ).toHaveAttribute("href", "/studio/" + id);
  expect(mocks.checkout).not.toHaveBeenCalled();
});

it("keeps missing and non-owner drafts private while sales are disabled", async () => {
  mocks.read.mockResolvedValueOnce(null);
  await expect(page()).rejects.toThrow(/404/);
  expect(mocks.checkout).not.toHaveBeenCalled();
});

const ceremony = {
  id: "first",
  title: "Wedding",
  venue: { name: "Garden", address: "Kochi" },
};
const data = {
  couple: { partnerOne: "A", partnerTwo: "B" },
  timeZone: "Asia/Kolkata",
};
const dated = { ...ceremony, startsAt: "2027-12-12T17:30:30.125+05:30" };
function liveDraft(templateKey: string, events: unknown[]) {
  mocks.mode.mockReturnValueOnce("live");
  mocks.read.mockResolvedValueOnce({
    id,
    templateKey,
    data: { ...data, events },
  });
  mocks.checkout.mockResolvedValueOnce({ amount: 169900, currency: "INR" });
}
it.each(getStorefrontCatalogue().map((t) => t.templateId))(
  "guides incomplete %s drafts back to Studio and allows corrected drafts",
  async (templateKey) => {
    liveDraft(templateKey, [
      ceremony,
      { ...dated, id: "second" },
      { ...dated, id: "third" },
    ]);
    const view = render(await page());
    expect(
      screen.getByText(/Ceremony 1: enter the start date and time/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Complete missing details" }),
    ).toHaveAttribute("href", "/studio/" + id + "?fix=checkout");
    expect(screen.queryByText(/temporarily unavailable/i)).toBeNull();
    expect(screen.queryByText("Mock payment")).toBeNull();
    liveDraft(templateKey, [
      dated,
      { ...dated, id: "second" },
      { ...dated, id: "third" },
    ]);
    mocks.key.mockReturnValueOnce("mock");
    view.rerender(await page());
    expect(screen.getByText("Mock payment")).toBeInTheDocument();
    expect(screen.queryByText("Complete missing details")).toBeNull();
    view.unmount();
  },
);
it("still reports genuine unavailability for a complete draft", async () => {
  liveDraft("all-of-us", [dated]);
  render(await page());
  expect(screen.getByText(/temporarily unavailable/i)).toBeInTheDocument();
});
