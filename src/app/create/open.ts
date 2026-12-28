"use server";
import { getVerifiedSession } from "@/lib/auth/server";
import { canCreatePrivateDraft } from "@/lib/auth/service";
import { createDraft, findLatestOwnedDraft } from "@/lib/drafts/store";
import { createDraftSchema, DRAFT_SCHEMA_VERSION } from "@/lib/drafts/contract";
import { isStorefrontTemplate } from "@/lib/storefront-catalogue";
import { studioTemplateVisible } from "@/lib/mazha-preview";
import { catalogueRegistry } from "@/templates/catalogue";
import { initialData } from "./initial-data";
// A draft is only created on an explicit POST, never by prefetching a link.
export async function openInvitation(
  templateKey: string,
  fresh: boolean,
): Promise<{ id: string } | { status: number }> {
  if (
    typeof templateKey !== "string" ||
    typeof fresh !== "boolean" ||
    !isStorefrontTemplate(templateKey)
  )
    return { status: 422 };
  const design = catalogueRegistry.get(templateKey);
  if (!design || !studioTemplateVisible(design)) return { status: 422 };
  const session = await getVerifiedSession();
  if (!session) return { status: 401 };
  if (!canCreatePrivateDraft()) return { status: 503 };
  const { data, error } = await session.client
    .from("templates")
    .select("id,draft_eligible")
    .eq("registry_key", templateKey)
    .maybeSingle();
  if (error) return { status: 503 };
  if (data?.draft_eligible !== true) return { status: 422 };
  if (!fresh) {
    const recent = await findLatestOwnedDraft(session, data.id);
    if (recent) return { id: recent };
  }
  const input = createDraftSchema.parse({
    templateKey,
    schemaVersion: DRAFT_SCHEMA_VERSION,
    data: initialData(templateKey),
  });
  const draft = await createDraft(session.ownerId, templateKey, input.data);
  return draft?.templateKey === templateKey
    ? { id: draft.id }
    : { status: 422 };
}
