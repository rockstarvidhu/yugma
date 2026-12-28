// @vitest-environment node
import { expect, it, vi } from "vitest";
import { guides } from "@/lib/wedding-guides";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import { generateMetadata } from "./templates/[slug]/page";
import { generateMetadata as guideMetadata } from "./guides/[topic]/page";
vi.mock("server-only", () => ({}));
it("covers every public design with distinct guide links and search metadata", async () => {
  const ids = getStorefrontCatalogue().map((item) => item.templateId);
  const links = guides.flatMap((g) => [...g.designs]);
  expect(links.sort()).toEqual(ids.sort());
  const entries = await Promise.all(
    ids.map((slug) =>
      generateMetadata({
        params: Promise.resolve({ slug }),
        searchParams: Promise.resolve({}),
      }),
    ),
  );
  for (const key of ["title", "description"] as const)
    expect(new Set(entries.map((m) => m[key])).size).toBe(ids.length);
  for (const entry of entries)
    expect(entry.title).toContain("wedding invitation");
  for (const { slug } of guides)
    expect(
      (await guideMetadata({ params: Promise.resolve({ topic: slug }) }))
        .alternates.canonical,
    ).toBe("/guides/" + slug);
});
