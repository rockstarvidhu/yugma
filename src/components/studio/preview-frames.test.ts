import { expect, it } from "vitest";
import { placeholder, previewFrames } from "./preview-frames";
import { mazhaSample } from "@/templates/mazha/sample";
import { draftMediaPath, privatePhotoReference } from "@/lib/media/contract";

it("only replaces the last Mazha placeholder and restores it on removal", () => {
  const draftId = "e1000000-0000-4000-8000-000000000001";
  const asset = "a1000000-0000-4000-8000-000000000001";
  const image = {
    src: privatePhotoReference(asset),
    position: 1,
    alt: "Last frame",
    focalPosition: { x: 0.4, y: 0.3, zoom: 1.4 },
  };
  const data = { ...mazhaSample, gallery: [image] };
  const frames = previewFrames("mazha", data, draftId);
  expect(frames.publishedCover).toEqual(placeholder);
  expect(frames.publishedGallery).toEqual([
    { ...placeholder, src: placeholder.src + "#gallery-0", position: 0 },
    { ...image, src: draftMediaPath(draftId, asset) },
  ]);
  expect(data.gallery).toEqual([image]);
  expect(
    previewFrames("mazha", mazhaSample, draftId).publishedGallery?.[1].src,
  ).toBe(placeholder.src + "#gallery-1");
  const pending = previewFrames("mazha", data, draftId, {
    field: "gallery.0",
    source: { src: "blob:preview", alt: "Uploading" },
  });
  expect(pending.publishedGallery?.[0].src).toBe("blob:preview");
  expect(pending.publishedGallery?.[1]).toEqual(frames.publishedGallery?.[1]);
  expect(data.gallery).toEqual([image]);
});
