import "server-only";
import { isStorefrontTemplate } from "@/lib/storefront-catalogue";
import { getServerAuth } from "@/lib/auth/server";
import { canCreatePrivateDraft } from "@/lib/auth/service";

/** Presentation of eligibility. Draft creation is enforced by the database RPC. */
export async function readDraftTemplateKeys() {
  if (!canCreatePrivateDraft()) return [];
  const client = await getServerAuth();
  if (!client) return [];
  // Skip the optional display query for guests. A session never grants draft access.
  if (!(await client.auth.getSession()).data.session) return [];
  const { data, error } = await client
    .from("templates")
    .select("registry_key")
    .eq("draft_eligible", true);
  if (error) throw error;
  return (data ?? [])
    .map((row) => String(row.registry_key))
    .filter((key) => isStorefrontTemplate(key));
}
