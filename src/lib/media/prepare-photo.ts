import {
  imageTypeSchema,
  MAX_ORIGINAL_PHOTO_MB,
  MAX_ORIGINAL_PHOTO_MEGAPIXELS,
  MAX_PHOTO_EDGE,
  MAX_PHOTO_PIXELS,
  MAX_STUDIO_UPLOAD_BYTES,
} from "./contract";
import { readPhotoMetadata } from "./photo-metadata";

const unreadable =
  "We couldn’t open that photo. Choose a readable JPEG, PNG, or WebP image.";
const preparationFailed =
  "We couldn’t prepare that photo on this device. Try exporting a smaller JPEG.";

async function makeUploadCopy(image: HTMLImageElement, signal: AbortSignal) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error(preparationFailed);
  const longest = Math.max(image.naturalWidth, image.naturalHeight);
  const limit = Math.min(MAX_PHOTO_EDGE, longest);
  try {
    for (const factor of [1, 0.8, 0.6]) {
      signal.throwIfAborted();
      const scale = (limit * factor) / longest;
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.94),
      );
      signal.throwIfAborted();
      if (blob?.size && blob.size <= MAX_STUDIO_UPLOAD_BYTES) {
        const type = imageTypeSchema.parse(blob.type);
        return new File([blob], `cover.${type.split("/")[1]}`, { type });
      }
    }
    throw new Error(preparationFailed);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function preparePhotoPreview(file: File, signal: AbortSignal) {
  const type = imageTypeSchema.safeParse(file.type);
  if (!type.success) throw new Error("Choose a JPEG, PNG, or WebP image.");
  if (!file.size) throw new Error("Choose a photo that is not empty.");
  if (file.size > MAX_ORIGINAL_PHOTO_MB * 1_000_000)
    throw new Error(`Choose a photo up to ${MAX_ORIGINAL_PHOTO_MB} MB.`);

  signal.throwIfAborted();
  const metadata = await file.arrayBuffer().catch(() => {
    throw new Error(unreadable);
  });
  signal.throwIfAborted();
  const info = readPhotoMetadata(new Uint8Array(metadata), type.data);
  if (!info?.width || !info.height) throw new Error(unreadable);
  if (info.animated) throw new Error("Choose a still photo without animation.");
  const pixels = info.width * info.height;
  if (pixels > MAX_ORIGINAL_PHOTO_MEGAPIXELS * 1_000_000) {
    throw new Error(
      `Choose a photo up to ${MAX_ORIGINAL_PHOTO_MEGAPIXELS} megapixels.`,
    );
  }

  const src = URL.createObjectURL(file);
  let keepOriginalPreview = false;
  try {
    const image = new Image();
    image.src = src;
    await image.decode().catch(() => {
      throw new Error(unreadable);
    });
    if (!image.naturalWidth || !image.naturalHeight)
      throw new Error(unreadable);
    signal.throwIfAborted();
    if (file.size <= MAX_STUDIO_UPLOAD_BYTES && pixels <= MAX_PHOTO_PIXELS) {
      keepOriginalPreview = true;
      return { file, src };
    }
    const optimized = await makeUploadCopy(image, signal).catch(() => {
      signal.throwIfAborted();
      throw new Error(preparationFailed);
    });
    return { file: optimized, src: URL.createObjectURL(optimized) };
  } finally {
    if (!keepOriginalPreview) URL.revokeObjectURL(src);
  }
}
