import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi, beforeEach } from "vitest";
import { catalogueItems } from "@/components/storefront/v4-catalogue";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import Home, { metadata } from "./page";
import BrandPreview from "./dev/brand/page";
import TemplatesPage, { metadata as catalogueMetadata } from "./templates/page";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/Button";
import { canCreatePrivateDraft } from "@/lib/auth/service";
import { readCheckoutPrices } from "@/lib/checkout/catalogue";
import { getRazorpayTestConfig } from "@/lib/checkout/gateway";

vi.mock("@/lib/account/store", () => ({
  readAccountHeader: async () => undefined,
}));
vi.mock("@/app/studio/actions", () => ({ signOut: vi.fn() }));
vi.mock("@/app/favourites/actions", () => ({ setFavourite: vi.fn() }));
vi.mock("@/lib/noor-preview", () => ({ noorPreviewEnabled: () => false }));
vi.mock("@/lib/drafts/eligibility", () => ({
  readDraftTemplateKeys: async () => [],
}));
vi.mock("@/lib/mazha-preview", () => ({
  studioTemplateVisible: ({ draftOnlyName }: { draftOnlyName?: string }) =>
    !draftOnlyName,
}));
vi.mock("@/lib/auth/client", () => ({ getSupabaseConfig: vi.fn(() => null) }));
vi.mock("@/lib/auth/server", () => ({
  getStudioUser: vi.fn(async () => null),
}));
vi.mock("@/lib/favourites", () => ({
  readFavouriteTemplateKeys: vi.fn(async () => []),
}));
vi.mock("@/lib/checkout/mode", () => ({ checkoutMode: () => "test" }));
vi.mock("@/lib/checkout/catalogue", () => ({
  readCheckoutPrices: vi.fn(async () => ({})),
}));
vi.mock("@/lib/auth/service", () => ({
  canCreatePrivateDraft: vi.fn(() => false),
}));
vi.mock("@/lib/checkout/gateway", () => ({
  getRazorpayTestConfig: vi.fn(() => null),
}));

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("YUGMA brand foundations", () => {
  it("identifies the homepage with the official wordmark and description", async () => {
    render(await Home());
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Every love story deserves its own world.",
      }),
    ).toBeInTheDocument();
    const header = screen.getByRole("banner");
    const mark = within(header).getByRole("link", { name: "YUGMA home" });
    expect(
      mark.querySelector('img[src="/brand/yugma-wordmark-ivory.svg"]'),
    ).toBeInTheDocument();
    expect(
      document.querySelector('.yv4-hero-card[data-place="center"]'),
    ).toHaveAttribute("href", "/templates/mazha");
    expect(
      screen.getByText("Artful, immersive and unmistakably yours."),
    ).toBeInTheDocument();
    expect(metadata.openGraph).toMatchObject({
      images: [{ url: "/brand/yugma-og-brand.png", width: 1200, height: 630 }],
    });
  });
  it("gives a linked emblem an accessible navigation name", () => {
    render(
      <BrandLogo variant="emblem" tone="sand" href="/" label="YUGMA home" />,
    );
    expect(screen.getByRole("link", { name: "YUGMA home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      "/brand/yugma-brandmark-ivory.svg",
    );
  });
  it("keeps the homepage price-free with Studio and Razorpay Test Mode configured", async () => {
    vi.mocked(canCreatePrivateDraft).mockReturnValue(true);
    vi.mocked(getRazorpayTestConfig).mockReturnValue({
      keyId: "rzp_test_Fixture",
      keySecret: "fixture-test-signing-secret",
    });

    render(await Home());
    const navigation = screen.getByRole("navigation", {
      name: "Main navigation",
    });
    expect(
      within(navigation).getByRole("link", { name: "Sign In" }),
    ).toHaveAttribute("href", "/sign-in?next=%2F");
    expect(
      screen.queryByText(/₹|one-time in Test Mode/i),
    ).not.toBeInTheDocument();
  });
  it("shows all sixteen launch prices including The Long Way", async () => {
    vi.mocked(readCheckoutPrices).mockResolvedValueOnce({ afterglow: 91200 });
    render(
      await TemplatesPage({
        params: Promise.resolve({}),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Explore templates",
      }),
    ).toBeVisible();
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(16);
    for (const card of cards) {
      const copy = card.querySelector(".yv4-card-description")?.textContent;
      expect(copy).toBeTruthy();
      expect(copy?.length).toBeLessThanOrEqual(42);
    }
    expect(screen.getByText("₹1,799")).toBeVisible();
    expect(screen.getAllByText("₹1,499")).toHaveLength(4);
    const vintage = screen
      .getByRole("heading", { name: "The Long Way" })
      .closest("article")!;
    expect(within(vintage).getByText("₹1,299")).toBeVisible();
    expect(
      vintage.querySelector(
        'a[href="/demo/the-long-way?personalize=1#preview-editor"]',
      ),
    ).toBeInTheDocument();
    const featured = [
      "mazha",
      "all-of-us",
      "under-the-same-sky",
      "nayanakavya",
      "the-long-way",
      "kalyani",
      "noor",
      "wedding-issue",
      "scribbled-with-love",
      "vow-in-velvet",
      "temple-vows",
      "after-hours",
      "wedding-gazette",
      "the-terrace",
      "contact-sheet",
      "baptism",
    ];
    expect(
      cards.map((card) =>
        card.querySelector("[data-artwork]")?.getAttribute("data-artwork"),
      ),
    ).toEqual(featured);
    for (const slug of featured) {
      expect(
        document.querySelector(`a[href="/templates/${slug}"]`),
      ).toBeInTheDocument();
      expect(
        document.querySelector(`a[href="/demo/${slug}"]`),
      ).toBeInTheDocument();
    }
    expect(
      document.querySelector('a[href*="afterglow"],a[href*="heirloom"]'),
    ).toBeNull();
    expect(screen.getAllByText("₹1,699")).toHaveLength(4);
    expect(screen.getAllByText("₹1,299")).toHaveLength(7);
    const kalyani = screen
      .getByRole("heading", { name: "Kalyani" })
      .closest("article")!;
    expect(within(kalyani).getByText("₹1,299")).toBeVisible();
    expect(
      within(kalyani).getByRole("link", { name: "Personalise" }),
    ).toHaveAttribute("href", "/demo/kalyani?personalize=1#preview-editor");
    expect(screen.queryByText(/one-time|launch price/i)).toBeNull();
    expect(catalogueMetadata.alternates?.canonical).toBe("/templates");
  });
  it("filters the catalogue to Heaven's Petal and links to personalisation", async () => {
    render(
      await TemplatesPage({
        params: Promise.resolve({}),
        searchParams: Promise.resolve({ theme: "Baptism" }),
      }),
    );
    const [card] = screen.getAllByRole("article");
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(
      within(card).getByRole("heading", { name: "Heaven's Petal" }),
    ).toBeVisible();
    expect(
      within(card).getByRole("link", { name: "Personalise" }),
    ).toHaveAttribute("href", "/demo/baptism?personalize=1#preview-editor");
    expect(
      within(card).getByRole("link", { name: "Explore Heaven's Petal" }),
    ).toHaveAttribute("href", "/templates/baptism");
    expect(
      within(card).getByRole("link", { name: "Live Demo" }),
    ).toHaveAttribute("href", "/demo/baptism");
  });
  it("excludes decorative logos from the accessible image list", () => {
    const { container } = render(<BrandLogo decorative />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
  it("does not submit a form by default and respects disabled controls", () => {
    render(
      <form>
        <Button disabled>Unavailable</Button>
      </form>,
    );
    const button = screen.getByRole("button", { name: "Unavailable" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toBeDisabled();
  });
  it("rejects the brand preview in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => BrandPreview()).toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });
  it("renders the brand reference in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    render(<BrandPreview />);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "A considered beginning.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "YUGMA ivory horizontal lockup" }),
    ).toBeInTheDocument();
  });
});

it("only shows a real saving below the same design's launch price outside preview", () => {
  const find = (price: number, test = false) =>
    catalogueItems(getStorefrontCatalogue(), { mazha: price }, [], {
      showLaunchPrices: true,
      test,
    }).find((x) => x.templateId === "mazha")?.comparison;
  expect(find(129900)).toEqual({ reference: 169900, percent: 23 });
  expect(find(169900)).toBeUndefined();
  expect(find(180000)).toBeUndefined();
  expect(find(129900, true)).toBeUndefined();
  expect(find(0)).toBeUndefined();
});
it("pairs each preview price with a labelled comparison and a whole percentage", async () => {
  vi.stubEnv("VERCEL_ENV", "preview");
  try {
    render(
      await TemplatesPage({
        params: Promise.resolve({}),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(screen.getByText(/Design preview only/)).toBeVisible();
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(16);
    for (const card of cards) {
      const value = (selector: string) =>
        Number(card.querySelector(selector)?.textContent?.replace(/\D/g, ""));
      const amount = value(".yv4-price strong"),
        reference = value(".yv4-price s");
      expect(reference).toBeGreaterThan(amount);
      expect(
        within(card).getByText(
          Math.floor((100 * (reference - amount)) / reference) + "% OFF",
        ),
      ).toBeVisible();
    }
  } finally {
    vi.unstubAllEnvs();
  }
});

it("compares only the configured template in production without changing its selling price", async () => {
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv(
    "YUGMA_REGULAR_PRICES_PAISE",
    JSON.stringify({
      mazha: 269900,
      "all-of-us": 169900,
      noor: 100000,
      kalyani: "199900",
    }),
  );
  try {
    render(
      await TemplatesPage({
        params: Promise.resolve({}),
        searchParams: Promise.resolve({}),
      }),
    );
    const card = screen
      .getByRole("heading", { name: "Mazha" })
      .closest("article")!;
    expect(within(card).getByText("₹1,699")).toBeVisible();
    expect(within(card).getByText("₹2,699")).toBeVisible();
    expect(within(card).getByText("37% OFF")).toBeVisible();
    expect(screen.getAllByText(/% OFF/)).toHaveLength(1);
    expect(screen.queryByText(/Design preview only/)).toBeNull();
  } finally {
    vi.unstubAllEnvs();
  }
});
