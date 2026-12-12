"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getVerifiedSession } from "@/lib/auth/server";
import { canCreatePrivateDraft, createServiceClient } from "@/lib/auth/service";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import { draftIdSchema } from "@/lib/drafts/contract";
import { loadDraft } from "@/lib/drafts/store";
import { loadNoorCheckoutDraft } from "@/lib/checkout/store";
import { getCheckoutKey } from "@/lib/checkout/gateway";
import { invitationSchema } from "@/lib/invitation-schema";

export async function saveFavourite(templateKey: string, saving: boolean) {
  if (typeof saving !== "boolean" ||
      !getStorefrontCatalogue().some((item) => item.templateId === templateKey)) {
    return "This template is unavailable.";
  }
  try {
    const reader = await getVerifiedSession();
    if (!reader || !canCreatePrivateDraft()) return "Sign in to save a template.";
    const table = createServiceClient().from("invitation_wishlist");
    if (saving) {
      const {error} = await table.insert({owner_id:reader.ownerId,template_key:templateKey});
      if (error && error.code !== "23505") throw error;
    } else {
      const {error} = await table.delete().eq("owner_id",reader.ownerId).eq("template_key",templateKey);
      if (error) throw error;
    }
  } catch {
    return "Couldn’t update your wishlist. Try again.";
  }
  refresh();
}

export async function changeCart(_state: string | null, data: FormData) {
  const id = draftIdSchema.safeParse(data.get("draft"));
  const operation = data.get("operation");
  if (!id.success || (operation !== "add" && operation !== "remove")) return "This invitation is unavailable.";
  try {
    const reader = await getVerifiedSession();
    if (!reader || !canCreatePrivateDraft()) return "Sign in to update your cart.";
    const table = createServiceClient().from("invitation_cart");
    if (operation === "add") {
      const [eligible, draft] = await Promise.all([loadNoorCheckoutDraft(reader,id.data),loadDraft(reader,id.data)]);
      if (!eligible || !draft || !getCheckoutKey()) return "This invitation is unavailable for checkout.";
      if (!invitationSchema.safeParse(draft.data).success) return "Complete and save your invitation before adding it to the cart.";
      const {error} = await table.insert({owner_id:reader.ownerId,invitation_id:id.data});
      if (error && error.code !== "23505") throw error;
    } else {
      const {error} = await table.delete().eq("owner_id",reader.ownerId).eq("invitation_id",id.data);
      if (error) throw error;
    }
  } catch {
    return "Couldn’t update your cart. Try again.";
  }
  refresh();
  return operation === "add" ? "Invitation added to your cart." : null;
}

export async function updateAccountName(_state: {ok:boolean;message:string}|null, data:FormData) {
  const name = z.string().trim().min(1).max(100).safeParse(data.get("name"));
  if (!name.success) return {ok:false,message:"Enter a name between 1 and 100 characters."};
  try {
    const reader = await getVerifiedSession();
    if (!reader) return {ok:false,message:"Sign in again to update your name."};
    const {error} = await reader.client.auth.updateUser({data:{full_name:name.data}});
    if (error) throw error;
  } catch {
    return {ok:false,message:"Couldn’t save your name. Try again."};
  }
  refresh();
  return {ok:true,message:"Name saved."};
}
