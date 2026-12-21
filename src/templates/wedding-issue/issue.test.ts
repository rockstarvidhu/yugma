import { venueImage } from "./WeddingIssue";
import { it, expect } from "vitest";
import { invitationSchema } from "@/lib/invitation-schema";
import { issueDemo, layoutFor } from "./content";
import { mainCeremony, albumCalendar } from "../all-of-us/content";
it("keeps the wedding spread with its ceremony after removing, adding, renaming and reordering events", () => {
  const [first, night, main] = issueDemo.events;
  for (const events of [
    [first, night, main],
    [main, night],
    [main],
    [
      night,
      { ...main, title: "Our vows" },
      first,
      {
        ...night,
        id: "after",
        title: "After party",
        startsAt: "2027-02-06T21:00:00+05:30",
      },
    ],
  ]) {
    const invitation = invitationSchema.parse({ ...issueDemo, events });
    const focus = mainCeremony(invitation);
    expect(focus.id).toBe(main.id);
    for (const e of invitation.events)
      expect(layoutFor(e, focus)).toBe(
        e.id === main.id ? "feature" : e.id === first.id ? "lead" : "night",
      );
    expect(
      albumCalendar(invitation, 0, "The Wedding Issue").match(/BEGIN:VEVENT/g),
    ).toHaveLength(events.length);
  }
});

it("preserves legacy postcards and never substitutes a gallery photo for a hidden, removed or missing upload", () => {
  const legacy = { src: "/gallery-7", alt: "Portrait" };
  const venue = { src: "/i/example/photos/issueVenue", alt: "Garden" };
  expect(venueImage({ invitation: issueDemo }, legacy)).toBe(legacy);
  const props = { invitation: { ...issueDemo, showVenueImage: true } };
  expect(venueImage(props, legacy)).toBeUndefined();
  expect(
    venueImage({ ...props, publishedPhotos: { issueVenue: venue } }, legacy),
  ).toBe(venue);
  expect(
    venueImage(
      {
        invitation: { ...issueDemo, showVenueImage: false },
        publishedPhotos: { issueVenue: venue },
      },
      legacy,
    ),
  ).toBeUndefined();
});
