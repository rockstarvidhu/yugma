import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createTemplateRegistry } from "@/templates/registry";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import TemplatePage from "@/app/templates/[slug]/page";
import TemplatesPage from "@/app/templates/page";
import { readDraftTemplateKeys } from "@/lib/drafts/eligibility";
import { readCheckoutPrices } from "@/lib/checkout/catalogue";
import { Storefront } from "./Storefront";

vi.mock("@/lib/mazha-preview", () => ({
  studioTemplateVisible: ({ draftOnlyName }: { draftOnlyName?: string }) =>
    !draftOnlyName,
}));
vi.mock("@/lib/drafts/eligibility", () => ({
  readDraftTemplateKeys: vi.fn(async () => []),
}));
vi.mock("@/lib/checkout/mode", () => ({ checkoutMode: () => "test" }));
vi.mock("@/lib/checkout/catalogue", () => ({
  readCheckoutPrices: vi.fn(async () => ({})),
}));
afterEach(cleanup);

describe("V4 storefront", () => {
  it("uses registered templates and working section anchors", () => {
    const { container } = render(<Storefront />);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Every love story deserves its own world.",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", {
        name: "Find a world that feels like you.",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Explore Afterglow" }),
    ).toHaveAttribute("href", "/templates/afterglow");
    expect(getStorefrontCatalogue(createTemplateRegistry([]))).toEqual([]);
    expect(
      screen.queryByRole("link", { name: /noor|heritage|serenity/i }),
    ).toBeNull();
    for (const anchor of container.querySelectorAll<HTMLAnchorElement>(
      "a[href]",
    )) {
      const url = new URL(anchor.href);
      if (url.pathname === "/" && url.hash)
        expect(container.querySelector(url.hash)).not.toBeNull();
    }
  });
  it("cycles the hero manually and exposes a pause control", () => {
    render(<Storefront reviewNoor />);
    const gallery = screen.getByRole("group", { name: "Featured invitations" });
    expect(
      within(gallery).getByRole("link", { name: "Explore Mazha" }),
    ).toHaveAttribute("href", "/templates/mazha");
    fireEvent.keyDown(gallery, { key: "ArrowLeft" });
    expect(
      within(gallery).getByRole("link", {
        name: "Explore Noor (local preview)",
      }),
    ).toHaveAttribute("href", "/dev/noor");
    fireEvent.click(screen.getByRole("button", { name: "Next invitation" }));
    expect(
      within(gallery).getByRole("link", { name: "Explore Mazha" }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Pause atmosphere" }));
    expect(
      screen.getByRole("button", { name: "Resume atmosphere" }),
    ).toBeVisible();
  });
  it("updates the sample locally and restores the original names", () => {
    render(<Storefront />);
    fireEvent.change(screen.getByRole("textbox", { name: "Your name" }), {
      target: { value: "Uma" },
    });
    expect(screen.getByRole("heading", { name: "Uma & Neel" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Reset sample" }));
    expect(screen.getByRole("heading", { name: "Tara & Neel" })).toBeVisible();
  });
  it("reports the authoritative test price and keeps live demo and private creation separate", async () => {
    vi.mocked(readDraftTemplateKeys).mockResolvedValueOnce(["afterglow"]);
    vi.mocked(readCheckoutPrices).mockResolvedValueOnce({ afterglow: 91700 });
    render(
      await TemplatePage({
        params: Promise.resolve({ slug: "afterglow" }),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(screen.getAllByText(/₹917/)[0]).toBeVisible();
    expect(screen.getAllByText(/in Test Mode/)[0]).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Create in Studio" }),
    ).toHaveAttribute("href", "/create/afterglow");
    expect(screen.getByRole("link", { name: "Live Demo" })).toHaveAttribute(
      "href",
      "/demo/afterglow",
    );
  });
  it("keeps unlisted products unavailable", async () => {
    for (const slug of ["noor", "heritage", "heirloom"]) {
      await expect(
        TemplatePage({
          params: Promise.resolve({ slug }),
          searchParams: Promise.resolve({}),
        }),
      ).rejects.toThrow("404");
    }
  });
  it("filters the registry by URL, preserving independent demo links and empty states", async () => {
    const view = render(
      await TemplatesPage({
        searchParams: Promise.resolve({ style: "Illustrated", q: "Mazha" }),
      }),
    );
    expect(
      screen.getByRole("heading", { name: "1 template for “Mazha”" }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Open Invitation" }),
    ).toHaveAttribute("href", "/demo/mazha");
    view.rerender(
      await TemplatesPage({
        searchParams: Promise.resolve({ style: "Scrapbook", q: "Mazha" }),
      }),
    );
    expect(
      screen.getByRole("heading", { name: "No invitations found" }),
    ).toBeVisible();
  });
  it("offers signed-out access and preserves signed-in Studio and configured support", () => {
    const view = render(<Storefront />);
    const nav = within(
      screen.getByRole("navigation", { name: "Main navigation" }),
    );
    expect(nav.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/sign-in",
    );
    view.rerender(<Storefront signedIn supportEmail="team@example.test" />);
    expect(nav.getByRole("link", { name: "Your invitations" })).toHaveAttribute(
      "href",
      "/studio",
    );
    expect(
      screen.getByRole("link", { name: "team@example.test" }),
    ).toHaveAttribute("href", "mailto:team@example.test");
  });
});
