import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import CheckoutPage from "./page";

const mocks = vi.hoisted(() => ({
  read: vi.fn(),
  checkout: vi.fn(),
  session: vi.fn(async () => ({ id: "qa" })),
}));
vi.mock("@/lib/auth/service", () => ({}));
vi.mock("@/lib/checkout/gateway", () => ({}));
vi.mock("@/lib/publish/store", () => ({}));
vi.mock("@/components/storefront/PolicyLinks", () => ({}));
vi.mock("./CheckoutButton", () => ({}));
vi.mock("@/lib/auth/server", () => ({
  requireStudioUser: mocks.session,
  getServerAuth: async () => ({}),
}));
vi.mock("@/lib/checkout/mode", () => ({ checkoutMode: () => null }));
vi.mock("@/lib/checkout/store", () => ({
  loadCheckoutDraft: mocks.checkout,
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
