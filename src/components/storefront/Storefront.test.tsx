import { FavouriteButton } from "./FavouriteButton";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TemplatePage from "@/app/templates/[slug]/page";
import TemplatesPage from "@/app/templates/page";
import { readDraftTemplateKeys } from "@/lib/drafts/eligibility";
import { readCheckoutPrices } from "@/lib/checkout/catalogue";
import { readAccountHeader } from "@/lib/account/store";
import { setFavourite } from "@/app/favourites/actions";
import { Storefront } from "./Storefront";

vi.mock("@/lib/account/store", () => ({
  readAccountHeader: vi.fn(async () => undefined),
}));
vi.mock("@/app/studio/actions", () => ({ signOut: vi.fn() }));
vi.mock("@/app/favourites/actions", () => ({ setFavourite: vi.fn() }));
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
      screen.getByRole("heading", {
        name: "Different stories. Different worlds.",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "A few things you might wonder." }),
    ).toBeVisible();
    expect(
      within(screen.getByRole("navigation", { name: "Main navigation" }))
        .getAllByRole("link")
        .map((el) => el.textContent),
    ).toEqual(["Templates", "Sign In"]);
    expect(screen.queryByText(/₹/)).toBeNull();
    expect(
      screen.queryByRole("link", { name: /Afterglow|Heirloom/i }),
    ).toBeNull();
    expect(
      screen.getByRole("link", { name: "Explore Templates" }),
    ).toHaveAttribute("href", "/templates");
  });
  it("starts with Mazha in front and cycles to the real Nayanakavya product using the keyboard", () => {
    render(<Storefront />);
    for (const [slug, path] of [
      ["mazha", "/invitations/mazha/monsoon/showcase.webp"],
      ["the-long-way", "/the-long-way/web/nina-jai-hero.webp"],
    ]) {
      const covers = document.querySelectorAll(
        `[data-artwork="${slug}"][data-hero] img`,
      );
      expect(covers).toHaveLength(2);
      for (const image of covers)
        expect(decodeURIComponent(image.getAttribute("src") ?? "")).toContain(
          path,
        );
    }
    const gallery = screen.getByRole("group", { name: "Featured invitations" });
    expect(
      within(gallery).getByRole("link", { name: /^Explore Mazha/ }),
    ).toBeVisible();
    fireEvent.keyDown(gallery, { key: "ArrowLeft" });
    expect(
      within(gallery).getByRole("link", { name: /Explore Nayanakavya/ }),
    ).toHaveAttribute("href", "/templates/nayanakavya");
    expect(screen.queryByRole("button", { name: "Pause motion" })).toBeNull();
    fireEvent.click(
      within(screen.getByRole("main")).getByRole("button", {
        name: "Pause homepage motion",
      }),
    );
    expect(
      screen.getByRole("button", { name: "Resume homepage motion" }),
    ).toBeVisible();
    expect(
      within(screen.getByRole("contentinfo")).queryByRole("button"),
    ).toBeNull();
  });
  it("offers the explainer beneath the animated example without loading video by default", () => {
    render(<Storefront />);

    const guide = screen.getByRole("link", { name: "See How It Works" });
    expect(guide).toHaveAttribute("href", "#how-it-works");
    expect(guide).not.toHaveAttribute("aria-haspopup");

    const steps = screen.getByRole("region", {
      name: "From your story to their screens.",
    });
    expect(steps).toHaveAttribute("id", "how-it-works");
    expect(
      within(steps).getByRole("heading", { name: "Make it yours" }),
    ).toBeVisible();
    expect(
      within(steps).getByRole("button", { name: "Watch the video" }),
    ).toHaveAttribute("aria-haspopup", "dialog");
    expect(within(steps).queryByRole("dialog")).toBeNull();
    expect(
      within(screen.getByRole("contentinfo")).queryByRole("button", {
        name: "Watch the video",
      }),
    ).toBeNull();
    const edit = within(steps).getByRole("button", { name: "Make it yours" });
    fireEvent.click(edit);
    expect(edit).toHaveAttribute("aria-pressed", "true");
    expect(steps.querySelector(".hp-edit")).toHaveAttribute(
      "data-current",
      "true",
    );
    expect(steps.querySelector("form, input, video")).toBeNull();
  });
  it("cycles through six signature designs independently of the hero", () => {
    render(<Storefront />);
    const rail = screen.getByRole("group", { name: "Signature invitations" });
    expect(rail.querySelectorAll("li")).toHaveLength(6);
    expect(rail.querySelector("a")).toBeNull();
    const heading = within(rail).getByRole("heading");
    expect(heading).toHaveTextContent("Under the Same Sky");
    fireEvent.click(
      within(rail).getByRole("button", { name: "Centre All of Us" }),
    );
    expect(within(rail).getByRole("heading")).toHaveTextContent("All of Us");
    const centre = rail.querySelector('[data-slot="0"]')!;
    expect(centre.querySelector("button,a")).toBeNull();
    fireEvent.click(centre);
    expect(within(rail).getByRole("heading")).toHaveTextContent("All of Us");
    fireEvent.keyDown(rail, { key: "ArrowLeft" });
    fireEvent.keyDown(rail, { key: "ArrowLeft" });
    expect(within(rail).getByRole("heading")).toHaveTextContent("The Long Way");
    fireEvent.click(
      within(rail).getByRole("button", { name: "Next invitation" }),
    );
    expect(within(rail).getByRole("heading")).toHaveTextContent(
      "Under the Same Sky",
    );
    expect(
      screen.getByRole("link", { name: "Explore Invitations" }),
    ).toHaveAttribute("href", "/templates");
    expect(screen.getByText(/three calendar months/)).toBeInTheDocument();
  });
  it("shows account controls and saved designs on the signed-in catalogue", async () => {
    vi.mocked(readAccountHeader).mockResolvedValueOnce({
      name: "Fictional Couple",
      email: "couple@example.test",
      initials: "FC",
      wishlist: ["mazha"],
      collectionsAvailable: true,
    });
    render(
      await TemplatesPage({
        params: Promise.resolve({}),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(
      within(screen.getByRole("contentinfo")).getByText(
        "The joy of letting them know.",
      ),
    ).toBeVisible();
    const navigation = within(
      screen.getByRole("navigation", { name: "Main navigation" }),
    );
    expect(navigation.queryByRole("link", { name: "Sign In" })).toBeNull();
    expect(navigation.getByRole("link", { name: /Wishlist/ })).toHaveAttribute(
      "href",
      "/favourites",
    );
    expect(navigation.getByRole("link", { name: /My cart/ })).toHaveAttribute(
      "href",
      "/cart",
    );
    const account = screen.getByLabelText("Account menu");
    fireEvent.click(account);
    expect(
      navigation.getByRole("link", { name: "Account settings" }),
    ).toHaveAttribute("href", "/account");
    expect(
      navigation.getByRole("link", { name: "My invitations" }),
    ).toHaveAttribute("href", "/studio");
    expect(navigation.getByRole("button", { name: "Sign out" })).toBeVisible();
    fireEvent.keyDown(account, { key: "Escape" });
    expect(account).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getByRole("button", { name: /remove Mazha from favourites/i }),
    ).toHaveAttribute("aria-pressed", "true");
    vi.mocked(setFavourite).mockResolvedValueOnce(
      "Sign in to save your favourites.",
    );
    for (const [slug, names, file] of [
      ["mazha", "Leela & Ravi", "/invitations/mazha/monsoon/catalogue.webp"],
      ["noor", "Zayn & Aisha", "/templates/noor/zayn-aisha-card.webp"],
      ["the-long-way", "Nina & Jai", "/the-long-way/web/nina-jai-card.webp"],
    ]) {
      const cover = document.querySelector(`[data-artwork="${slug}"]`);
      expect(cover?.getAttribute("aria-label")).toContain(names);
      expect(
        decodeURIComponent(
          cover?.querySelector("img")?.getAttribute("src") ?? "",
        ),
      ).toContain(file);
    }
    const heart = screen.getByRole("button", {
      name: /save All of Us to favourites/i,
    });
    fireEvent.click(heart);
    expect(heart).toHaveAttribute("aria-pressed", "true");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Sign in to save your favourites.",
    );
    await waitFor(() => expect(heart).toHaveAttribute("aria-pressed", "false"));
  });
  it.each([false, true])(
    "uses the same Personalise destination from listing and details (signed in: %s)",
    async (signedIn) => {
      vi.mocked(readDraftTemplateKeys)
        .mockResolvedValueOnce(["scribbled-with-love"])
        .mockResolvedValueOnce(["scribbled-with-love"]);
      if (signedIn) {
        const account = {
          name: "Fictional Couple",
          initials: "FC",
          wishlist: [],
          collectionsAvailable: true,
        };
        vi.mocked(readAccountHeader)
          .mockResolvedValueOnce(account)
          .mockResolvedValueOnce(account);
      }
      const target = signedIn
        ? "/create/scribbled-with-love"
        : "/sign-in?next=%2Fcreate%2Fscribbled-with-love";
      const view = render(
        await TemplatesPage({
          params: Promise.resolve({}),
          searchParams: Promise.resolve({}),
        }),
      );
      const card = screen
        .getByRole("heading", { name: "Scribbled With Love" })
        .closest("article")!;
      expect(
        within(card).getByRole("link", { name: "Personalise" }),
      ).toHaveAttribute("href", target);
      view.rerender(
        await TemplatePage({
          params: Promise.resolve({ slug: "scribbled-with-love" }),
          searchParams: Promise.resolve({}),
        }),
      );
      expect(
        within(
          screen.getByRole("region", { name: "Scribbled With Love" }),
        ).getByRole("link", { name: "Personalise" }),
      ).toHaveAttribute("href", target);
    },
  );
  it("displays The Long Way's ₹1,299 launch price in the catalogue and product details", async () => {
    const view = render(
      await TemplatesPage({
        params: Promise.resolve({}),
        searchParams: Promise.resolve({}),
      }),
    );
    const card = screen
      .getByRole("heading", { name: "The Long Way" })
      .closest("article")!;
    expect(within(card).getByText("₹1,299")).toBeVisible();
    view.rerender(
      await TemplatePage({
        params: Promise.resolve({ slug: "the-long-way" }),
        searchParams: Promise.resolve({}),
      }),
    );
    const details = screen.getByRole("region", { name: "The Long Way" });
    expect(within(details).getByText("₹1,299")).toBeVisible();
    expect(
      view.container
        .querySelector(".ux-preview-phone img")
        ?.getAttribute("src"),
    ).toContain("nina-jai-phone.webp");
    expect(
      within(details).getByRole("link", { name: "Personalise" }),
    ).toHaveAttribute("href", "/sign-in?next=%2Fcreate%2Fthe-long-way");
  });
  it.each(["noor", "mazha"])(
    "shows the checkout price for %s when available and its launch price otherwise",
    async (slug) => {
      vi.mocked(readAccountHeader).mockResolvedValueOnce({
        name: "Sample",
        email: "sample@example.test",
        initials: "S",
        wishlist: [],
        collectionsAvailable: true,
      });
      vi.mocked(readDraftTemplateKeys).mockResolvedValueOnce([slug]);
      vi.mocked(readCheckoutPrices).mockResolvedValueOnce({ [slug]: 91700 });
      const props = {
        params: Promise.resolve({ slug }),
        searchParams: Promise.resolve({}),
      };
      const view = render(await TemplatePage(props));
      expect(
        decodeURIComponent(
          view.container
            .querySelector(".ux-preview-phone img")
            ?.getAttribute("src") ?? "",
        ),
      ).toContain(
        slug === "mazha"
          ? "/invitations/mazha/monsoon/keepsake.webp"
          : "/templates/noor/zayn-aisha-phone.webp",
      );
      expect(screen.getByText("₹917")).toBeVisible();
      expect(
        screen.getByText("One-time test payment. No money is charged."),
      ).toBeVisible();
      expect(
        within(
          screen.getByRole("region", { name: new RegExp(slug, "i") }),
        ).getByRole("link", { name: "Personalise" }),
      ).toHaveAttribute("href", "/create/" + slug);
      expect(
        within(
          screen.getByRole("region", { name: new RegExp(slug, "i") }),
        ).getByRole("link", { name: "Live Demo" }),
      ).toHaveAttribute("href", "/demo/" + slug);
      view.rerender(await TemplatePage(props));
      expect(
        within(
          screen.getByRole("region", { name: new RegExp(slug, "i") }),
        ).getByRole("link", { name: "Personalise" }),
      ).toHaveAttribute("href", "/sign-in?next=%2Fcreate%2F" + slug);
      expect(screen.queryByText("₹917")).toBeNull();
      expect(
        screen.getByRole("region", { name: new RegExp(slug, "i") }),
      ).toHaveTextContent("₹1,699");
      expect(screen.queryByText(/launch price/i)).toBeNull();
      expect(screen.queryByText(/Test Mode/)).toBeNull();
    },
  );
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

it("preserves each public card’s design through sign-in and composes the seven opening scenes", async () => {
  const { container } = render(
    await TemplatesPage({
      params: Promise.resolve({}),
      searchParams: Promise.resolve({}),
    }),
  );
  const cards = screen.getAllByRole("article");
  expect(cards).toHaveLength(15);
  for (const card of cards) {
    const demo = within(card)
      .getByRole("link", { name: "Live Demo" })
      .getAttribute("href")!;
    expect(demo).toMatch(/^\/demo\/[a-z0-9-]+$/);
    expect(
      within(card).getByRole("link", { name: "Personalise" }),
    ).toHaveAttribute(
      "href",
      "/sign-in?next=" + encodeURIComponent(demo.replace("/demo/", "/create/")),
    );
  }
  expect(container.querySelectorAll(".yb")).toHaveLength(7);
  expect(container.querySelector(".yb-kalyani")).toHaveTextContent(
    "Arjun & Meera",
  );
  expect(container.querySelectorAll(".yb-wall img")).toHaveLength(9);
  expect(container.querySelectorAll(".yb-roll img")).toHaveLength(3);
});

it("shows Kalyani's revealed invitation and launch price on the product page", async () => {
  const { container } = render(
    await TemplatePage({
      params: Promise.resolve({ slug: "kalyani" }),
      searchParams: Promise.resolve({}),
    }),
  );
  const product = within(screen.getByRole("region", { name: "Kalyani" }));
  expect(product.getByText("₹1,299")).toBeVisible();
  const cover = container.querySelector(".ux-preview-phone .yb-kalyani")!;
  expect(cover).toHaveTextContent("12.01.27");
  expect(cover.querySelector("video")).toBeNull();
});

it("brings a side invitation forward without following its product link", () => {
  render(<Storefront />);
  const gallery = within(
    screen.getByRole("group", { name: "Featured invitations" }),
  );
  const side = gallery.getByRole("link", { name: /Show Nayanakavya/ });
  expect(fireEvent.click(side)).toBe(false);
  expect(
    gallery.getByRole("link", { name: /Explore Nayanakavya/ }),
  ).toHaveAttribute("data-place", "center");
});

it("shows just the catalogue artwork on every product page", async () => {
  const catalogue = render(
    await TemplatesPage({
      params: Promise.resolve({}),
      searchParams: Promise.resolve({}),
    }),
  );
  const covers = Array.from(
    catalogue.container.querySelectorAll<HTMLElement>("article [data-artwork]"),
    (node) => ({
      slug: node.dataset.artwork!,
      banner: node.querySelector(".yb")?.className,
    }),
  );
  expect(covers).toHaveLength(15);
  catalogue.unmount();
  for (const { slug, banner } of covers) {
    const product = render(
      await TemplatePage({
        params: Promise.resolve({ slug }),
        searchParams: Promise.resolve({}),
      }),
    );
    const stage = product.container.querySelector(".ux-preview-visual")!;
    expect(stage.querySelectorAll("figure")).toHaveLength(1);
    expect(stage.querySelector("[data-artwork]")).toHaveAttribute(
      "data-artwork",
      slug,
    );
    expect(stage.querySelector(".yb")?.className).toBe(banner);
    expect(stage.querySelector("button, video, [role=status]")).toBeNull();
    product.unmount();
  }
});

it("keeps the confirmed heart state across stale renders and supports removal", async () => {
  const card = (
    <FavouriteButton
      templateKey="noor"
      name="Noor"
      saved={false}
      returnTo="/templates"
    />
  );
  const { rerender } = render(card);
  const heart = screen.getByRole("button", {
    name: /save Noor to favourites/i,
  });
  vi.mocked(setFavourite).mockResolvedValue(null);
  fireEvent.click(heart);
  expect(heart).toHaveAttribute("aria-pressed", "true");
  await waitFor(() => expect(heart).toHaveAttribute("aria-busy", "false"));
  rerender(
    <FavouriteButton
      templateKey="noor"
      name="Noor"
      saved={false}
      returnTo="/templates"
    />,
  );
  expect(heart).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(heart);
  await waitFor(() => expect(heart).toHaveAttribute("aria-busy", "false"));
  expect(setFavourite).toHaveBeenLastCalledWith("noor", false);
  expect(heart).toHaveAttribute("aria-pressed", "false");
});
