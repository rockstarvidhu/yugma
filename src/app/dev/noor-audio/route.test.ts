// @vitest-environment node
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { GET } from "./route";
import { noorReviewAudioFile } from "@/lib/noor-preview";

vi.mock("server-only", () => ({}));

afterEach(() => vi.unstubAllEnvs());

function preview(file: string | undefined) {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("VERCEL", undefined);
  vi.stubEnv("YUGMA_NOOR_PREVIEW", "1");
  vi.stubEnv("YUGMA_NOOR_REVIEW_AUDIO", file);
}

function request(headers: HeadersInit = {}) {
  return new Request("http://127.0.0.1/dev/noor-audio", {
    headers: { host: "127.0.0.1", ...headers },
  });
}

it("serves byte ranges from an explicitly configured local review file without caching", async () => {
  const directory = await mkdtemp(join(tmpdir(), "noor-audio-test-"));
  try {
    const file = join(directory, "test.m4a");
    await writeFile(file, new Uint8Array([1, 2, 3, 4]));
    preview(file);
    const response = await GET(request({ range: "bytes=1-2" }));
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe("bytes 1-2/4");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("cross-origin-resource-policy")).toBe(
      "same-origin",
    );
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(
      new Uint8Array([2, 3]),
    );
  } finally {
    await rm(directory, { recursive: true });
  }
});

it.each<HeadersInit>([
  { host: "example.com" },
  { "x-forwarded-host": "example.com" },
  { forwarded: "host=example.com" },
  { "sec-fetch-site": "cross-site" },
])(
  "does not serve a local track when request headers are %j",
  async (headers) => {
    preview("/private/noor.m4a");
    expect(noorReviewAudioFile(request(headers).headers)).toBeUndefined();
  },
);

it("fails closed with missing configuration, on Vercel, or outside preview", async () => {
  preview(undefined);
  expect(noorReviewAudioFile(request().headers)).toBeUndefined();
  vi.stubEnv("YUGMA_NOOR_REVIEW_AUDIO", "/private/noor.m4a");
  vi.stubEnv("VERCEL", "1");
  expect(noorReviewAudioFile(request().headers)).toBeUndefined();
  vi.stubEnv("VERCEL", undefined);
  vi.stubEnv("YUGMA_NOOR_PREVIEW", undefined);
  expect(noorReviewAudioFile(request().headers)).toBeUndefined();
});
