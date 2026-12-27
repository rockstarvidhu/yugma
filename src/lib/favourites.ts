import "server-only";
import { cache } from "react";
import { getServerAuth } from "@/lib/auth/server";

export const readFavouriteTemplateKeys = cache(async (ownerId: string) => {
  const client = await getServerAuth();
  if (!client) throw new Error("Favourites are unavailable");

  const { data, error } = await client
    .from("template_favourites")
    .select("template_key")
    .eq("owner_id", ownerId);
  if (error) throw error;
  return (data ?? []).map(({ template_key }) => String(template_key));
});
