import { expect, it } from "vitest";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { invitationSchema } from "@/lib/invitation-schema";
import { constellation, skyDemo, skyMusic } from "./content";
import { UnderTheSameSky, skyPhotos } from "./UnderTheSameSky";
import { mainCeremony, albumCalendar } from "../all-of-us/content";
it("forms initials from names and keeps non-Latin graphemes", () => {
  for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ")
    expect(constellation(letter.toLowerCase()).strokes.length).toBeGreaterThan(
      0,
    );
  expect(constellation(" Éva").strokes).toEqual(constellation("E").strokes);
  expect(constellation("മീര").initial).toBe("മീ");
});
it("separates the two optional photos and rejects untrusted private URLs", () => {
  const invitation = {
    ...skyDemo,
    coverImage: { src: "https://example.com/a", alt: "untrusted" },
  };
  const second = { src: "/i/example/photos/gallery-0", alt: "Lake" };
  expect(skyPhotos({ invitation })).toEqual([undefined, undefined]);
  expect(skyPhotos({ invitation, publishedGallery: [second] })).toEqual([
    undefined,
    second,
  ]);
  const demo = skyPhotos({ invitation, demo: true });
  expect(demo).toHaveLength(2);
  expect(demo[1]?.src).toBe("/under-the-same-sky/leela-palace-21382500.webp");
});
it("keeps dates, directions and RSVP consistent when a ceremony is removed and the wedding moves first", async () => {
  const invitation = invitationSchema.parse({
    ...skyDemo,
    events: [skyDemo.events[2], skyDemo.events[0]],
  });
  expect(
    albumCalendar(invitation, 0, "Under the Same Sky").match(/BEGIN:VEVENT/g),
  ).toHaveLength(2);
  const props = {
    invitation,
    privateDraftId: "example",
    gestureSoundtrack: skyMusic as typeof skyMusic,
  };
  const { container, rerender, unmount } = render(
    <UnderTheSameSky {...props} />,
  );
  const frame = container.querySelector("iframe")!;
  const doc = frame.contentDocument!;
  doc.open();
  doc.write('<div id="invitation"></div>');
  doc.close();
  await waitFor(() => expect(doc.readyState).toBe("complete"));
  fireEvent.load(frame);
  expect(doc.querySelectorAll("article")).toHaveLength(2);
  expect(doc.querySelector(".countdown")?.getAttribute("data-start")).toBe(
    mainCeremony(invitation).startsAt,
  );
  expect(doc.querySelector("#place a")?.getAttribute("href")).toBe(
    invitation.events[0].venue.mapsUrl,
  );
  expect(doc.querySelector("img")).toBeNull();
  expect(container.querySelector("audio")).toBeTruthy();
  expect(doc.querySelector("#open")).toBeTruthy();
  rerender(
    <UnderTheSameSky
      {...props}
      embedded
      invitation={{ ...invitation, rsvp: { enabled: false } }}
    />,
  );
  expect(doc.querySelector("#open")).toBeNull();
  expect(container.querySelector("audio")).toBeNull();
  unmount();
});
