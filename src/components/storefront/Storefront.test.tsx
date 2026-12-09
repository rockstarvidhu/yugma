import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TemplatePage from "@/app/templates/[slug]/page";
import TemplatesPage from "@/app/templates/page";
import { readDraftTemplateKeys } from "@/lib/drafts/eligibility";
import { readCheckoutPrices } from "@/lib/checkout/catalogue";
import { Storefront } from "./Storefront";

vi.mock("@/lib/mazha-preview", () => ({ studioTemplateVisible: () => true }));
vi.mock("@/lib/drafts/eligibility", () => ({
  readDraftTemplateKeys: vi.fn(async () => []),
}));
vi.mock("@/lib/checkout/mode", () => ({ checkoutMode: () => "test" }));
vi.mock("@/lib/checkout/catalogue", () => ({
  readCheckoutPrices: vi.fn(async () => ({})),
}));
afterEach(cleanup);

describe("Final V4 storefront", () => {
  it("renders the collection, FAQ and only the approved header actions", () => {
    render(<Storefront />);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Every love story deserves its own world.",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Signature Collection" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Frequently asked questions" }),
    ).toBeVisible();
    expect(
      within(screen.getByRole("navigation", { name: "Main navigation" }))
        .getAllByRole("link")
        .map((el) => el.textContent),
    ).toEqual(["Templates", "Sign In"]);
    expect(screen.queryByRole("heading", { name: /Make it yours/ })).toBeNull();
    expect(
      screen.queryByRole("link", { name: /Afterglow|Heirloom/i }),
    ).toBeNull();
    expect(
      screen.getByRole("link", { name: "Explore Templates" }),
    ).toHaveAttribute("href", "/templates");
  });
  it("starts with Mazha in front and cycles to the real Noor product using the keyboard", () => {
    render(<Storefront />);
    const gallery = screen.getByRole("group", { name: "Featured invitations" });
    expect(
      within(gallery).getByRole("link", { name: /^Explore Mazha/ }),
    ).toBeVisible();
    fireEvent.keyDown(gallery, { key: "ArrowLeft" });
    expect(
      within(gallery).getByRole("link", { name: /Explore Noor/ }),
    ).toHaveAttribute("href", "/templates/noor");
    fireEvent.click(screen.getByRole("button", { name: "Pause atmosphere" }));
    expect(
      screen.getByRole("button", { name: "Resume atmosphere" }),
    ).toBeVisible();
  });
  it("takes visitors to the written steps and gives the video its own control", () => {
    render(<Storefront />);

    const guide = screen.getByRole("link", { name: "See How It Works" });
    expect(guide).toHaveAttribute("href", "#how-it-works");
    expect(guide).not.toHaveAttribute("aria-haspopup");

    const steps = screen.getByRole("region", { name: "How it works" });
    expect(steps).toHaveAttribute("id", "how-it-works");
    expect(
      within(steps).getByRole("button", { name: "Watch the video" }),
    ).toHaveAttribute("aria-haspopup", "dialog");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("displays Noor’s price and draft action solely when provided", async () => {
    vi.mocked(readDraftTemplateKeys).mockResolvedValueOnce(["noor"]);
    vi.mocked(readCheckoutPrices).mockResolvedValueOnce({ noor: 91700 });
    const props = {
      params: Promise.resolve({ slug: "noor" }),
      searchParams: Promise.resolve({}),
    };
    const view = render(await TemplatePage(props));
    expect(screen.getByText("₹917")).toBeVisible();
    expect(screen.getByText(/in Test Mode/)).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Create in Studio" }),
    ).toHaveAttribute("href", "/create/noor");
    expect(screen.getByRole("link", { name: "Live Demo" })).toHaveAttribute(
      "href",
      "/demo/noor",
    );
    view.rerender(await TemplatePage(props));
    expect(screen.queryByRole("link", { name: "Create in Studio" })).toBeNull();
    expect(screen.queryByText("₹917")).toBeNull();
  });
  it.each(["afterglow", "heirloom", "heritage"])(
    "returns 404 for inactive product %s",
    async (slug) => {
      await expect(
        TemplatePage({
          params: Promise.resolve({ slug }),
          searchParams: Promise.resolve({}),
        }),
      ).rejects.toThrow("404");
    },
  );
  it("searches and categorises active canonical templates and excludes retired search terms", async () => {
    const view = render(
      await TemplatesPage({
        params: Promise.resolve({}),
        searchParams: Promise.resolve({ language: "Arabic", theme: "Nikah" }),
      }),
    );
    expect(screen.getByRole("heading", { name: "1 template" })).toBeVisible();
    expect(screen.getByRole("link", { name: /Explore Noor/ })).toHaveAttribute(
      "href",
      "/templates/noor",
    );
    for (const q of ["afterglow", "heirloom"]) {
      view.rerender(
        await TemplatesPage({
          params: Promise.resolve({}),
          searchParams: Promise.resolve({ q }),
        }),
      );
      expect(
        screen.getByRole("heading", { name: "No invitations found" }),
      ).toBeVisible();
    }
  });
});
