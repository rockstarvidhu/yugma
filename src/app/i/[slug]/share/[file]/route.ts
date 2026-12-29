import sharp from "sharp";
import { loadPublicInvitation } from "@/lib/publish/store";
import { sharingImage } from "@/lib/publish/share-image";
import { readLimitedBytes } from "@/lib/media/image";
import { MAX_PHOTO_PIXELS } from "@/lib/media/contract";
import { openStorage } from "@/lib/media/storage";
import { shareSlugSchema } from "@/lib/publish/contract";

export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, noarchive",
};
function fail(status = 404) {
  return new Response(null, { status, headers });
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/i/[slug]/share/[file]">,
) {
  const { slug, file } = await params;
  if (
    !shareSlugSchema.safeParse(slug).success ||
    !/^[a-f0-9]{16}\.jpg$/.test(file)
  )
    return fail();
  try {
    const invitation = await loadPublicInvitation(slug);
    if (!invitation) return fail();
    const selected = await sharingImage(slug, invitation);
    if (!selected || file !== selected.version + ".jpg") return fail();
    const { photo } = selected;
    const storage = openStorage();
    if (!storage) return fail(503);
    const source = await storage.final(photo.draftId, photo.assetId);
    if (
      !source.ok ||
      source.headers.get("content-type") !== "image/webp" ||
      Number(source.headers.get("content-length")) !== photo.bytes
    ) {
      await source.body?.cancel();
      return fail(source.status === 404 ? 404 : 502);
    }
    const input = await readLimitedBytes(source, photo.bytes);
    if (input.length !== photo.bytes) return fail(502);
    const image = sharp(input, { limitInputPixels: MAX_PHOTO_PIXELS });
    const { width, height, format } = await image.metadata();
    if (format !== "webp" || !width || !height) return fail(502);
    const { x = 0.5, y = 0.5, zoom = 1 } = photo.focalPosition ?? {};
    const side = Math.max(1, Math.round(Math.min(width, height) / zoom));
    const square = image
      .extract({
        left: Math.round((width - side) * x),
        top: Math.round((height - side) * y),
        width: side,
        height: side,
      })
      .resize(600, 600)
      .flatten({ background: "#f7f3ea" });
    let jpeg = await square.clone().jpeg({ quality: 80 }).toBuffer();
    if (jpeg.length > 250000)
      jpeg = await square.jpeg({ quality: 60 }).toBuffer();
    return new Response(new Uint8Array(jpeg), {
      headers: {
        ...headers,
        "Content-Type": "image/jpeg",
        "Content-Length": String(jpeg.length),
      },
    });
  } catch {
    return fail(503);
  }
}
