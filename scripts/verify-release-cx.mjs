import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE
    ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE, "index.mjs")).href
    : "playwright"
);
const local = !process.env.PREVIEW_URL;
const origin = process.env.PREVIEW_URL
  ? new URL(process.env.PREVIEW_URL)
  : new URL("http://127.0.0.1");
if (local) {
  const socket = createServer();
  await new Promise((done, fail) =>
    socket.once("error", fail).listen(0, origin.hostname, done),
  );
  origin.port = String(socket.address().port);
  await new Promise((done, fail) =>
    socket.close((error) => (error ? fail(error) : done())),
  );
}
const base = origin.origin;
const evidence = resolve(
  process.env.DAY07_EVIDENCE_DIR ?? "artifacts/day-07/cx",
);
const widths = [
  [320, 568],
  [375, 667],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1440, 900],
];
const policyRoutes = [
  "/support",
  "/policies/privacy",
  "/policies/terms",
  "/policies/delivery-refunds",
];
const matrix = [];
await mkdir(evidence, { recursive: true });
const server = local
  ? spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "start",
        "--hostname",
        "127.0.0.1",
        "--port",
        new URL(base).port,
      ],
      {
        stdio: "inherit",
        windowsHide: true,
        env: {
          ...process.env,
          SITE_URL: base,
          SUPABASE_URL: "",
          SUPABASE_PUBLISHABLE_KEY: "",
          SUPABASE_SECRET_KEY: "",
          CHECKOUT_STAGING_POLICIES: "true",
          STAGING_INVITATION_PUBLISHING: "false",
          YUGMA_ALLOW_INDEXING: "false",
        },
      },
    )
  : undefined;
let browser;

async function overflow(page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
}

try {
  if (server) {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (server.exitCode !== null)
        throw new Error("Local Next.js server stopped");
      const health = await fetch(base + "/api/health").catch(() => null);
      if (health?.ok) break;
      if (attempt === 99) throw new Error("Local Next.js server did not start");
      await delay(100);
    }
  }
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  for (const [width, height] of widths) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 500,
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const results = {};
    for (const [name, route] of [
      ["home", "/"],
      ["catalogue", "/templates"],
      ["product", "/templates/afterglow"],
    ]) {
      assert.equal((await page.goto(base + route)).status(), 200);
      await page.evaluate(() => document.fonts.ready);
      await page.getByRole("heading", { level: 1 }).waitFor();
      results[name] = await overflow(page);
      assert.ok(results[name] <= 1, `${name} overflow at ${width}px`);
      await page.screenshot({
        path: resolve(evidence, `${width}-${name}.png`),
      });
    }
    assert.deepEqual(errors, []);
    matrix.push({ width, height, overflowPx: results });
    await page.close();
  }

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await mobile.goto(base);
  await mobile.keyboard.press("Tab");
  assert.ok(
    await mobile.evaluate(
      () =>
        document.activeElement instanceof HTMLElement &&
        document.activeElement.matches(":focus-visible"),
    ),
  );
  const catalogue = mobile.locator("#templates");
  await catalogue.scrollIntoViewIfNeeded();
  const first = catalogue.locator(".collection-slide").first();
  assert.equal(await first.getAttribute("data-selected"), "true");
  const rail = catalogue.locator(".collection-rail");
  await rail.scrollIntoViewIfNeeded();
  const box = await rail.boundingBox();
  assert.ok(box);
  const x = box.x + box.width * 0.84;
  const y = box.y + box.height * 0.5;
  const touch = await mobile.context().newCDPSession(mobile);
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  for (let step = 1; step <= 12; step++) {
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x - step * box.width * 0.05, y }],
    });
    await mobile.waitForTimeout(20);
  }
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await touch.detach();
  await mobile.waitForFunction(
    () =>
      document
        .querySelector(".collection-slide")
        ?.getAttribute("data-selected") === "false",
  );
  const previous = catalogue.getByRole("button", {
    name: "Previous invitation",
  });
  await previous.focus();
  await mobile.keyboard.press("Enter");
  await mobile.waitForFunction(
    () =>
      document
        .querySelector(".collection-slide")
        ?.getAttribute("data-selected") === "true",
  );
  for (const route of policyRoutes) {
    assert.equal(await mobile.locator(`footer a[href="${route}"]`).count(), 1);
    assert.equal((await mobile.request.get(base + route)).status(), 200);
  }
  await mobile.locator(".signature").scrollIntoViewIfNeeded();
  const ribbons = mobile.locator(".signature-track");
  assert.equal(await ribbons.count(), 2);
  assert.deepEqual(
    await ribbons.evaluateAll((nodes) =>
      nodes.map((node) => getComputedStyle(node).transform),
    ),
    ["none", "none"],
  );
  for (const route of [...policyRoutes, "/checkout/information"]) {
    assert.equal((await mobile.goto(base + route)).status(), 200);
    assert.ok((await overflow(mobile)) <= 1);
    await mobile.screenshot({
      path: resolve(evidence, `390-${route.split("/").at(-1)}.png`),
    });
  }
  await mobile.close();

  const slow = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const network = await slow.context().newCDPSession(slow);
  await network.send("Network.enable");
  await network.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 350,
    downloadThroughput: 56 * 1024,
    uploadThroughput: 24 * 1024,
    connectionType: "cellular3g",
  });
  await slow.goto(base, { waitUntil: "domcontentloaded", timeout: 45000 });
  assert.equal(await slow.getByRole("heading", { level: 1 }).count(), 1);
  await slow.waitForFunction(
    () => {
      const hero = document.querySelector(".home-hero-art img");
      return hero?.complete && hero.naturalWidth > 0;
    },
    undefined,
    { timeout: 45000 },
  );
  await slow.screenshot({ path: resolve(evidence, "390-throttled.png") });
  const hero = await slow
    .locator(".home-hero-art img")
    .first()
    .evaluate((node) => ({
      path: new URL(node.currentSrc).pathname,
      width: node.naturalWidth,
      bytes: performance.getEntriesByName(node.currentSrc)[0]?.encodedBodySize,
    }));
  assert.ok(hero.bytes > 0, "expected a measured hero-image response size");
  await slow.close();

  const crawler = await browser.newPage({ userAgent: "Twitterbot/1.0" });
  const metadata = [];
  for (const route of ["/", "/templates", "/templates/afterglow"]) {
    assert.equal((await crawler.goto(base + route)).status(), 200);
    const meta = await crawler.evaluate(() => ({
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.content,
      canonical: document.querySelector('link[rel="canonical"]')?.href,
      robots: document.querySelector('meta[name="robots"]')?.content,
      image: document.querySelector('meta[property="og:image"]')?.content,
    }));
    assert.ok(meta.title && meta.description && meta.image);
    assert.equal(meta.canonical, base + route);
    assert.match(meta.robots, /noindex/);
    const image = await crawler.request.get(meta.image);
    assert.equal(image.status(), 200);
    assert.match(image.headers()["content-type"], /^image\//);
    metadata.push({ route, ...meta });
  }
  const robots = await (await crawler.request.get(base + "/robots.txt")).text();
  assert.match(robots, /Disallow: \/\s*$/);
  const sitemap = await (
    await crawler.request.get(base + "/sitemap.xml")
  ).text();
  assert.doesNotMatch(sitemap, /<loc>/);
  const health = await crawler.request.get(base + "/api/health");
  assert.deepEqual(await health.json(), { status: "ok" });
  assert.match(health.headers()["cache-control"], /no-store/);
  assert.equal(
    (await crawler.request.get(base + "/checkout/information")).status(),
    200,
  );
  await crawler.close();

  const report = {
    origin: base,
    matrix,
    metadata,
    robots,
    policyRoutes,
    hero,
    checks: [
      "keyboard focus",
      "touch swipe and keyboard carousel",
      "reduced motion",
      "throttled mobile",
      "Test Mode policy links",
      "web liveness",
    ],
  };
  await writeFile(
    resolve(evidence, "results.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log("PASS Day 07 responsive, policy, metadata and liveness checks");
} finally {
  await browser?.close();
  server?.kill();
}
