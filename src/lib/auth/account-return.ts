import "server-only";
import type { getServerAuth } from "./server";

export async function defaultAccountReturn(
  client: NonNullable<Awaited<ReturnType<typeof getServerAuth>>>,
  ownerId: string | undefined,
) {
  if (!ownerId) return "/";
  const { data } = await client
    .from("invitations")
    .select("id")
    .eq("owner_id", ownerId)
    .limit(1);
  return data?.length ? "/studio" : "/";
}
