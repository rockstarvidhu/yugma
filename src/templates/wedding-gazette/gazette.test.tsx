import { expect, it } from "vitest";
import { render, fireEvent, waitFor } from "@testing-library/react";
import { invitationSchema } from "@/lib/invitation-schema";
import { gazetteDemo } from "./content";
import { WeddingGazette, resolveGazettePhotos } from "./WeddingGazette";

it("updates the front page and removes sample content in a personal invitation", async () => {
  const invitation = invitationSchema.parse(gazetteDemo);
  const { container, rerender } = render(
    <WeddingGazette demo invitation={invitation} />,
  );
  const frame = container.querySelector("iframe")!;
  const doc = frame.contentDocument!;
  doc.open();
  doc.write('<div id="root"></div>');
  doc.close();
  await waitFor(() => expect(doc.readyState).toBe("complete"));
  fireEvent.load(frame);
  expect(doc.querySelectorAll("article")).toHaveLength(3);
  expect(doc.querySelectorAll(".photo")).toHaveLength(7);
  expect(doc.querySelector("#clock")?.getAttribute("data-start")).toBe(
    invitation.events[2].startsAt,
  );
  expect(doc.querySelector("#rsvp")).toBeTruthy();
  expect(doc.querySelectorAll("a[target=_blank].cap")).toHaveLength(
    invitation.events.length + 1,
  );
  const next = {
    ...invitation,
    couple: { partnerOne: "Kiran", partnerTwo: "Tara" },
    welcomeNote: undefined,
    showCountdown: false,
    events: [invitation.events[1]],
    rsvp: { enabled: false },
  };
  rerender(<WeddingGazette invitation={next} />);
  expect(doc.querySelector("h1 .names")?.textContent).toBe("Kiran & Tara");
  expect(doc.querySelector("#front .line")).toHaveTextContent(
    next.events[0].venue.name,
  );
  expect(doc.querySelector("#story")).toHaveTextContent("Kiran & Tara");
  expect(doc.querySelectorAll("article")).toHaveLength(1);
  expect(doc.querySelector("#clock,#rsvp,.photo,#album,footer")).toBeNull();
  expect(doc.querySelector(".notice a")?.getAttribute("href")).toBe(
    next.events[0].venue.mapsUrl,
  );
});
it("uses published media instead of arbitrary draft URLs", () => {
  const invitation = {
    ...gazetteDemo,
    coverImage: { src: "https://example.org/private.jpg", alt: "private" },
  };
  expect(resolveGazettePhotos({ invitation })).toEqual([]);
  const publishedCover = {
    src: "/i/test/photos/cover",
    alt: "couple",
    focalPosition: { x: 0.1, y: 0.9 },
  };
  expect(resolveGazettePhotos({ invitation, publishedCover })).toEqual([
    publishedCover,
  ]);
});
