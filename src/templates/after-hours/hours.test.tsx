import { expect, it } from "vitest";
import { render, fireEvent, waitFor } from "@testing-library/react";
import { invitationSchema } from "@/lib/invitation-schema";
import { hoursDemo, hoursMusic, initial } from "./content";
import { AfterHours, hoursPhotos } from "./AfterHours";
import { albumCalendar } from "../all-of-us/content";

it("uses only authorized photos and preserves focal points", () => {
  const invitation = {
    ...hoursDemo,
    coverImage: { src: "https://example.org/private.jpg", alt: "private" },
  };
  expect(hoursPhotos({ invitation }).cover.src).toBe("/after-hours/glow.webp");
  const cover = {
    src: "/i/test/photos/cover",
    alt: "couple",
    focalPosition: { x: 0.2, y: 0.7 },
  };
  expect(hoursPhotos({ invitation, publishedCover: cover }).cover).toEqual(
    cover,
  );
  expect(initial(" മീര")).toBe("മീ");
});
it("updates the programme, names, links and optional sections", async () => {
  const invitation = invitationSchema.parse(hoursDemo);
  const { container, rerender } = render(
    <AfterHours demo invitation={invitation} gestureSoundtrack={hoursMusic} />,
  );
  const frame = container.querySelector("iframe")!;
  const doc = frame.contentDocument!;
  doc.open();
  doc.write('<div id="root"></div>');
  doc.close();
  await waitFor(() => expect(doc.readyState).toBe("complete"));
  fireEvent.load(frame);
  expect(doc.querySelectorAll("article")).toHaveLength(3);
  expect(doc.querySelector("#timer")?.getAttribute("data-start")).toBe(
    invitation.events[0].startsAt,
  );
  expect(doc.querySelector("#venue a")?.getAttribute("href")).toBe(
    invitation.events[0].venue.mapsUrl,
  );
  expect(doc.querySelector("#start .date")?.textContent).toBe("24 · 01 · 2027");
  expect(
    doc.querySelector(
      "#start .night-facts, #calendar, .encore, #attire img, .yg-address",
    ),
  ).toBeNull();
  expect(doc.querySelector("#venue .label")?.textContent).toBe(
    "The wedding venue",
  );
  expect(doc.querySelector("#venue a")?.textContent).toContain(
    "Get directions",
  );
  expect(doc.querySelector("#venue")?.textContent).not.toContain(
    "Copy address",
  );
  for (const id of ["#attire", "#music", "#rsvp"])
    expect(doc.querySelector(id)).toBeTruthy();
  function checkDirections(events: typeof invitation.events) {
    const links = doc.querySelectorAll("article .credit a");
    expect(links).toHaveLength(events.length);
    events.forEach((event, i) => {
      expect(links[i].getAttribute("aria-label")).toBe(
        `Get directions for ${event.title}`,
      );
      expect(links[i].getAttribute("href")).toBe(event.venue.mapsUrl);
      expect(links[i].parentElement?.lastElementChild).toBe(links[i]);
    });
  }
  checkDirections(invitation.events);
  const separate = invitationSchema.parse(hoursDemo);
  separate.events[1].venue = {
    ...separate.events[1].venue,
    name: "Garden",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Garden",
  };
  rerender(<AfterHours invitation={separate} />);
  checkDirections(separate.events);
  const next = {
    ...invitation,
    couple: { partnerOne: "Anjali", partnerTwo: "Dev" },
    showCountdown: false,
    events: [{ ...invitation.events[1], dressCode: "   " }],
    rsvp: { enabled: false },
  };
  rerender(<AfterHours invitation={next} />);
  expect(doc.querySelector('a[href="#attire"]')).toBeNull();
  expect(doc.querySelector(".seal")?.textContent).toBe("A&D");
  expect(doc.querySelector("#reply .signature")?.textContent).toBe(
    "Anjali & Dev",
  );
  expect(doc.querySelectorAll("article")).toHaveLength(1);
  expect(
    doc.querySelector("#timer,#music,audio,#attire,#rsvp,#credits"),
  ).toBeNull();
  expect(
    albumCalendar(next, 0, "After Hours").match(/BEGIN:VEVENT/g),
  ).toHaveLength(1);
});
