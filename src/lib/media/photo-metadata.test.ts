// @vitest-environment node
import sharp from "sharp";
import { expect, it } from "vitest";
import { readPhotoMetadata } from "./photo-metadata";

const portrait = () =>
  sharp({
    create: { width: 347, height: 761, channels: 3, background: "#5c344a" },
  });

it("reads the source dimensions from camera JPEGs, PNGs and each WebP header", async () => {
  const [jpeg, png, lossy, lossless, extended] = await Promise.all([
    portrait()
      .jpeg({ progressive: true })
      .withMetadata({ orientation: 6 })
      .toBuffer(),
    portrait().png().toBuffer(),
    portrait().webp().toBuffer(),
    portrait().webp({ lossless: true }).toBuffer(),
    portrait().webp().withMetadata().toBuffer(),
  ]);

  expect(readPhotoMetadata(jpeg, "image/jpeg")).toMatchObject({
    width: 347,
    height: 761,
  });
  expect(readPhotoMetadata(png, "image/png")).toMatchObject({
    width: 347,
    height: 761,
  });
  for (const webp of [lossy, lossless, extended]) {
    expect(readPhotoMetadata(webp, "image/webp")).toMatchObject({
      width: 347,
      height: 761,
    });
  }
  expect(readPhotoMetadata(jpeg.subarray(0, 16), "image/jpeg")).toBeUndefined();
  expect(readPhotoMetadata(png, "image/webp")).toBeUndefined();
});

it("identifies PNG and WebP animation markers before preparing a still upload", async () => {
  const png = await portrait().png().toBuffer();
  const animationControl = Buffer.alloc(20);
  animationControl.writeUInt32BE(8, 0);
  animationControl.write("acTL", 4, "ascii");
  const apng = Buffer.concat([
    png.subarray(0, 33),
    animationControl,
    png.subarray(33),
  ]);
  expect(readPhotoMetadata(apng, "image/png")?.animated).toBe(true);

  const webp = await portrait().webp().withMetadata().toBuffer();
  expect(webp.toString("ascii", 12, 16)).toBe("VP8X");
  webp[20] |= 0x02;
  expect(readPhotoMetadata(webp, "image/webp")?.animated).toBe(true);
});
