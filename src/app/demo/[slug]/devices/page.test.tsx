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

it.each([
  "nayanakavya",
  "the-long-way",
  "kalyani",
  "scribbled-with-love",
  "temple-vows",
  "the-terrace",
  "vow-in-velvet",
  "after-hours",
  "wedding-gazette",
  "all-of-us",
  "wedding-issue",
  "under-the-same-sky",
  "contact-sheet",
  "noor",
  "mazha",
])(
  "keeps %s public and preserves its editor destination through sign-in",
  async (slug) => {
    const guest = await preview(slug);
    expect(guest.props.invitationUrl).toBe("/demo/" + slug + "?view=full");
    expect(guest.props.editHref).toBe("/sign-in?next=%2Fcreate%2F" + slug);
    expect(readDraftTemplateKeys).not.toHaveBeenCalled();
    vi.mocked(readDraftTemplateKeys).mockResolvedValue([slug]);
    vi.mocked(getStudioUser).mockResolvedValue({ id: "test" } as NonNullable<
      Awaited<ReturnType<typeof getStudioUser>>
    >);
    expect((await preview(slug)).props.editHref).toBe("/create/" + slug);
  },
);
