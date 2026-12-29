// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import config from "../next.config";

it("guards responses while keeping same-origin invitation frames usable", async () => {
  expect(config.poweredByHeader).toBe(false);
  const rules = await config.headers!();
  const common = rules.find((rule) => rule.source === "/:path*")!;
  const headers = Object.fromEntries(
    common.headers.map(({ key, value }) => [key, value]),
  );
  expect(headers).toMatchObject({
    "Content-Security-Policy":
      "base-uri 'self'; object-src 'none'; frame-ancestors 'self'",
    "X-Frame-Options": "SAMEORIGIN",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  });
  for (const rule of rules) {
    for (const { key, value } of rule.headers) {
      if (key === "Content-Security-Policy")
        expect(value).toBe(
          "base-uri 'self'; object-src 'none'; frame-ancestors 'self'",
        );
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
  const home = readFileSync(
    "src/components/storefront/StorefrontExperience.tsx",
    "utf8",
  ).replace(/\r\n/g, "\n");
  const arrival = home.match(/const arrivalScript = `([\s\S]*?)`;/)![1];
  const digest = createHash("sha256").update(arrival).digest("base64");
  const app = policies.find((p) =>
    p.value.includes("script-src 'self' https://checkout.razorpay.com"),
  )!;
  expect(
    policies.filter((p) => p.value.includes("'sha256-" + digest + "'")),
  ).toEqual([app]);
  const telemetry = policies.flatMap(({ source, value }) =>
    value
      .split("; ")
      .filter((d) => d.includes("https://lumberjack.razorpay.com"))
      .map((d) => ({ source, directive: d.split(" ")[0] })),
  );
  expect(telemetry).toEqual([
    {
      source: app.source,
      directive: "connect-src",
    },
  ]);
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

it("allows toolbar resources only for Preview app documents", async () => {
  try {
    for (const env of ["production", "preview", "development"]) {
      vi.stubEnv("VERCEL_ENV", env);
      const rules = await config.headers!();
      const toolbar = rules.filter((rule) =>
        rule.headers.some((header) =>
          /vercel\.live|vercel\.com|pusher\.com/.test(header.value),
        ),
      );
      expect(toolbar).toHaveLength(env === "preview" ? 1 : 0);
      if (env === "preview") {
        expect(toolbar[0].source).not.toContain(".html");
        expect(toolbar[0].headers[0].value).toContain("https://vercel.live");
      }
    }
  } finally {
    vi.unstubAllEnvs();
  }
});
