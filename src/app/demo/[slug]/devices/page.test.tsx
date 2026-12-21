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
  vi.clearAllMocks();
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
  expect(readDraftTemplateKeys).not.toHaveBeenCalled();
  expect(props.editHref).toBe("/demo/nayanakavya?personalize=1#preview-editor");
});

it("uses the private Studio entry point for eligible signed-in users", async () => {
  vi.mocked(getStudioUser).mockResolvedValue({ id: "test" } as NonNullable<
    Awaited<ReturnType<typeof getStudioUser>>
  >);
  vi.mocked(readDraftTemplateKeys).mockResolvedValue(["mazha"]);
  const { props } = await preview("mazha");
  expect(props.editHref).toBe("/create/mazha");
});

it("opens the temporary editor without draft eligibility", async () => {
  const { props } = await preview("mazha");
  expect(props.editHref).toBe("/demo/mazha/personalise#preview-editor");
});

it.each([
  "after-hours",
  "wedding-gazette",
  "all-of-us",
  "wedding-issue",
  "under-the-same-sky",
  "contact-sheet",
  "noor",
  "mazha",
])("keeps %s editable with or without a private draft", async (slug) => {
  vi.mocked(readDraftTemplateKeys).mockResolvedValue([slug]);
  expect((await preview(slug)).props.editHref).toBe(
    "/demo/" + slug + "/personalise#preview-editor",
  );
  vi.mocked(getStudioUser).mockResolvedValue({ id: "test" } as NonNullable<
    Awaited<ReturnType<typeof getStudioUser>>
  >);
  expect((await preview(slug)).props.editHref).toBe("/create/" + slug);
});
