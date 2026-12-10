import "server-only";
import { getServerAuth } from "@/lib/auth/server";

export async function readFavouriteTemplateKeys(ownerId: string) {
  const client = await getServerAuth();
  if (!client) throw new Error("Favourites are unavailable");

  const { data, error } = await client
    .from("template_favourites")
    .select("template_key")
    .eq("owner_id", ownerId);
  if (error) throw error;
  return (data ?? []).map(({ template_key }) => String(template_key));
}
