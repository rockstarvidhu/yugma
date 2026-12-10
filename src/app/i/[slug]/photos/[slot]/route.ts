import { loadCheckoutGuestContent } from "@/lib/publish/store";
import { openStorage } from "@/lib/media/storage";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/i/[slug]/photos/[slot]">,
) {
  const { slug, slot } = await params;
  const headers = { "Cache-Control": "no-store" };
  try {
    const publication = await loadCheckoutGuestContent(slug);
    const photo = publication?.media.find((image) => image.slot === slot);
    if (!photo) return new Response(null, { status: 404, headers });
    const storage = openStorage();
    if (!storage) return new Response(null, { status: 503, headers });
    const image = await storage.final(photo.draftId, photo.assetId);
    if (image.status === 404) {
      void image.body?.cancel().catch(() => undefined);
      return new Response(null, { status: 404, headers });
    }
    if (
      !image.ok ||
      image.headers.get("content-type") !== "image/webp" ||
      Number(image.headers.get("content-length")) !== photo.bytes ||
      !image.body
    ) {
      void image.body?.cancel().catch(() => undefined);
      return new Response(null, { status: 502, headers });
    }
    return new Response(image.body, {
      headers: {
        ...headers,
        "Content-Type": "image/webp",
        "Content-Length": String(photo.bytes),
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
