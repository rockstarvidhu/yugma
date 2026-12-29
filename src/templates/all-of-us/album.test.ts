import { expect, it } from "vitest";
import { invitationSchema } from "@/lib/invitation-schema";
import { albumCalendar, albumDemo, mainCeremony } from "./content";
import { albumPhotos } from "./AllOfUs";
it("selects the main ceremony, handles one to five events and exports only current dates", () => {
  const sample = invitationSchema.parse(albumDemo);
  expect(mainCeremony(sample).title).toBe("Muhurtham");
  for (let count = 1; count <= 6; count++) {
    const events = Array.from({ length: count }, (_, i) => ({
      ...sample.events[0],
      title: "Dinner " + i,
      id: "event-" + i,
    }));
    const data = { ...sample, events };
    expect(invitationSchema.safeParse(data).success).toBe(count <= 5);
    if (count <= 5) {
      const file = albumCalendar(data, 0);
      expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(count);
      expect(file).not.toContain("Muhurtham");
      expect(file).toContain("DTSTART:20270213T063000Z");
      expect(mainCeremony(data)).toBe(events[0]);
    }
  }
});
it("uses only resolved images for customer albums and keeps the cover in the centre", () => {
  const invitation = {
    ...albumDemo,
    gallery: [{ src: "https://invalid.example/photo", alt: "untrusted" }],
  };
  expect(albumPhotos({ invitation })).toEqual([]);
  const cover = { src: "/i/slug/cover", alt: "Couple" };
  const photos = albumPhotos({
    invitation,
    publishedCover: cover,
    publishedGallery: [{ ...cover, src: "/i/slug/gallery-0" }],
  });
  expect(photos).toHaveLength(18);
  expect(photos[4]).toEqual(cover);
  expect(photos.every((p) => p?.src.startsWith("/i/slug/"))).toBe(true);
});
