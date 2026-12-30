import { it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { albumListing } from "@/templates/all-of-us/content";
import { privatePhotoReference, draftMediaPath } from "@/lib/media/contract";
import { CheckoutView, deadlines } from "./CheckoutView";
it("matches the wedding retention calendar for short months and leap years", () => {
  expect(deadlines("2027-11-30")).toEqual({
    lock: "4 Dec 2027",
    expiry: "29 Feb 2028",
  });
  expect(deadlines("2027-01-31")).toEqual({
    lock: "4 Feb 2027",
    expiry: "30 Apr 2027",
  });
});

it("uses the draft portrait before gallery or catalogue artwork and opens its saved preview", () => {
  const cover = "a1000000-0000-4000-8000-000000000001";
  const gallery = "a1000000-0000-4000-8000-000000000002";
  const id = "e1000000-0000-4000-8000-000000000001";
  function markup(first?: string, second?: string) {
    const draft = {
      id,
      templateId: id,
      templateKey: "all-of-us",
      version: 1,
      schemaVersion: 1 as const,
      updatedAt: "2026-12-20T12:00:00Z",
      data: {
        coverImage: first
          ? { src: privatePhotoReference(first), alt: "Cover" }
          : undefined,
        gallery: second
          ? [{ src: privatePhotoReference(second), alt: "Photo" }]
          : undefined,
        timeZone: "America/New_York",
        events: [
          {
            id: "ceremony",
            title: "Wedding",
            startsAt: "2027-06-18T20:00:00-04:00",
          },
        ],
      },
    };
    return renderToStaticMarkup(
      <CheckoutView
        draft={draft}
        template={albumListing}
        live
        previewable
        email="test@example.com"
        state="ready"
        total="₹1,699"
        policies={null}
      >
        Pay
      </CheckoutView>,
    );
  }
  const html = markup(cover, gallery);
  expect(html).toContain(draftMediaPath(id, cover));
  expect(html).not.toContain(draftMediaPath(id, gallery));
  expect(html).toContain("/studio/" + id + "?preview=1");
  expect(html).toContain("18 June 2027");
  expect(html).toContain("23 Jun 2027");
  expect(markup(undefined, gallery)).toContain(draftMediaPath(id, gallery));
  const banner = markup().split("yc-details")[0];
  expect(decodeURIComponent(banner)).toContain(albumListing.preview.src);
});
