import { beforeEach, expect, it, vi } from "vitest";
import { getStudioUser } from "@/lib/auth/server";
import { readDraftTemplateKeys } from "@/lib/drafts/eligibility";
import DeviceDemoPage from "./page";

vi.mock("@/lib/mazha-preview", () => ({ studioTemplateVisible: () => true }));
vi.mock("@/lib/auth/server", () => ({ getStudioUser: vi.fn() }));
vi.mock("@/lib/drafts/eligibility", () => ({
  readDraftTemplateKeys: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(getStudioUser).mockResolvedValue(null);
  vi.mocked(readDraftTemplateKeys).mockResolvedValue([]);
});

function preview(slug: string) {
  return DeviceDemoPage({
    params: Promise.resolve({ slug }),
    searchParams: Promise.resolve({}),
  });
}

it("opens the sample editor directly for Nayanakavya", async () => {
  const { props } = await preview("nayanakavya");
  expect(props.editHref).toBe("/demo/nayanakavya?personalize=1#preview-editor");
});

it("uses the private Studio entry point for eligible templates without a sample editor", async () => {
  vi.mocked(readDraftTemplateKeys).mockResolvedValue(["mazha"]);
  const { props } = await preview("mazha");
  expect(props.editHref).toBe("/create/mazha");
});

it("omits the action when editing is unavailable", async () => {
  const { props } = await preview("mazha");
  expect(props.editHref).toBeUndefined();
});
