import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTemplateRegistry } from "@/templates/registry";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import TemplatePage from "@/app/templates/[slug]/page";
import { readDraftTemplateKeys } from "@/lib/drafts/eligibility";
import { readCheckoutPrices } from "@/lib/checkout/catalogue";
vi.mock("@/lib/drafts/eligibility", () => ({
  readDraftTemplateKeys: vi.fn(async () => []),
}));
vi.mock("@/lib/checkout/mode", () => ({ checkoutMode: () => "test" }));
vi.mock("@/lib/checkout/catalogue", () => ({
  readCheckoutPrices: vi.fn(async () => ({})),
}));
import { Storefront } from "./Storefront";
beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("Reference-led storefront", () => {
  it("renders the purpose, collection and every registered listing with real destinations", () => {
    const { container } = render(<Storefront />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /Cinematic digital\s*wedding invitations/i,
    );
    expect(
      screen.getByRole("heading", {
        name: "Wedding invitations that feel personal, cinematic and yours.",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", {
        name: "Find the one that feels like you.",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Explore Afterglow" }),
    ).toHaveAttribute("href", "/templates/afterglow");
    expect(container.querySelector(".home-product")).toBeNull();
    expect(getStorefrontCatalogue(createTemplateRegistry([]))).toEqual([]);
    for (const anchor of Array.from(
      container.querySelectorAll<HTMLAnchorElement>("a[href]"),
    )) {
      const url = new URL(anchor.href);
      if (url.pathname === "/" && url.hash)
        expect(container.querySelector(url.hash)).not.toBeNull();
    }
  });
  it("repeats the supplied forest wordmark and standalone mark only as decoration", () => {
    const { container } = render(<Storefront />);
    const bands = container.querySelectorAll(".signature-ribbon");
    expect(bands).toHaveLength(2);
    for (const band of bands) {
      const tone = band.classList.contains("ribbon-forest")
        ? "ivory"
        : "forest";
      expect(band).toHaveAttribute("aria-hidden", "true");
      for (const pair of band.querySelectorAll(".signature-pair")) {
        expect(
          Array.from(pair.querySelectorAll("img"), (img) =>
            img.getAttribute("src"),
          ),
        ).toEqual([
          `/brand/yugma-wordmark-${tone}.svg`,
          `/brand/yugma-brandmark-${tone}.svg`,
        ]);
      }
    }
    expect(screen.getByText("Two lives. One journey.")).toBeVisible();
  });
  it("keeps campaign art and concept cards out of the branded fallback", () => {
    const { container } = render(<Storefront photographic={false} />);
    expect(
      container.querySelector('[src^="/images/storefront/v3"]'),
    ).toBeNull();
    expect(screen.queryByText("Heritage")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Next invitation" }),
    ).toBeVisible();
    expect(screen.queryByRole("link", { name: /github/i })).toBeNull();
  });
  it("renders the public desktop and mobile art with non-purchasable concepts", () => {
    const { container } = render(<Storefront />);
    const art = container.querySelector(".home-hero-art")!;
    expect(art.querySelector("source")).toHaveAttribute(
      "srcset",
      "/images/storefront/v3/hero-wide.webp",
    );
    expect(art.querySelector("img")).toHaveAttribute(
      "src",
      "/images/storefront/v3/hero-portrait.webp",
    );
    expect(art.querySelector("img")).toHaveAttribute("fetchpriority", "high");
    expect(
      screen.getByRole("button", { name: "Previous invitation" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Next invitation" }),
    ).toBeEnabled();
    expect(screen.getAllByText("Coming soon")).toHaveLength(2);
    expect(
      screen.queryByRole("link", { name: /heritage|serenity/i }),
    ).toBeNull();
  });
  it("shows the server catalogue amount only on the private test product page", async () => {
    vi.stubEnv("YUGMA_STOREFRONT_PHOTO_PREVIEW", "1");
    vi.mocked(readDraftTemplateKeys).mockResolvedValueOnce(["afterglow"]);
    vi.mocked(readCheckoutPrices).mockResolvedValueOnce({ afterglow: 91700 });
    render(
      await TemplatePage({
        params: Promise.resolve({ slug: "afterglow" }),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(screen.getByText("₹917")).toBeVisible();
    expect(screen.getByText(/No money is charged/)).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Edit Invitation" }),
    ).toHaveAttribute("href", "/create/afterglow");
    expect(screen.getByRole("link", { name: "View Demo" })).toHaveAttribute(
      "href",
      "/demo/afterglow",
    );
  });
  it("keeps concept pages unavailable", async () => {
    await expect(
      TemplatePage({
        params: Promise.resolve({ slug: "heritage" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("404");
  });
  it("offers direct signed-out links and preserves signed-in Studio and support", () => {
    const view = render(<Storefront />);
    const nav = within(
      screen.getByRole("navigation", { name: "Main navigation" }),
    );
    expect(nav.getAllByRole("link")).toHaveLength(2);
    expect(nav.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/sign-in",
    );
    view.rerender(<Storefront signedIn supportEmail="team@example.test" />);
    expect(nav.getByRole("link", { name: "Studio" })).toHaveAttribute(
      "href",
      "/studio",
    );
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute(
      "href",
      "mailto:team@example.test",
    );
  });
});
