// @vitest-environment node
import sharp from "sharp";
import { expect, it, vi, beforeEach } from "vitest";
import { sharingImage } from "@/lib/publish/share-image";
import { GET } from "./route";
const mocks = vi.hoisted(() => ({
  load: vi.fn(),
  final: vi.fn(),
  read: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/service", () => ({
  createServiceClient: () => ({
    from: () => ({
      select: () => ({
        eq() {
          return this;
        },
        maybeSingle: mocks.read,
      }),
    }),
  }),
}));
vi.mock("@/lib/publish/store", () => ({ loadPublicInvitation: mocks.load }));
vi.mock("@/lib/media/storage", () => ({
  openStorage: () => ({ final: mocks.final }),
}));
const slug = "wedding-test";
const request = (file: string) =>
  GET(new Request("https://example.org"), {
    params: Promise.resolve({ slug, file }),
  });
beforeEach(() => {
  vi.resetAllMocks();
  mocks.read.mockResolvedValue({ data: { choice: null } });
});
it("produces a square JPEG from only the selected published image and rejects stale versions", async () => {
  const input = await sharp({
    create: { width: 120, height: 80, channels: 3, background: "white" },
  })
    .webp()
    .toBuffer();
  const photo = {
    draftId: "draft",
    slot: "gallery-0",
    assetId: "two",
    bytes: input.length,
    focalPosition: { x: 1, y: 0, zoom: 1.5 },
  };
  const invitation = {
    coverFile: { ...photo, assetId: "one", slot: "cover" },
    media: [photo],
  };
  mocks.load.mockResolvedValue(invitation);
  mocks.read.mockResolvedValue({ data: { choice: "two" } });
  const selected = await sharingImage(slug, await mocks.load());
  const file = selected!.version + ".jpg";
  mocks.final.mockResolvedValue(
    new Response(new Uint8Array(input), {
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(input.length),
      },
    }),
  );
  const result = await request(file);
  expect(result.status).toBe(200);
  expect(mocks.final).toHaveBeenCalledWith("draft", "two");
  expect(result.headers.get("Cache-Control")).toContain("no-store");
  expect(
    await sharp(Buffer.from(await result.arrayBuffer())).metadata(),
  ).toMatchObject({ width: 600, height: 600, format: "jpeg" });
  mocks.read.mockResolvedValue({ data: { choice: "outside" } });
  expect((await request(file)).status).toBe(404);
  expect(mocks.final).toHaveBeenCalledTimes(1);
});
it("never opens storage for invalid, expired, revoked or unpublished links", async () => {
  mocks.load.mockResolvedValue(null);
  for (const file of ["anything", "1234567890abcdef.jpg"])
    expect((await request(file)).status).toBe(404);
  expect(mocks.final).not.toHaveBeenCalled();
});
