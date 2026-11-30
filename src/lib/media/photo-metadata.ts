import { matchesPhotoSignature, type PhotoUploadRequest } from "./contract";

type PhotoMetadata = { width: number; height: number; animated?: boolean };

function jpegMetadata(bytes: Uint8Array, view: DataView) {
  let offset = 2;
  while (bytes[offset++] === 0xff) {
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0x01) continue;
    if (
      marker === undefined ||
      marker === 0xda ||
      marker === 0xd9 ||
      offset + 2 > bytes.length
    )
      return;
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > bytes.length) return;
    // These three markers in the SOF range describe tables or extensions.
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      ![0xc4, 0xc8, 0xcc].includes(marker) &&
      length >= 8
    ) {
      return {
        width: view.getUint16(offset + 5),
        height: view.getUint16(offset + 3),
      };
    }
    offset += length;
  }
}

function pngMetadata(bytes: Uint8Array, view: DataView) {
  if (
    bytes.length < 33 ||
    view.getUint32(8) !== 13 ||
    String.fromCharCode(...bytes.subarray(12, 16)) !== "IHDR"
  )
    return;
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  // APNG declares animation before its first image-data chunk.
  for (let offset = 33; offset + 12 <= bytes.length;) {
    const length = view.getUint32(offset);
    const next = offset + length + 12;
    if (next > bytes.length) return;
    const chunk = String.fromCharCode(
      ...bytes.subarray(offset + 4, offset + 8),
    );
    if (chunk === "acTL") return { width, height, animated: true };
    if (chunk === "IDAT") return { width, height };
    offset = next;
  }
}

function webpMetadata(bytes: Uint8Array, view: DataView) {
  if (bytes.length < 20) return;
  const chunk = String.fromCharCode(...bytes.subarray(12, 16));
  const length = view.getUint32(16, true);
  if (20 + length > bytes.length) return;
  if (chunk === "VP8X" && length >= 10) {
    return {
      width: (view.getUint32(24, true) & 0xffffff) + 1,
      height: view.getUint16(27, true) + (bytes[29] << 16) + 1,
      animated: Boolean(bytes[20] & 0x02),
    };
  }
  if (chunk === "VP8L" && length >= 5 && bytes[20] === 0x2f) {
    const dimensions = view.getUint32(21, true);
    return {
      width: (dimensions & 0x3fff) + 1,
      height: ((dimensions >>> 14) & 0x3fff) + 1,
    };
  }
  if (
    chunk === "VP8 " &&
    length >= 10 &&
    bytes[23] === 0x9d &&
    bytes[24] === 0x01 &&
    bytes[25] === 0x2a
  ) {
    return {
      width: view.getUint16(26, true) & 0x3fff,
      height: view.getUint16(28, true) & 0x3fff,
    };
  }
}

export function readPhotoMetadata(
  bytes: Uint8Array,
  type: PhotoUploadRequest["type"],
): PhotoMetadata | undefined {
  if (!matchesPhotoSignature(bytes, type)) return;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (type === "image/jpeg") return jpegMetadata(bytes, view);
  if (type === "image/png") return pngMetadata(bytes, view);
  return webpMetadata(bytes, view);
}
