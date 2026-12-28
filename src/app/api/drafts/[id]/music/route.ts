import { uploadMusic } from "@/lib/media/music-http";
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/drafts/[id]/music">,
) {
  return uploadMusic(request, (await params).id);
}
