"use server";

import { refresh } from "next/cache";
import { getVerifiedSession } from "@/lib/auth/server";
import { isStorefrontTemplate } from "@/lib/storefront-catalogue";

export async function setFavourite(templateKey: string, saved: boolean) {
  if (typeof saved !== "boolean" || !isStorefrontTemplate(templateKey))
    return "This design is unavailable.";

  try {
    const session = await getVerifiedSession();
    if (!session) return "Sign in to save your favourites.";

    const favourites = session.client.from("template_favourites");
    const key = { owner_id: session.ownerId, template_key: templateKey };
    const { error } = saved
      ? await favourites.upsert(key, {
          onConflict: "owner_id,template_key",
          ignoreDuplicates: true,
        })
      : await favourites.delete().match(key);
    if (error) return "Favourites couldn’t be updated. Try again.";
  } catch {
    return "Favourites couldn’t be updated. Try again.";
  }

  refresh();
  return null;
}
