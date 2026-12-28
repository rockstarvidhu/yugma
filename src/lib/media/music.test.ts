// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { mp3Frames, MAX_MUSIC_BYTES } from "./music";
import { readMusic, uploadMusic } from "./music-http";
import { invitationDraftSchema } from "@/lib/invitation-schema";
const draft = crypto.randomUUID(),
  track = crypto.randomUUID(),
  ownerId = crypto.randomUUID();
const { rpc, read, write, session, load, locked, mode } = vi.hoisted(() => ({
  rpc: vi.fn(),
  read: vi.fn(),
  write: vi.fn(),
  session: vi.fn(),
  load: vi.fn(),
  locked: vi.fn(),
  mode: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/service", () => ({ createServiceClient: () => ({ rpc }) }));
vi.mock("@/lib/auth/server", () => ({ getVerifiedSession: session }));
vi.mock("@/lib/drafts/store", () => ({
  loadDraft: load,
  loadOwnedPublishedInvitation: vi.fn(),
  weddingLocked: locked,
}));
vi.mock("@/lib/publish/store", () => ({ existingPublicationMode: mode }));
vi.mock("./storage", () => ({
  openStorage: () => ({ readMusic: read, writeMusic: write }),
}));
const file = new Uint8Array(417 * 3);
for (const i of [0, 417, 834]) file.set([255, 251, 144, 0], i);
const request = (data: Uint8Array<ArrayBuffer>) =>
  new Request("http://localhost/", {
    method: "POST",
    body: data,
    headers: { "Content-Type": "audio/mpeg" },
  });
beforeEach(() => {
  vi.resetAllMocks();
  session.mockResolvedValue({ ownerId });
  load.mockResolvedValue({ id: draft });
  mode.mockReturnValue("test");
});
describe("invitation audio", () => {
  it("rejects truncated, oversized and spoofed audio and removes ID3 tags", () => {
    expect(mp3Frames(file.slice(0, -1))).toBeUndefined();
    expect(mp3Frames(new Uint8Array(MAX_MUSIC_BYTES + 1))).toBeUndefined();
    expect(mp3Frames(new Uint8Array(400))).toBeUndefined();
    expect(
      mp3Frames(new Uint8Array([73, 68, 51, 3, 0, 0, 0, 0, 0, 1, 17, ...file])),
    ).toEqual(file);
  });
  it("stores an opaque reference only, never an external URL", () => {
    expect(
      invitationDraftSchema.safeParse({
        music: { enabled: true, uploadId: track, useUpload: true },
      }).success,
    ).toBe(true);
    expect(
      invitationDraftSchema.safeParse({
        music: { enabled: true, uploadId: "https://example.com/file.mp3" },
      }).success,
    ).toBe(false);
  });
  it("checks owner, lock and file before storage", async () => {
    session.mockResolvedValueOnce(null);
    expect((await uploadMusic(request(file), draft)).status).toBe(401);
    load.mockResolvedValueOnce(null);
    expect((await uploadMusic(request(file), draft)).status).toBe(404);
    locked.mockResolvedValueOnce(true);
    expect((await uploadMusic(request(file), draft)).status).toBe(423);
    expect((await uploadMusic(request(new Uint8Array(30)), draft)).status).toBe(
      422,
    );
    expect(write).not.toHaveBeenCalled();
  });
  it("reserves and confirms a validated MP3 under the current owner", async () => {
    rpc
      .mockResolvedValueOnce({ data: "reserved" })
      .mockResolvedValueOnce({ data: true });
    write.mockResolvedValue(new Response());
    const response = await uploadMusic(request(file), draft);
    const { id } = await response.json();
    expect(write).toHaveBeenCalledWith(draft, id, file);
    expect(rpc).toHaveBeenCalledWith("finish_invitation_music", {
      p_owner: ownerId,
      p_draft: draft,
      p_track: id,
    });
  });
  it("does not serve a missing or revoked publication", async () => {
    rpc.mockReturnValue({ maybeSingle: () => ({ data: null }) });
    expect(
      (await readMusic(new Request("http://localhost/"), { slug: "guest" }))
        .status,
    ).toBe(404);
    expect(read).not.toHaveBeenCalled();
  });
  it.each([true, false])(
    "plays a private byte range even when the provider ignores Range (%s)",
    async (full) => {
      rpc.mockReturnValue({
        maybeSingle: () => ({
          data: { draft_id: draft, track_id: track, size_bytes: file.length },
        }),
      });
      read.mockResolvedValue(
        new Response(full ? file : file.slice(1, 4), {
          status: full ? 200 : 206,
          headers: {
            "Content-Type": "audio/mpeg",
            "Content-Length": String(full ? file.length : 3),
            "Content-Range": "bytes 1-3/1251",
          },
        }),
      );
      const response = await readMusic(
        new Request("http://localhost/", { headers: { range: "bytes=1-3" } }),
        { slug: "guest" },
      );
      expect(rpc).toHaveBeenCalledWith("get_guest_music", {
        p_slug: "guest",
        p_mode: "test",
      });
      expect(response.status).toBe(206);
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      expect(new Uint8Array(await response.arrayBuffer())).toEqual(
        file.slice(1, 4),
      );
    },
  );
});
