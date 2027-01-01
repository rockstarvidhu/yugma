import { expect, it } from "vitest";
import { invitationSchema } from "@/lib/invitation-schema";
import { sheetArea, sheetDirections, sheetPhotos } from "./ContactSheet";
import { sheetDemo } from "./content";
import { mainCeremony } from "../all-of-us/content";
it("uses the wedding venue and accepts Google Maps share and place links", () => {
  const invite = invitationSchema.parse(sheetDemo);
  const venue = mainCeremony(invite).venue;
  expect(mainCeremony(invite).title).toBe("Wedding");
  for (const mapsUrl of [
    "https://maps.app.goo.gl/Abcdef",
    "https://www.google.com/maps/place/Jaipur",
    "https://maps.google.com/?q=Jaipur",
  ]) {
    expect(sheetDirections({ ...venue, mapsUrl })).toBe(mapsUrl);
  }
  for (const mapsUrl of [
    undefined,
    "https://google.com.example.org/maps",
    "javascript:alert(1)",
    "https://www.google.com/search?q=x",
  ]) {
    const link = new URL(sheetDirections({ ...venue, mapsUrl }));
    expect(link.origin).toBe("https://www.google.com");
    expect(link.searchParams.get("destination")).toContain(venue.name);
  }
});
it("shortens celebration locations without shortening the map destination", () => {
  const venue = { ...sheetDemo.events[0].venue, mapsUrl: undefined };
  expect(sheetArea(venue)).toBe("Rajasthan, India");
  expect(
    new URL(sheetDirections(venue)).searchParams.get("destination"),
  ).toContain(venue.address);
  expect(sheetArea({ ...venue, address: "Samode Palace\nJaipur" })).toBe(
    "Jaipur",
  );
  expect(sheetArea({ ...venue, address: venue.name })).toBe(venue.city);
});

it("separates demo imagery from private and published galleries", () => {
  const invitation = {
    ...sheetDemo,
    gallery: [{ src: "https://example.com/photo", alt: "Untrusted" }],
  };
  expect(sheetPhotos({ invitation })).toEqual([]);
  expect(sheetPhotos({ invitation, demo: true })).toHaveLength(15);
  for (const count of [5, 20]) {
    const publishedCover = { src: "/i/slug/cover", alt: "Cover" };
    const publishedGallery = Array.from({ length: count - 1 }, (_, i) => ({
      src: "/i/slug/gallery-" + i,
      alt: "Portrait",
    }));
    expect(
      sheetPhotos({ invitation, publishedCover, publishedGallery }),
    ).toEqual([publishedCover, ...publishedGallery]);
  }
});
