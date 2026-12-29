import { privatePhotoReference } from "@/lib/media/contract";
import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import CheckoutPage from "./page";

const mocks = vi.hoisted(() => ({
  mode: vi.fn<() => null | "live">(() => null),
  summary: vi.fn(),
  read: vi.fn(),
  checkout: vi.fn(),
  session: vi.fn(async () => ({ id: "qa" })),
}));
vi.mock("@/lib/auth/service", () => ({
  canCreatePrivateDraft: () => true,
  createServiceClient: () => ({}),
}));
vi.mock("@/lib/checkout/gateway", () => ({ getCheckoutKey: () => "mock" }));
vi.mock("@/lib/publish/store", () => ({ publishingMode: () => false }));
vi.mock("@/components/storefront/PolicyLinks", () => ({
  PolicyLinks: () => null,
}));
vi.mock("./CheckoutButton", () => ({
  CheckoutButton: ({ amount }: { amount: number }) => (
    <button>Pay {amount} paise</button>
  ),
}));
vi.mock("@/lib/auth/server", () => ({
  requireStudioUser: mocks.session,
  getServerAuth: async () => ({}),
}));
vi.mock("@/lib/checkout/mode", () => ({ checkoutMode: mocks.mode }));
vi.mock("@/lib/checkout/store", () => ({
  loadCheckoutDraft: mocks.checkout,
  checkoutSummary: mocks.summary,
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

it.each([
  [200, 200, "₹2"],
  [null, 169900, "₹1,699"],
] as const)(
  "displays the same total it passes to Razorpay for reservation %s",
  async (reserved, total, label) => {
    mocks.mode.mockReturnValueOnce("live");
    mocks.read.mockResolvedValueOnce({
      id,
      templateKey: "all-of-us",
      data: {
        coverImage: {
          src: privatePhotoReference("a1000000-0000-4000-8000-000000000001"),
          alt: "Cover",
        },
        gallery: Array.from({ length: 17 }, (_, position) => ({
          position,
          src: privatePhotoReference(
            "a1000000-0000-4000-8000-" + String(position + 2).padStart(12, "0"),
          ),
          alt: "Portrait",
        })),
        couple: { partnerOne: "Tara", partnerTwo: "Neel" },
        timeZone: "Asia/Kolkata",
        events: [
          {
            id: "ceremony",
            title: "Wedding",
            startsAt: "2027-01-15T17:30:00+05:30",
            venue: { name: "Garden", address: "Kochi" },
          },
        ],
      },
    });
    mocks.checkout.mockResolvedValueOnce({ amount: 169900, currency: "INR" });
    mocks.summary.mockResolvedValueOnce({
      order: null,
      reservation: reserved
        ? { amount_paise: reserved, currency: "INR" }
        : null,
    });
    const view = render(await page());
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Pay " + total + " paise" }),
    ).toBeInTheDocument();
    view.unmount();
  },
);

it("directs a new order without couple photos back to the editor", async () => {
  mocks.mode.mockReturnValueOnce("live");
  mocks.read.mockResolvedValueOnce({
    id,
    templateKey: "all-of-us",
    data: {
      timeZone: "Asia/Kolkata",
      couple: { partnerOne: "Tara", partnerTwo: "Neel" },
      events: [
        {
          id: "ceremony",
          title: "Wedding",
          startsAt: "2027-01-15T17:30:00+05:30",
          venue: { name: "Garden", address: "Kochi" },
        },
      ],
    },
  });
  mocks.checkout.mockResolvedValueOnce({ amount: 169900, currency: "INR" });
  mocks.summary.mockResolvedValueOnce({ order: null, reservation: null });
  render(await page());
  expect(
    screen.getByRole("link", { name: "Add your required photos in Studio" }),
  ).toHaveAttribute("href", "/studio/" + id);
  expect(screen.queryByRole("button", { name: /Pay / })).toBeNull();
  expect(screen.queryByText(/temporarily unavailable/)).toBeNull();
});
