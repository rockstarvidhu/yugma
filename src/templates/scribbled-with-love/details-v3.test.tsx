import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { VenueDirections } from "@/components/invitation/VenueDirections";
import { supportedMapLink, venueDirections } from "@/lib/venue-directions";
import { invitationSchema, weddingVenueSchema } from "@/lib/invitation-schema";
import { ScribbledWithLove } from "./ScribbledWithLove";
import { ScribbledDemo } from "./ScribbledDemo";
import { scribbledSample } from "./sample";
afterEach(cleanup);
const venue = { name: "Courtyard", address: "Rose Lane, Kochi" };
describe("Illustrated scrapbook", () => {
  it("retains old cover data and defaults to illustration, including a missing selected photo", () => {
    const data = structuredClone(scribbledSample);
    delete data.scribbled!.heroMode;
    const { rerender } = render(
      <ScribbledWithLove invitation={invitationSchema.parse(data)} />,
    );
    expect(screen.getByRole("img", { name: /Watercolour/ })).toBeVisible();
    data.scribbled!.heroMode = "photo";
    rerender(<ScribbledWithLove invitation={data} />);
    const image = screen.getByRole("img", { name: data.coverImage!.alt });
    expect(image).toBeVisible();
    fireEvent.error(image);
    expect(screen.getByRole("img", { name: /Watercolour/ })).toBeVisible();
  });
  it("omits empty photos and optional chapters in a guest rendering", () => {
    const data = {
      ...scribbledSample,
      welcomeNote: undefined,
      scribbled: { memoriesNote: "My album" },
    };
    render(<ScribbledWithLove invitation={data} />);
    expect(
      screen.queryByRole("heading", { name: /Our Story|Memories/ }),
    ).toBeNull();
    expect(screen.queryByText("Photo placeholder")).toBeNull();
  });
  it("reorders keyed ceremony drafts and preserves the independently selected motif", async () => {
    const { container } = render(<ScribbledDemo />);
    fireEvent.click(screen.getByText("Try Your Details"));
    const group = within(screen.getByRole("group", { name: "Ceremony 2" }));
    fireEvent.change(group.getByLabelText("Event title"), {
      target: { value: "Tea together" },
    });
    fireEvent.change(group.getByLabelText("Event illustration"), {
      target: { value: "welcome-dinner" },
    });
    fireEvent.click(group.getByText("Move ceremony 2 up"));
    expect(
      within(screen.getByRole("group", { name: "Ceremony 1" })).getByLabelText(
        "Event title",
      ),
    ).toHaveValue("Tea together");
    fireEvent.click(screen.getByText("Apply to Preview"));
    await screen.findByRole("heading", { name: "Tea together" });
    expect(screen.getAllByRole("heading", { level: 3 })[0]).toHaveTextContent(
      "Tea together",
    );
    expect(
      container.querySelector(".swl-itinerary li image")?.getAttribute("href"),
    ).toContain("welcome-dinner");
  });
  it("validates time ranges, optional motifs and the canonical ceremony count", () => {
    const e = scribbledSample.events[0];
    const parse = (events: unknown[]) =>
      invitationSchema.safeParse({ ...scribbledSample, events }).success;
    expect(parse([{ ...e, endsAt: e.startsAt }])).toBe(false);
    expect(
      parse([{ ...e, motif: "none", endsAt: "2027-04-25T10:00:00Z" }]),
    ).toBe(true);
    expect(parse([])).toBe(false);
    expect(
      parse(Array.from({ length: 8 }, (_, i) => ({ ...e, id: String(i) }))),
    ).toBe(false);
  });
});
describe("Venue directions", () => {
  it.each([
    "javascript:alert(1)",
    "https://maps.google.com.evil.test/foo",
    "https://x:y@maps.apple.com/",
    "data:text/html,hi",
  ])("rejects unsupported map links %s", (value) =>
    expect(supportedMapLink(value)).toBeUndefined(),
  );
  it("encodes exact destinations and validates both coordinates", () => {
    expect(
      weddingVenueSchema.safeParse({
        ...venue,
        coordinates: { latitude: 123, longitude: 0 },
      }).success,
    ).toBe(false);
    const links = venueDirections(
      {
        ...venue,
        placeId: "Example_ID",
        coordinates: { latitude: 0, longitude: -1 },
      },
      "fixture",
    );
    const u = new URL(links.link);
    expect(u.searchParams.get("destination_place_id")).toBe("Example_ID");
    expect(u.searchParams.get("destination")).toBe("0,-1");
    expect(new URL(links.embed!).searchParams.get("q")).toBe(
      "place_id:Example_ID",
    );
  });
  it("only mounts a provider iframe after consent and removes it on close", () => {
    const { container } = render(
      <VenueDirections venue={venue} embedKey="test-fixture" />,
    );
    const details = container.querySelector("details")!;
    details.open = true;
    expect(container.querySelector("iframe")).toBeNull();
    fireEvent.click(screen.getByText("Load interactive map"));
    expect(screen.getByTitle(/Map for Courtyard/)).toHaveAttribute(
      "src",
      expect.stringContaining("https://www.google.com/maps/embed/"),
    );
    fireEvent.keyDown(details, { key: "Escape" });
    fireEvent(details, new Event("toggle"));
    expect(details.open).toBe(false);
    expect(container.querySelector("iframe")).toBeNull();
  });
  it("offers selectable address, copy confirmation, and an address search without a pin", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<VenueDirections venue={venue} embedKey="" />);
    fireEvent.click(screen.getByText("Find your way"));
    expect(screen.getByText(/precise pin/)).toBeVisible();
    fireEvent.click(screen.getByText("Copy address"));
    await screen.findByText("Address copied.");
    expect(writeText).toHaveBeenCalledWith(venue.address);
    expect(
      new URL(screen.getByRole("link").getAttribute("href")!).searchParams.get(
        "destination",
      ),
    ).toBe("Courtyard, Rose Lane, Kochi");
  });
});
