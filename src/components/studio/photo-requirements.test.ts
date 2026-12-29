import { expect, it } from "vitest";
import { privatePhotoReference } from "@/lib/media/contract";
import { photoRequirements } from "./photo-requirements";
import { reconcileDraft } from "@/lib/studio/reconcile-draft";
const photo = {
  src: privatePhotoReference("a1000000-0000-4000-8000-000000000001"),
  alt: "Portrait",
};
it.each([
  ["noor", 4],
  ["kalyani", 8],
  ["scribbled-with-love", 6],
  ["mazha", 3],
  ["nayanakavya", 7],
  ["all-of-us", 13],
  ["contact-sheet", 16],
  ["wedding-issue", 16],
  ["under-the-same-sky", 1],
  ["after-hours", 5],
  ["wedding-gazette", 7],
  ["vow-in-velvet", 3],
  ["the-terrace", 5],
  ["temple-vows", 6],
  ["the-long-way", 3],
] as const)("requires every active couple slot for %s", (key, count) => {
  const needs = photoRequirements(key, {
    events: [{ id: "one", dressCode: "Formal" }],
    mazha: { edition: "backwaters" },
  });
  expect(needs.missingPhotos()).toHaveLength(count);
});
it("does not require venue or attire photos", () => {
  expect(
    photoRequirements("under-the-same-sky", {
      coverImage: photo,
    }).missingPhotos(),
  ).toEqual([]);
  expect(
    photoRequirements("after-hours", {
      coverImage: photo,
      events: [{ id: "one", dressCode: "Formal" }],
      gallery: [0, 1, 2, 4].map((position) => ({ ...photo, position })),
    }).missingPhotos(),
  ).toEqual([]);
});
it("does not overwrite competing names, or combine photo changes with a reordered event", () => {
  expect(
    reconcileDraft(
      {},
      { couple: { partnerOne: "A" } },
      { couple: { partnerOne: "B" } },
    ),
  ).toBeUndefined();
  expect(
    reconcileDraft({}, { gallery: [photo] }, { events: [{ id: "e" }] }),
  ).toBeUndefined();
});
