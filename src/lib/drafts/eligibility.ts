import "server-only";
import { readEligibleListings } from "@/lib/eligible-listings";
import { getServerAuth } from "@/lib/auth/server";
import { canCreatePrivateDraft } from "@/lib/auth/service";

/** Presentation of eligibility. Draft creation is enforced by the database RPC. */
export async function readDraftTemplateKeys() {
  if (!canCreatePrivateDraft()) return [];
  const client = await getServerAuth();
  if (!client) return [];
  // Skip the optional display query for guests. A session never grants draft access.
  if (!(await client.auth.getSession()).data.session) return [];
  const rows = await readEligibleListings(client);
  return rows.map((row) => String(row.registry_key));
}
