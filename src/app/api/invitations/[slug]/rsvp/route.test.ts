import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";
import { invitationRsvpMode, submitRsvp } from "@/lib/rsvp/store";
vi.mock("@/lib/rsvp/store", () => ({
  rsvpOrigin: () => "https://example.test",
  invitationRsvpMode: vi.fn(),
  submitRsvp: vi.fn(),
}));
const url = "https://example.test/api/invitations/scrapbook-fixture/rsvp";
const requestId = "a0000000-0000-4000-8000-000000000001";
const payload = {
  requestId,
  name: "Fictional Guest",
  attendance: { status: "attending", guests: 2 },
};
function send(body: unknown = payload, origin = "https://example.test") {
  return POST(
    new Request(url, {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ slug: "scrapbook-fixture" }) },
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(invitationRsvpMode).mockReturnValue("test");
});
it("leaves the public route closed by default and rejects cross-origin, oversized and invalid requests", async () => {
  vi.mocked(invitationRsvpMode).mockReturnValueOnce(null);
  expect((await send()).status).toBe(404);
  expect((await send(payload, "https://other.example")).status).toBe(403);
  expect((await send({ ...payload, message: "x".repeat(5000) })).status).toBe(
    413,
  );
  expect(
    (await send({ ...payload, attendance: { status: "declining", guests: 1 } }))
      .status,
  ).toBe(422);
  expect((await send({ ...payload, owner_id: requestId })).status).toBe(422);
  expect(submitRsvp).not.toHaveBeenCalled();
});
it("maps idempotent retries, conflicts, closed invitations and rate limits without returning guest data", async () => {
  vi.mocked(submitRsvp)
    .mockResolvedValueOnce("saved")
    .mockResolvedValueOnce("duplicate")
    .mockResolvedValueOnce("conflict")
    .mockResolvedValueOnce("closed")
    .mockResolvedValueOnce("limited");
  for (const status of [200, 200, 409, 404, 429]) {
    const response = await send();
    expect(response.status).toBe(status);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(await response.text()).not.toContain(payload.name);
  }
  expect(submitRsvp).toHaveBeenCalledWith("scrapbook-fixture", payload);
});
