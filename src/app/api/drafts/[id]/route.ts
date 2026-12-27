import { loadDraft, saveDraft, deleteDraft } from "@/lib/drafts/http";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/drafts/[id]">,
) {
  return loadDraft((await context.params).id);
}

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/drafts/[id]">,
) {
  return saveDraft(request, (await context.params).id);
}

export async function PUT(
  request: Request,
  context: RouteContext<"/api/drafts/[id]">,
) {
  return saveDraft(request, (await context.params).id, "replace");
}

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/drafts/[id]">,
) {
  return deleteDraft(request, (await context.params).id);
}
