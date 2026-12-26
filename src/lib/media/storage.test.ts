// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { openStorage, privateMediaConfigured } from "./storage";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/service", () => ({
  getServiceConfig: () => ({
    url: "https://unit.supabase.co",
    secret: "dummy",
  }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it.each(["", "../other"])(
  "fails closed without a valid private bucket (%s)",
  (bucket) => {
    vi.stubEnv("SUPABASE_PRIVATE_MEDIA_BUCKET", bucket);
    expect(privateMediaConfigured()).toBe(false);
    expect(openStorage()).toBeUndefined();
  },
);

it("writes once and reads through authenticated Supabase without redirects", async () => {
  vi.stubEnv("SUPABASE_PRIVATE_MEDIA_BUCKET", "private-unit-test");
  const request = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ code: "KeyAlreadyExists" }, { status: 409 }),
    )
    .mockResolvedValueOnce(new Response());
  vi.stubGlobal("fetch", request);
  const bucket = openStorage()!;
  expect(
    (await bucket.writeFinal("draft", "photo", new Uint8Array(1))).status,
  ).toBe(412);
  await bucket.final("draft", "photo");
  expect(request).toHaveBeenNthCalledWith(
    1,
    "https://unit.supabase.co/storage/v1/object/private-unit-test/draft-media/draft/photo",
    expect.objectContaining({
      method: "POST",
      headers: expect.objectContaining({
        "x-upsert": "false",
        "Content-Type": "image/webp",
      }),
    }),
  );
  expect(request).toHaveBeenNthCalledWith(
    2,
    "https://unit.supabase.co/storage/v1/object/authenticated/private-unit-test/draft-media/draft/photo",
    expect.objectContaining({
      method: "GET",
      redirect: "error",
      cache: "no-store",
    }),
  );
});
