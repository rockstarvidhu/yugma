import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

// Only use a database-issued invitation UUID. Never trust a path from invitation JSON.
export async function sweepWedding(
  client: SupabaseClient,
  bucket: string,
  id: string,
) {
  const prefix = "draft-media/" + z.uuid().parse(id);
  const storage = client.storage.from(bucket);
  for (let batch = 0; batch < 5; batch++) {
    const { data, error } = await storage.list(prefix, {
      limit: 100,
      offset: 0,
    });
    if (error || !data) throw new Error("Unable to verify private media");
    if (!data.length) return;
    const keys = data.map((item) => prefix + "/" + z.uuid().parse(item.name));
    const result = await storage.remove(keys);
    if (result.error) throw new Error("Media cleanup pending");
  }
  throw new Error("Additional page required");
}
