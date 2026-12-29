// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import config from "../next.config";

it("guards responses while keeping same-origin invitation frames usable", async () => {
  expect(config.poweredByHeader).toBe(false);
  const rules = await config.headers!();
  const common = rules.find((rule) => rule.source === "/:path*")!;
  const headers = Object.fromEntries(
    common.headers.map(({ key, value }) => [key, value]),
  );
  expect(headers).toMatchObject({
    "X-Frame-Options": "SAMEORIGIN",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  });
  for (const rule of rules) {
    for (const { key, value } of rule.headers) {
      expect(key).not.toBe("Content-Security-Policy");
      if (key !== "Content-Security-Policy-Report-Only") continue;
      expect(value).toContain("frame-ancestors 'self'");
      expect(value).toContain("object-src 'none'");
      expect(value).not.toMatch(/\*|unsafe-eval|script-src[^;]*unsafe-inline/);
    }
  }
});

it("limits the consent script to the isolated measurement frame and permits client navigation to checkout", async () => {
  const rules = await config.headers!();
  const policies = rules.flatMap((rule) =>
    rule.headers
      .filter((h) => h.key === "Content-Security-Policy-Report-Only")
      .map((h) => ({ source: rule.source, value: h.value })),
  );
  const html = readFileSync("public/measurement.html", "utf8").replace(
    /\r\n/g,
    "\n",
  );
  const script = html.match(/<script>([\s\S]*?)<\/script>/)![1];
  const hash = createHash("sha256").update(script).digest("base64");
  const analytics = policies.filter((p) =>
    p.value.includes("googletagmanager.com"),
  );
  expect(analytics.map((p) => p.source)).toEqual(["/measurement.html"]);
  expect(analytics[0].value).toContain("'sha256-" + hash + "'");
  expect(
    policies.some(
      (p) =>
        !p.source.includes("checkout") &&
        p.value.includes("script-src 'self' https://checkout.razorpay.com"),
    ),
  ).toBe(true);
});
