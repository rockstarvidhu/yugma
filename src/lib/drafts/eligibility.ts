import "server-only";
import { isRetiredTemplate } from "@/lib/template-lifecycle";
import { getServerAuth } from "@/lib/auth/server";
import { canCreatePrivateDraft } from "@/lib/auth/service";

/** Presentation of eligibility. Draft creation is enforced by the database RPC. */
export async function readDraftTemplateKeys() {
  if (!canCreatePrivateDraft()) return [];
  const client = await getServerAuth();
  if (!client) return [];
  const { data, error } = await client
    .from("templates")
    .select("registry_key")
    .eq("draft_eligible", true);
  if (error) throw error;
  return (data ?? [])
    .map((row) => String(row.registry_key))
    .filter((key) => !isRetiredTemplate(key));
}
