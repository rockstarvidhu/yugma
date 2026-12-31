import { afterEach, it, expect, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { AddressCopy, FamilyStory, GuestLinks } from "./GuestDetails";
import { noorSample } from "./noor/sample";
import { sameGuestVenue, venueAddress } from "@/lib/venue-directions";
import { StoryFields } from "@/components/studio/StoryFields";

const venue = { name: "Lotus Hall", address: "Marine Drive", city: "Kochi" };
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("omits blank details and lets either family appear alone", () => {
  const { container, rerender } = render(
    <FamilyStory
      invitation={{
        ...noorSample,
        weddingStory: { text: " ", partnerOne: "" },
      }}
    />,
  );
  expect(container).toBeEmptyDOMElement();
  rerender(
    <FamilyStory
      invitation={{
        ...noorSample,
        weddingStory: { partnerTwo: "ലക്ഷ്മി & രാജൻ", text: "<Our story>" },
      }}
    />,
  );
  expect(screen.getAllByRole("term")).toHaveLength(1);
  expect(screen.getByRole("term")).toHaveTextContent(
    noorSample.couple.partnerTwo,
  );
  expect(screen.getByText("ലക്ഷ്മി & രാജൻ")).toBeVisible();
  expect(screen.getByText("<Our story>")).toBeVisible();
});

it("keeps the original story editor on designs with a built-in story", () => {
  render(
    <StoryFields
      template="kalyani"
      couple={noorSample.couple}
      onChange={vi.fn()}
    />,
  );
  expect(screen.queryByLabelText("Our story")).toBeNull();
  expect(screen.getAllByLabelText(/Family of/)).toHaveLength(2);
});

it("focuses the local schedule and uses the supplied wedding pin", () => {
  const pin = "https://maps.google.com/?q=Lotus";
  render(
    <>
      <GuestLinks venue={{ ...venue, mapsUrl: pin }} target="events" />
      <section id="events" aria-label="Programme" />
    </>,
  );
  const panel = screen.getByRole("region");
  panel.scrollIntoView = vi.fn();
  fireEvent.click(screen.getByRole("link", { name: "Schedule" }));
  expect(panel).toHaveFocus();
  expect(panel.scrollIntoView).toHaveBeenCalledOnce();
  expect(
    screen.getByRole("link", { name: /Directions to Lotus Hall/ }),
  ).toHaveAttribute("href", pin);
});

it("includes the city once and keeps the address selectable when copying fails", async () => {
  const writeText = vi
    .fn()
    .mockResolvedValueOnce(undefined)
    .mockRejectedValueOnce(new Error("blocked"));
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  render(<AddressCopy venue={venue} />);
  const copy = screen.getByRole("button", { name: "Copy address" });
  fireEvent.click(copy);
  expect(await screen.findByText("Address copied.")).toBeVisible();
  expect(writeText).toHaveBeenCalledWith("Lotus Hall, Marine Drive, Kochi");
  expect(venueAddress({ ...venue, address: "Marine Drive, Kochi" })).toBe(
    "Lotus Hall, Marine Drive, Kochi",
  );
  fireEvent.click(copy);
  expect(
    await screen.findByText("Lotus Hall, Marine Drive, Kochi"),
  ).toBeVisible();
});

it("keeps distinct map pins even when the venue names and postal addresses match", () => {
  expect(sameGuestVenue(venue, { ...venue })).toBe(true);
  expect(
    sameGuestVenue(
      { ...venue, coordinates: { latitude: 10, longitude: 75 } },
      { ...venue, coordinates: { latitude: 10, longitude: 76 } },
    ),
  ).toBe(false);
  expect(sameGuestVenue(venue, { ...venue, city: "Chennai" })).toBe(false);
});
