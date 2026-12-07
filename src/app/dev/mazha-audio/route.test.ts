// @vitest-environment node
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { invitationAudioResponse } from "@/lib/invitation-audio-response";
import { GET } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/invitation-audio-response", () => ({
  invitationAudioResponse: vi.fn(),
}));

const localTrack = "/private/review/mazha.m4a";

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe("Mazha audio preview route", () => {
  it("selects the private override only for a loopback preview", () => {
    vi.stubEnv("VERCEL", undefined);
    vi.stubEnv("YUGMA_MAZHA_PREVIEW", "1");
    vi.stubEnv("YUGMA_MAZHA_REVIEW_AUDIO", localTrack);
    const request = new Request("http://127.0.0.1/dev/mazha-audio", {
      headers: { host: "127.0.0.1" },
    });
    GET(request);
    expect(invitationAudioResponse).toHaveBeenCalledWith(request, localTrack);
  });

  it.each([undefined, "relative.m4a", "/private/review/source.mp3"])(
    "uses the cleared test fixture for an unset or invalid override",
    (path) => {
      vi.stubEnv("VERCEL", undefined);
      vi.stubEnv("YUGMA_MAZHA_PREVIEW", "1");
      vi.stubEnv("YUGMA_MAZHA_REVIEW_AUDIO", path);
      const request = new Request("http://localhost/dev/mazha-audio", {
        headers: { host: "localhost" },
      });
      GET(request);
      expect(invitationAudioResponse).toHaveBeenCalledWith(
        request,
        join(process.cwd(), "public/media/soundtracks/mazha-monsoon-study.m4a"),
      );
    },
  );

  it.each([
    ["1", "1", { host: "localhost" }],
    [undefined, undefined, { host: "localhost" }],
    [undefined, "1", { host: "yugma.example" }],
    [
      undefined,
      "1",
      { host: "localhost", "x-forwarded-host": "yugma.example" },
    ],
    [undefined, "1", { host: "localhost", "sec-fetch-site": "cross-site" }],
  ] as const)(
    "rejects hosted, disabled or non-local playback",
    (vercel, preview, headers) => {
      vi.stubEnv("VERCEL", vercel);
      vi.stubEnv("YUGMA_MAZHA_PREVIEW", preview);
      vi.stubEnv("YUGMA_MAZHA_REVIEW_AUDIO", localTrack);
      const request = new Request("http://localhost/dev/mazha-audio", {
        headers,
      });
      GET(request);
      expect(invitationAudioResponse).toHaveBeenCalledWith(request, undefined);
    },
  );
});
