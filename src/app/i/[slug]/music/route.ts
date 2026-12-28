import { readMusic } from "@/lib/media/music-http";
export async function GET(
  request: Request,
  { params }: RouteContext<"/i/[slug]/music">,
) {
  return readMusic(request, await params);
}
