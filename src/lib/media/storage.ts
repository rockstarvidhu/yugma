import "server-only";
import { AwsClient } from "aws4fetch";
import { createServiceClient, getServiceConfig } from "@/lib/auth/service";
import {
  draftMediaPath,
  UPLOAD_EXPIRY_SECONDS,
  type PhotoUploadRequest,
} from "./contract";

const stagingKey = (draft: string, id: string) => `incoming/${draft}/${id}`;
export const finalKey = (draft: string, id: string) =>
  `draft-media/${draft}/${id}`;

function settings() {
  const {
    R2_ACCOUNT_ID: account,
    R2_ACCESS_KEY_ID: accessKeyId,
    R2_SECRET_ACCESS_KEY: secretAccessKey,
    R2_PRIVATE_BUCKET: bucket,
    R2_LOCAL_ENDPOINT: local,
  } = process.env;
  if (
    !account ||
    !/^[0-9a-f]{32}$/.test(account) ||
    !accessKeyId ||
    !secretAccessKey ||
    !bucket ||
    !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket)
  )
    return;
  const endpoint = local
    ? URL.parse(local)
    : new URL(`https://${account}.r2.cloudflarestorage.com`);
  if (
    !endpoint ||
    (local &&
      (endpoint.hostname !== "127.0.0.1" ||
        endpoint.protocol !== "http:" ||
        endpoint.origin !== local))
  )
    return;
  return { endpoint, bucket, accessKeyId, secretAccessKey };
}

function supabaseStorageConfig(bucket: string) {
  const config = getServiceConfig();
  if (config && /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket))
    return { ...config, bucket };
}

export function privateMediaConfigured() {
  const bucket = process.env.SUPABASE_PRIVATE_MEDIA_BUCKET;
  return Boolean(bucket ? supabaseStorageConfig(bucket) : settings());
}

export function openStorage() {
  const bucket = process.env.SUPABASE_PRIVATE_MEDIA_BUCKET;
  if (bucket) {
    const config = supabaseStorageConfig(bucket);
    if (config) return openSupabaseStorage(config);
    return;
  }

  const config = settings();
  if (!config) return;
  const signer = new AwsClient({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: "auto",
    retries: 0,
  });
  const url = (key: string) =>
    new URL(`/${config.bucket}/${key}`, config.endpoint);

  async function request(
    key: string,
    method: "GET" | "PUT" | "DELETE",
    headers?: HeadersInit,
    body?: Uint8Array<ArrayBuffer>,
  ) {
    const target = url(key);
    target.searchParams.set("X-Amz-Expires", "30");
    const signed = await signer.sign(target, {
      method,
      headers,
      body,
      aws: { signQuery: true, allHeaders: true },
    });
    return fetch(signed, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  }

  return {
    proxiedUploads: false as const,
    async signUpload(draft: string, id: string, upload: PhotoUploadRequest) {
      const target = url(stagingKey(draft, id));
      target.searchParams.set("X-Amz-Expires", String(UPLOAD_EXPIRY_SECONDS));
      const signed = await signer.sign(target, {
        method: "PUT",
        headers: {
          "Content-Type": upload.type,
          "Content-Length": String(upload.bytes),
          "If-None-Match": "*",
        },
        aws: { signQuery: true, allHeaders: true },
      });
      return signed.url;
    },
    staging: (draft: string, id: string) =>
      request(stagingKey(draft, id), "GET"),
    final: (draft: string, id: string) => request(finalKey(draft, id), "GET"),
    writeFinal: (draft: string, id: string, bytes: Uint8Array<ArrayBuffer>) =>
      request(
        finalKey(draft, id),
        "PUT",
        {
          "Content-Type": "image/webp",
          "Content-Length": String(bytes.length),
          "If-None-Match": "*",
          "Cache-Control": "private, no-store",
        },
        bytes,
      ),
    async deleteStaging(draft: string, id: string) {
      const result = await request(stagingKey(draft, id), "DELETE");
      if (!result.ok && result.status !== 404)
        throw new Error("R2 delete failed");
    },
    async deleteFinal(draft: string, id: string) {
      const result = await request(finalKey(draft, id), "DELETE");
      if (!result.ok && result.status !== 404)
        throw new Error("R2 delete failed");
    },
  };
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
  ) {
    const path = method === "GET" ? "object/authenticated" : "object";
    return fetch(`${url}/storage/v1/${path}/${bucket}/${key}`, {
      method,
      headers: {
        apikey: secret,
        Authorization: `Bearer ${secret}`,
        ...(bytes && {
          "Content-Type": "image/webp",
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
    proxiedUploads: true as const,
    signUpload: (draft: string, id: string) => draftMediaPath(draft, id),
    async final(draft: string, id: string) {
      const result = await objectRequest(finalKey(draft, id), "GET");
      if (result.status === 400) {
        const problem = await result.json().catch(() => null);
        if (problem?.code === "NoSuchKey" || problem?.statusCode === "404")
          return new Response(null, { status: 404 });
      }
      return result;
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
