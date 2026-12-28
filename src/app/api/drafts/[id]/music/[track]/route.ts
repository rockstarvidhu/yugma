import { readMusic } from "@/lib/media/music-http";
export async function GET(
  request: Request,
  { params }: RouteContext<"/api/drafts/[id]/music/[track]">,
) {
  const { id, track } = await params;
  return readMusic(request, { draft: id, track });
}
