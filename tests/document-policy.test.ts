// @vitest-environment node
import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import { proxy } from "../src/proxy";
import { createAuthClient, getSupabaseConfig } from "../src/lib/auth/client";

vi.mock("../src/lib/auth/client", () => ({
  getSupabaseConfig: vi.fn(),
  createAuthClient: vi.fn(),
}));

it("binds a fresh framework nonce to the response, including refreshed sessions", async () => {
  vi.mocked(getSupabaseConfig).mockReturnValue({
    url: "https://example.org",
    key: "fake",
  });
  vi.mocked(createAuthClient).mockImplementation(
    (_, cookies) =>
      ({
        auth: {
          getClaims: async () =>
            cookies.setAll?.(
              [
                {
                  name: "session",
                  value: "refreshed",
                  options: { httpOnly: true },
                },
              ],
              {},
            ),
        },
      }) as unknown as ReturnType<typeof createAuthClient>,
  );
  const policies = new Set<string>();
  for (let i = 0; i < 2; i++) {
    const r = await proxy(
      new NextRequest("https://example.org/studio", {
        headers: { "content-security-policy": "script-src 'nonce-untrusted'" },
      }),
    );
    const report = r.headers.get("content-security-policy-report-only")!;
    expect(report).toMatch(/script-src 'self' 'nonce-[a-f0-9]{32}'/);
    expect(r.headers.get("x-middleware-request-content-security-policy")).toBe(
      report,
    );
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    expect(r.cookies.get("session")?.value).toBe("refreshed");
    policies.add(report);
  }
  expect(policies.size).toBe(2);
});

it("avoids session work on guest documents and skips nonces for flight requests", async () => {
  vi.clearAllMocks();
  for (const path of [
    "/i/fixture",
    "/demo/noor",
    "/guides/fixture",
    "/support",
    "/reset-password/verify",
  ]) {
    const res = await proxy(new NextRequest("https://example.org" + path));
    expect(res.headers.get("content-security-policy-report-only")).toContain(
      "'nonce-",
    );
  }
  expect(getSupabaseConfig).not.toHaveBeenCalled();
  const r = await proxy(
    new NextRequest("https://example.org/support", { headers: { rsc: "1" } }),
  );
  expect(r.headers.has("content-security-policy-report-only")).toBe(false);
});
