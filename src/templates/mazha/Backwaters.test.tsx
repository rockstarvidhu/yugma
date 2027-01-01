import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  invitationDraftSchema,
  invitationSchema,
} from "@/lib/invitation-schema";
import { MazhaInvitation } from "./MazhaInvitation";
import {
  mazhaKeepsake,
  mazhaSample as sample,
  mazhaSamplePhotos as photos,
} from "./sample";

const disconnect = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2027-06-20T04:00:00Z"));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect = disconnect;
    },
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("keeps the edition and countdown choice across draft serialization without upgrading original invitations", () => {
  const draft = invitationDraftSchema.parse(
    JSON.parse(
      JSON.stringify({
        ...sample,
        mazha: { ...sample.mazha, countdown: false },
      }),
    ),
  );
  expect(draft.mazha).toMatchObject({
    edition: "backwaters",
    countdown: false,
  });
  const { container } = render(
    <MazhaInvitation embedded invitation={invitationSchema.parse(draft)} />,
  );
  expect(container.querySelector(".lake-hero")).toBeTruthy();
  expect(screen.queryByRole("timer")).toBeNull();
  expect(
    invitationSchema.parse({ ...sample, mazha: { mainEventId: "wedding" } })
      .mazha?.edition,
  ).toBeUndefined();
});

it.each([0, 1, 2, 3, 4, 5])(
  "renders %i ceremonies in selected order without spare artwork",
  (n) => {
    const events = [
      ...sample.events,
      { ...sample.events[1], id: "brunch", title: "Brunch", motif: undefined },
    ]
      .slice(0, n)
      .reverse();
    Object.freeze(events);
    const { container } = render(
      <MazhaInvitation embedded invitation={{ ...sample, events }} />,
    );
    expect(
      [...container.querySelectorAll("h3")].map((el) => el.textContent),
    ).toEqual(events.map((e) => e.title));
    expect(container.querySelectorAll("[data-art]")).toHaveLength(n);
    expect(!!container.querySelector(".lake-steps")).toBe(n > 0);
    expect(!!container.querySelector(".lake-venue")).toBe(n > 0);
    if (n === 5)
      expect(
        container.querySelector("[data-art]")?.getAttribute("data-art"),
      ).toBe("celebration");
    const links =
      container.querySelectorAll<HTMLAnchorElement>(".lake-steps a");
    expect(links).toHaveLength(n);
    for (const link of links) {
      expect(link.previousElementSibling?.tagName).toBe("TIME");
      expect(new URL(link.href).searchParams.get("destination")).toBe(
        "River Retreat Hall, Kottayam, Kerala 686001",
      );
    }
    expect(screen.queryByText(/Copy address/)).toBeNull();
  },
);
it("uses the supplied main venue link safely and respects explicit no illustration", () => {
  const mapsUrl = "https://maps.google.com/?q=Kottayam";
  const e = sample.events[0];
  const { container } = render(
    <MazhaInvitation
      embedded
      invitation={{
        ...sample,
        events: [{ ...e, motif: "none", venue: { ...e.venue, mapsUrl } }],
      }}
    />,
  );
  expect(container.querySelector("[data-art]")).toBeNull();
  const a = container.querySelector(".lake-venue a");
  expect(a?.getAttribute("href")).toBe(mapsUrl);
  expect(a?.getAttribute("rel")).toContain("noopener");
});
it("links directly to each ceremony’s location, without duplicate actions in venue details", () => {
  const [haldi, wedding] = mazhaKeepsake.events;
  const venue = {
    ...haldi.venue,
    name: "Garden",
    coordinates: { latitude: 9.6, longitude: 76.4 },
  };
  const { container } = render(
    <MazhaInvitation
      embedded
      invitation={{
        ...mazhaKeepsake,
        events: [
          { ...haldi, venue, endsAt: "1978-06-17T18:00:00+05:30" },
          wedding,
        ],
      }}
    />,
  );
  const links = container.querySelectorAll<HTMLAnchorElement>(".lake-steps a");
  expect(links).toHaveLength(2);
  expect(links[0].previousElementSibling).toHaveTextContent("6:00 pm");
  expect(new URL(links[0].href).searchParams.get("destination")).toBe(
    "9.6,76.4",
  );
  expect(links[1]).toHaveAttribute("href", wedding.venue.mapsUrl);
  expect(container.querySelector(".lake-steps details a")).toBeNull();
  expect(
    screen.getByRole("region", { name: "Wedding venue" }),
  ).toHaveTextContent("Wedding venue");
  expect(screen.queryByText(/Copy address/)).toBeNull();
});
it.each([0, 1, 2, 3, 4, 5])(
  "shows up to three editable frames for %i photos",
  (n) => {
    const gallery = [...photos, ...photos]
      .slice(0, n)
      .map((p) => ({ ...p, focalPosition: { x: 0.12, y: 0.9 } }));
    const { container } = render(
      <MazhaInvitation
        embedded
        invitation={sample}
        publishedGallery={gallery}
      />,
    );
    expect(container.querySelectorAll(".lake-photo")).toHaveLength(
      Math.min(3, n),
    );
    expect(!!container.querySelector(".lake-story")).toBe(n > 0);
    if (n)
      expect(
        container.querySelector<HTMLImageElement>(".lake-photo img")?.style
          .objectPosition,
      ).toBe("12% 90%");
    expect(container.querySelector(".lake-reply")).toBeNull();
  },
);
it("counts to the selected absolute instant and omits an elapsed clock", () => {
  const { unmount } = render(<MazhaInvitation embedded invitation={sample} />);
  expect(screen.getByRole("timer").textContent).toContain("01Days00Hours");
  unmount();
  expect(disconnect).toHaveBeenCalled();
  vi.setSystemTime(new Date("2027-06-21T04:00:00Z"));
  render(<MazhaInvitation embedded invitation={sample} />);
  expect(screen.queryByRole("timer")).toBeNull();
});
it("rehearses a guest response without network writes", () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  render(<MazhaInvitation embedded invitation={sample} demoPhotos={photos} />);
  const dialog = document.querySelector(
    ".lake-reply dialog",
  ) as HTMLDialogElement;
  dialog.showModal = () => dialog.setAttribute("open", "");
  fireEvent.click(screen.getByRole("button", { name: "RSVP" }));
  expect(dialog).toHaveAttribute("open");
  fireEvent.click(screen.getByLabelText(/Yes, I/));
  fireEvent.change(screen.getByLabelText("Your name"), {
    target: { value: "Sample Guest" },
  });
  fireEvent.click(screen.getByText("Try RSVP"));
  expect(screen.getByRole("status").textContent).toContain("not sent or saved");
  expect(fetch).not.toHaveBeenCalled();
});

it("keeps guest controls behind the canoe until the guest opens", () => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }));
  const ctx = vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(null);
  try {
    const { container } = render(
      <MazhaInvitation invitation={sample} demoPhotos={photos} />,
    );
    expect(container.querySelector(".lake")?.hasAttribute("inert")).toBe(true);
    fireEvent.click(screen.getByText("Tap to open"));
    expect(container.querySelector(".mazha-stage")).toBeNull();
    expect(container.querySelector(".lake")?.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(container.querySelector("h1"));
  } finally {
    ctx.mockRestore();
  }
});

it("keeps one illustrated opening and readable headings across the invitation", () => {
  const { container } = render(
    <MazhaInvitation embedded invitation={sample} demoPhotos={photos} />,
  );
  expect(container.querySelectorAll(".lake-vista")).toHaveLength(1);
  expect(container.querySelector(".lake-plate")).toBeNull();
  expect(container.querySelector(".lake-steps time")).toHaveTextContent(
    "Sunday, 20 June 2027",
  );
  expect(screen.getByRole("heading", { name: "Celebrations" })).toBeVisible();
  expect(
    screen.getByRole("heading", { name: "Will you join us?" }),
  ).toBeVisible();
  expect(screen.getByText("ഇനി ഒരുമിച്ച്")).toHaveAttribute("lang", "ml");
  expect(container.querySelector(".lake-hero time")).toHaveTextContent(
    "21 June 2027",
  );
  expect(container.querySelector(".lake-formal time")).toBeNull();
  expect(
    container.querySelector(".lake-steps [data-yg-main] time"),
  ).toHaveTextContent("9:30 am");
  expect(container.querySelector(".lake-couple span")).toBeNull();
});

it("keeps the date on the cover and each optional family directly beneath its partner", () => {
  const { container, rerender } = render(
    <MazhaInvitation embedded invitation={mazhaKeepsake} />,
  );
  const hero = container.querySelector(".lake-hero")!;
  expect(hero).toHaveTextContent(/^Leela & Ravi\s*18 June 1978$/);
  expect(hero.querySelector("a")).toBeNull();
  const formal = container.querySelector(".lake-formal")!;
  expect(formal).toHaveTextContent(
    "we invite you to the wedding celebrations of",
  );
  expect(formal).not.toHaveTextContent(
    /1978|10:00|Kumarakom|Vembanad|Family of/,
  );
  expect(formal.querySelector(".lake-couple p:first-child")).toHaveTextContent(
    "Leela D/o Nair & Devi",
  );
  expect(formal.querySelector(".lake-couple p:last-child")).toHaveTextContent(
    "Ravi S/o Krishnan & Lakshmi",
  );
  rerender(
    <MazhaInvitation
      embedded
      invitation={{
        ...sample,
        weddingStory: {
          partnerOne: "S/o Hari",
          partnerTwo: " ",
          text: "Our first meeting",
        },
      }}
    />,
  );
  expect(formal.querySelectorAll(".lake-couple span")).toHaveLength(1);
  expect(formal.querySelector(".lake-couple p:first-child")).toHaveTextContent(
    "Anand S/o Hari",
  );
  expect(formal).toHaveTextContent("Our first meeting");
  expect(formal.querySelector(".yg-families")).toBeNull();
});

it("uses personal gallery photos in place of every demo image and handles an empty gallery", () => {
  const { container, rerender } = render(
    <MazhaInvitation
      embedded
      invitation={sample}
      publishedGallery={[{ src: "/own.webp", alt: "Portrait" }]}
    />,
  );
  expect(container.querySelector(".lake-photo img")?.getAttribute("src")).toBe(
    "/own.webp",
  );
  expect(container.querySelector('img[src^="/all-of-us/"]')).toBeNull();
  rerender(
    <MazhaInvitation embedded invitation={sample} publishedGallery={[]} />,
  );
  expect(container.querySelector("img")).toBeNull();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Anand & Meera",
  );
});

it("keeps the artwork with a renamed ceremony and reflows on removal and addition", () => {
  const show = (events: typeof sample.events) => (
    <MazhaInvitation embedded invitation={{ ...sample, events }} />
  );
  const { container, rerender } = render(show(sample.events));
  const list = () =>
    Array.from(container.querySelectorAll("[data-art]"), (el) =>
      el.getAttribute("data-art"),
    );
  expect(list()).toEqual(["haldi", "mehendi", "wedding-rings", "reception"]);
  rerender(
    show([{ ...sample.events[2], title: "Muhurtham" }, sample.events[3]]),
  );
  expect(list()).toEqual(["wedding-rings", "reception"]);
  expect(screen.getByText("Muhurtham")).toBeVisible();
  rerender(
    show([
      ...sample.events,
      { ...sample.events[0], id: "music", motif: "sangeet", title: "Sangeet" },
    ]),
  );
  expect(list().at(-1)).toBe("sangeet");
});

it("renders the seven keepsake scenes in order, with directions and a calendar after the date", () => {
  const { container } = render(
    <MazhaInvitation embedded invitation={mazhaKeepsake} demoPhotos={photos} />,
  );
  expect(
    [...container.querySelectorAll(".lake-scroll > section")].map((e) =>
      e.classList.item(e.classList.length - 1),
    ),
  ).toEqual([
    "lake-hero",
    "lake-formal",
    "lake-steps",
    "lake-venue",
    "lake-story",
    "lake-count",
    "lake-reply",
  ]);
  expect(
    container.querySelector(".lake-month [data-circled]"),
  ).toHaveTextContent("18");
  expect(container.querySelector(".lake-month span")).toHaveStyle({
    gridColumnStart: "4",
  });
  expect(container.querySelector(".lake-venue a")).toHaveAttribute(
    "href",
    mazhaKeepsake.events[1].venue.mapsUrl,
  );
  expect(screen.queryByRole("timer")).toBeNull();
});
it("builds the calendar from the local wedding day even across midnight and in leap years", () => {
  const event = { ...sample.events[2], startsAt: "2028-02-28T23:30:00Z" };
  const { container } = render(
    <MazhaInvitation embedded invitation={{ ...sample, events: [event] }} />,
  );
  expect(container.querySelectorAll(".lake-month span")).toHaveLength(29);
  expect(container.querySelector("[data-circled]")).toHaveTextContent("29");
  expect(container.querySelector(".lake-steps h2")).toHaveTextContent(
    "The ceremony",
  );
});

it("places each house under its own family and omits blank lines without requiring parents", () => {
  const { container, rerender } = render(
    <MazhaInvitation embedded invitation={mazhaKeepsake} />,
  );
  const partners = container.querySelectorAll(".lake-couple p");
  expect(partners[0].querySelector("span + .lake-house")).toHaveTextContent(
    "Mullassery House",
  );
  expect(partners[1].querySelector("span + .lake-house")).toHaveTextContent(
    "Nandanam House",
  );
  const draft = invitationDraftSchema.parse({
    ...sample,
    mazha: {
      ...sample.mazha,
      houseNames: { partnerOne: "  ", partnerTwo: "  തറവാട്  " },
    },
  });
  const invitation = invitationSchema.parse(JSON.parse(JSON.stringify(draft)));
  rerender(<MazhaInvitation embedded invitation={invitation} />);
  expect(partners[0].querySelector("span")).toBeNull();
  expect(partners[1].querySelector("bdi + .lake-house")).toHaveTextContent(
    "തറവാട്",
  );
  expect(container.querySelectorAll(".lake-house")).toHaveLength(1);
});
