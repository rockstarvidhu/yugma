import { describe, it, expect } from "vitest";
import {
  photoPlan,
  movePhotos,
  photoSection,
  setPhoto,
  orderSections,
} from "./photo-layout";
import { frameAt } from "@/lib/photo-framing";
describe("invitation photographs", () => {
  it("keeps a late selection in place even if the first was removed", () => {
    const image = { src: "https://example.org/photo.jpg", alt: "Portrait" };
    const first = setPhoto(undefined, 5, image);
    const second = setPhoto(first, 0, { ...image, alt: "Other" });
    expect(setPhoto(second, 0)).toEqual(first);
    expect(frameAt(first, 0)).toBeUndefined();
    expect(frameAt(first, 1)).toBeUndefined();
    expect(frameAt(second, 6)).toMatchObject({ ...image, position: 5 });
    expect(setPhoto([image], 1, image).map((p) => p.position)).toEqual([0, 1]);
  });
  it.each(["after-hours", "all-of-us", "wedding-issue", "contact-sheet"])(
    "moves %s ceremony photographs with their events",
    (key) => {
      const before = ["one", "two", "three"],
        after = ["three", "one"];
      const original = photoPlan(key, before),
        next = photoPlan(key, after);
      const move = movePhotos(key, before, after);
      expect(move(original.findIndex((p) => p.event === 1))).toBe(-1);
      expect(move(original.findIndex((p) => p.event === 2))).toBe(
        next.findIndex((p) => p.event === 0),
      );
      expect(move(original.findIndex((p) => p.event === 0))).toBe(
        next.findIndex((p) => p.event === 1),
      );
      expect(move(20)).toBe(20);
    },
  );
  it("keeps separate gallery sections only where photos have their own scene", () => {
    for (const key of ["under-the-same-sky", "after-hours"]) {
      expect(photoSection(key)).toBeNull();
      expect(
        photoPlan(key, ["Wedding"]).some((p) => p.panel === "photos"),
      ).toBe(false);
    }
  });
  it("places RSVP and music immediately after photos", () => {
    expect(
      orderSections([
        "rsvp",
        "photos",
        "venue",
        "music",
        "settings",
        "content",
        "celebrations",
        "couple",
      ]),
    ).toEqual([
      "couple",
      "content",
      "celebrations",
      "venue",
      "photos",
      "rsvp",
      "music",
      "settings",
    ]);
  });
});
