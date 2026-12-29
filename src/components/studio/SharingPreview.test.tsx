import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { expect, it, vi, afterEach } from "vitest";
import { SharingPreview } from "./SharingPreview";
import { readEditorSnapshot } from "@/lib/studio/draft-fields";
import { privatePhotoReference } from "@/lib/media/contract";
import { sharingOptions, choosePhoto } from "@/lib/publish/sharing";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
const id = "629f83d9-fa80-4ac5-900e-2c1c0e1c8df7";
const other = "9306b9fb-de4b-4161-b9da-8d8ed28b3436";
const photo = { src: privatePhotoReference(id), alt: "Together" };
afterEach(cleanup);
it.each(getStorefrontCatalogue().map((t) => t.templateId))(
  "keeps the sharing selection through a %s editor snapshot",
  (key) => {
    const collection =
      key === "nayanakavya"
        ? { entreNous: { photos: { galleryTogether: photo } } }
        : [
              "scribbled-with-love",
              "kalyani",
              "the-terrace",
              "vow-in-velvet",
            ].includes(key)
          ? { scribbled: { photos: { storyPortrait: photo } } }
          : { gallery: [photo] };
    const draft = readEditorSnapshot(
      { ...collection, sharingPhoto: id },
      {},
    ).snapshot;
    expect(draft?.sharingPhoto).toBe(id);
    expect(
      choosePhoto(sharingOptions(draft!), draft?.sharingPhoto)?.assetId,
    ).toBe(id);
  },
);
it("uses the cover, allows a different uploaded photo, and resets to automatic without a logo option", () => {
  const change = vi.fn();
  const draft = {
    couple: { partnerOne: "Tara", partnerTwo: "Neel" },
    coverImage: photo,
    gallery: [{ ...photo, src: privatePhotoReference(other) }],
  };
  const ui = render(
    <SharingPreview draftId="draft" draft={draft} onChange={change} />,
  );
  expect(screen.getByText("Tara & Neel Wedding Invitation")).toBeVisible();
  expect(screen.getByRole("img")).toHaveAttribute(
    "src",
    "/api/drafts/draft/media/" + id,
  );
  expect(screen.queryByText(/logo/i)).toBeNull();
  fireEvent.change(screen.getByRole("combobox"), { target: { value: other } });
  expect(change).toHaveBeenCalledWith(other);
  ui.rerender(
    <SharingPreview
      draftId="draft"
      draft={{ ...draft, sharingPhoto: other }}
      onChange={change}
    />,
  );
  expect(screen.getByRole("img")).toHaveAttribute(
    "src",
    "/api/drafts/draft/media/" + other,
  );
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "" } });
  expect(change).toHaveBeenCalledWith(undefined);
});
it("uses rings when the selected image is gone and no uploaded photos remain", () => {
  render(
    <SharingPreview
      draftId="draft"
      draft={{ sharingPhoto: id }}
      onChange={vi.fn()}
    />,
  );
  expect(screen.getByRole("img", { name: "Wedding rings" })).toBeVisible();
});
