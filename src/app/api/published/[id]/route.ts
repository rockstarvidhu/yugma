import { loadDraft, saveDraft } from "@/lib/drafts/http";
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/published/[id]">,
) {
  return loadDraft((await params).id, true);
}
export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/published/[id]">,
) {
  return saveDraft(request, (await params).id, "published");
}
