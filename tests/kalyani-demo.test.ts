// @vitest-environment node
import "next/dist/server/node-environment";
import {
  getRewrittenUrl,
  unstable_getResponseFromNextConfig,
} from "next/experimental/testing/server";
import { expect, it } from "vitest";
import nextConfig from "../next.config";

it.each([
  ["/demo/kalyani", "/demo/kalyani/devices"],
  ["/demo/kalyani?view=full", null],
  ["/demo/kalyani?personalize=1", null],
  ["/demo/encore", null],
])("routes %s to the correct preview", async (url, expected) => {
  const response = await unstable_getResponseFromNextConfig({
    url,
    nextConfig,
  });
  const rewrite = getRewrittenUrl(response);
  expect(rewrite ? new URL(rewrite).pathname : null).toBe(expected);
});
