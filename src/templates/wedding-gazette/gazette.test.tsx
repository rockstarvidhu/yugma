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
  expect(doc.querySelector("#front time")?.textContent).toBe("25 January 2027");
  expect(doc.querySelector("#front a, figcaption")).toBeNull();
  expect(doc.querySelector("#front")?.textContent).not.toMatch(
    /Kochi|10:00|Schedule|Directions/,
  );
  expect(doc.querySelectorAll(".event a[target=_blank].cap")).toHaveLength(3);
  expect(doc.querySelector(".families")?.textContent).toContain("D/o Latha");
  expect(doc.querySelector(".families")?.textContent).toContain("S/o Meera");
  expect(doc.querySelector("footer")?.textContent).toContain(
    "Fictional invitation preview",
  );
  rerender(
    <WeddingGazette
      invitation={invitation}
      liveRsvpSlug="test-wedding"
      publishedCover={{ src: "/i/test/photos/cover", alt: "couple" }}
    />,
  );
  expect(doc.querySelector("footer")).toBeNull();
  expect(doc.body.textContent).not.toMatch(
    /Fictional invitation preview|Photography by Picnu|Unsplash/i,
  );
  expect(doc.querySelector("#clock")?.getAttribute("data-start")).toBe(
    invitation.events[2].startsAt,
  );
  const next = {
    ...invitation,
    couple: { partnerOne: "Kiran", partnerTwo: "Tara" },
    welcomeNote: undefined,
    weddingStory: undefined,
    showCountdown: false,
    events: [invitation.events[1]],
    rsvp: { enabled: false },
  };
  rerender(<WeddingGazette invitation={next} />);
  expect(doc.querySelector("h1 .names")?.textContent).toBe("Kiran & Tara");
  expect(doc.querySelectorAll("article")).toHaveLength(1);
  expect(
    doc.querySelector(".families,#story,#clock,#rsvp,.photo,#album,footer"),
  ).toBeNull();
  expect(doc.querySelector(".event a")?.getAttribute("href")).toBe(
    next.events[0].venue.mapsUrl,
  );
  const venue = { name: "Rose Hall", address: "Lake Road", city: "Aluva" };
  rerender(
    <WeddingGazette
      invitation={{
        ...next,
        weddingStory: { partnerTwo: "D/o Rita & Anand\nLake House" },
        events: [{ ...next.events[0], venue }],
      }}
    />,
  );
  expect(doc.querySelectorAll(".families dd")).toHaveLength(1);
  expect(
    doc.querySelector(".families div:last-child dd")?.textContent,
  ).toContain("Lake House");
  expect(doc.querySelector(".event address")?.textContent).toContain(
    "Lake Road, Aluva",
  );
  const link = doc.querySelector<HTMLAnchorElement>(".directions")!;
  expect(new URL(link.href).searchParams.get("destination")).toBe(
    "Rose Hall, Lake Road, Aluva",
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
