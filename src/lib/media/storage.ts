import "server-only";
import { createServiceClient, getServiceConfig } from "@/lib/auth/service";
export const finalKey = (draft: string, id: string) =>
  `draft-media/${draft}/${id}`;

function supabaseStorageConfig(bucket: string) {
  if (process.env.VERCEL_ENV === "preview" && bucket !== "yugma-staging-photos")
    return;
  if (
    process.env.VERCEL_ENV === "production" &&
    bucket !== "yugma-production-photos"
  )
    return;
  const config = getServiceConfig();
  if (config && /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket))
    return { ...config, bucket };
}

export function privateMediaConfigured() {
  const bucket = process.env.SUPABASE_PRIVATE_MEDIA_BUCKET;
  return Boolean(bucket && supabaseStorageConfig(bucket));
}

export function openStorage() {
  const bucket = process.env.SUPABASE_PRIVATE_MEDIA_BUCKET;
  const config = bucket && supabaseStorageConfig(bucket);
  if (config) return openSupabaseStorage(config);
}

function openSupabaseStorage({
  url,
  secret,
  bucket,
}: NonNullable<ReturnType<typeof supabaseStorageConfig>>) {
  async function objectRequest(
    key: string,
    method: "GET" | "POST",
    bytes?: Uint8Array<ArrayBuffer>,
    contentType: "image/webp" | "audio/mpeg" = "image/webp",
    range?: string,
  ) {
    const path = method === "GET" ? "object/authenticated" : "object";
    return fetch(`${url}/storage/v1/${path}/${bucket}/${key}`, {
      method,
      headers: {
        apikey: secret,
        ...(range && { Range: range }),
        Authorization: `Bearer ${secret}`,
        ...(bytes && {
          "Content-Type": contentType,
          "Cache-Control": "private, no-store",
          "x-upsert": "false",
        }),
      },
      body: bytes,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  }

  return {
    async final(draft: string, id: string) {
      const result = await objectRequest(finalKey(draft, id), "GET");
      if (result.status === 400) {
        const problem = await result.json().catch(() => null);
        if (problem?.code === "NoSuchKey" || problem?.statusCode === "404")
          return new Response(null, { status: 404 });
      }
      return result;
    },
    async readMusic(draft: string, id: string, range?: string) {
      return objectRequest(
        finalKey(draft, id),
        "GET",
        undefined,
        "audio/mpeg",
        range,
      );
    },
    async writeMusic(
      draft: string,
      id: string,
      bytes: Uint8Array<ArrayBuffer>,
    ) {
      return objectRequest(finalKey(draft, id), "POST", bytes, "audio/mpeg");
    },
    async writeFinal(
      draft: string,
      id: string,
      bytes: Uint8Array<ArrayBuffer>,
    ) {
      const result = await objectRequest(finalKey(draft, id), "POST", bytes);
      if (result.status === 400 || result.status === 409) {
        const problem = await result.json().catch(() => null);
        if (
          problem?.code === "KeyAlreadyExists" ||
          problem?.code === "ResourceAlreadyExists"
        )
          return new Response(null, { status: 412 });
      }
      return result;
    },
    async deleteFinal(draft: string, id: string) {
      const { error } = await createServiceClient()
        .storage.from(bucket)
        .remove([finalKey(draft, id)]);
      if (error) throw new Error("Supabase Storage delete failed");
    },
  };
}
