import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi, beforeEach } from "vitest";
import Home, { metadata } from "./page";
import BrandPreview from "./dev/brand/page";
import TemplatesPage, { metadata as catalogueMetadata } from "./templates/page";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/Button";
import { canCreatePrivateDraft } from "@/lib/auth/service";
import { readCheckoutPrices } from "@/lib/checkout/catalogue";
import { templateRegistry } from "@/templates/registry";
import { getRazorpayTestConfig } from "@/lib/checkout/gateway";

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
      document.querySelector('.yv4-hero-stage img[fetchpriority="high"]'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Immersive wedding invitations that feel personal, cinematic and unmistakably yours.",
      ),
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
      within(navigation).getByRole("link", { name: "Sign in" }),
    ).toHaveAttribute("href", "/sign-in");
    expect(
      screen.queryByText(/₹|one-time in Test Mode/i),
    ).not.toBeInTheDocument();
  });
  it("lists the designs and keeps preview-only templates free of test pricing", async () => {
    vi.mocked(readCheckoutPrices).mockResolvedValue({
      afterglow: 91200,
      "scribbled-with-love": 123400,
      mazha: 99900,
    });
    render(await TemplatesPage());
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Explore our invitation collection.",
      }),
    ).toBeVisible();
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(7);
    const nayanakavya = within(cards[5]);
    expect(
      nayanakavya.getByRole("link", { name: "Nayanakavya" }),
    ).toHaveAttribute("href", "/templates/nayanakavya");
    expect(
      nayanakavya.getByRole("link", { name: "Open Invitation" }),
    ).toHaveAttribute("href", "/demo/nayanakavya");
    expect(nayanakavya.queryByText(/Test Mode|₹/)).toBeNull();
    const nayanakavyaCover = nayanakavya.getByRole("img", {
      name: /Nayanakavya’s mobile cover/,
    });
    expect(nayanakavyaCover).toHaveAttribute("width", "430");
    expect(nayanakavyaCover).toHaveAttribute("height", "760");
    expect(
      new URL(
        nayanakavyaCover.getAttribute("src")!,
        "http://localhost",
      ).searchParams.get("url"),
    ).toBe("/templates/entre-nous/mobile-hero.webp");
    const mazha = within(cards[6]);
    expect(mazha.getByRole("link", { name: "Mazha" })).toHaveAttribute(
      "href",
      "/templates/mazha",
    );
    expect(mazha.getByText("Demo available")).toBeVisible();
    expect(
      mazha.getByRole("link", { name: "Open Invitation" }),
    ).toHaveAttribute("href", "/demo/mazha");
    expect(mazha.queryByRole("link", { name: "Edit Invitation" })).toBeNull();
    expect(mazha.queryByText(/Test Mode|₹/)).toBeNull();
    const mazhaCover = mazha.getByRole("img", { name: /Malayalam title/ });
    expect(
      new URL(
        mazhaCover.getAttribute("src")!,
        "http://localhost",
      ).searchParams.get("url"),
    ).toBe("/templates/mazha/revealed-hero.webp");

    expect(templateRegistry.get("mazha")?.draftOnlyName).toBe("Mazha");
    expect(
      within(cards[4]).getByRole("link", { name: "Mayura Mangalam" }),
    ).toHaveAttribute("href", "/templates/temple-vows");
    expect(
      within(cards[3]).getByRole("link", { name: "The Olive Letter" }),
    ).toHaveAttribute("href", "/templates/the-terrace");
    expect(
      within(cards[3]).getByRole("link", { name: "Open Invitation" }),
    ).toHaveAttribute("href", "/demo/the-terrace");
    const oliveCover = within(cards[3]).getByRole("img", {
      name: /Save the Date cover/,
    });
    const optimizedCoverUrl = new URL(
      oliveCover.getAttribute("src")!,
      "http://localhost",
    );
    expect(optimizedCoverUrl.searchParams.get("url")).toBe(
      "/templates/the-terrace/olive-letter-save-the-date.webp",
    );
    expect(
      within(cards[2]).getByRole("link", { name: "Vow in Velvet" }),
    ).toHaveAttribute("href", "/templates/vow-in-velvet");
    expect(
      within(cards[2]).getByRole("img", { name: /wedding countdown/ }),
    ).toHaveAttribute("src", "/templates/vow-in-velvet/cover.webp");
    expect(within(cards[2]).queryByText(/Test Mode|₹/)).toBeNull();
    expect(
      within(cards[1]).getByRole("link", { name: "Scribbled With Love" }),
    ).toHaveAttribute("href", "/templates/scribbled-with-love");
    expect(within(cards[1]).queryByText(/Test Mode|₹/)).toBeNull();
    expect(
      within(cards[1]).getByRole("link", { name: "Try Demo" }),
    ).toHaveAttribute("href", "/demo/scribbled-with-love");
    expect(
      within(cards[0]).getByRole("link", { name: "Heirloom sample" }),
    ).toHaveAttribute("href", "/demo/heirloom");
    expect(screen.getByText("₹912 one-time")).toBeVisible();
    expect(screen.getByText("in Test Mode")).toBeVisible();
    expect(
      within(cards[0]).getByRole("link", { name: "Try Demo" }),
    ).toHaveAttribute("href", "/demo/afterglow");
    expect(
      within(cards[0]).getByRole("link", { name: "Edit Invitation" }),
    ).toHaveAttribute("href", "/demo/afterglow?personalize=1#preview-editor");
    expect(catalogueMetadata.alternates?.canonical).toBe("/templates");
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
