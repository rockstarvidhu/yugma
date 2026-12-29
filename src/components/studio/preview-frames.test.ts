import { expect, it } from "vitest";
import { previewFrames } from "./preview-frames";
import { mazhaSample, mazhaSamplePhotos } from "@/templates/mazha/sample";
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
  expect(frames.publishedCover).toEqual(mazhaSamplePhotos[0]);
  expect(frames.publishedGallery).toEqual([
    { ...mazhaSamplePhotos[1], position: 0 },
    { ...image, src: draftMediaPath(draftId, asset) },
  ]);
  expect(data.gallery).toEqual([image]);
  expect(
    previewFrames("mazha", mazhaSample, draftId).publishedGallery?.[1].src,
  ).toBe(mazhaSamplePhotos[2].src);
});
