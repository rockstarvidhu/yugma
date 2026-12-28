import { beforeEach, expect, it, vi } from "vitest";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import { openInvitation } from "./open";
const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  latest: vi.fn(),
  create: vi.fn(),
  lookup: vi.fn(),
}));
vi.mock("@/lib/auth/server", () => ({ getVerifiedSession: mocks.session }));
vi.mock("@/lib/auth/service", () => ({ canCreatePrivateDraft: () => true }));
vi.mock("@/lib/drafts/store", () => ({
  findLatestOwnedDraft: mocks.latest,
  createDraft: mocks.create,
}));
vi.mock("@/lib/mazha-preview", () => ({ studioTemplateVisible: () => true }));
const session = {
  ownerId: "owner",
  client: {
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: mocks.lookup }) }),
    }),
  },
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue(session);
  mocks.lookup.mockResolvedValue({
    data: { id: "design", draft_eligible: true },
  });
  mocks.create.mockImplementation(
    async (_owner: string, templateKey: string) => ({
      id: "created",
      templateKey,
    }),
  );
});
it.each(getStorefrontCatalogue().map((item) => item.templateId))(
  "opens %s with validated defaults for the signed-in customer",
  async (key) => {
    expect(await openInvitation(key, false)).toEqual({ id: "created" });
    expect(mocks.latest).toHaveBeenCalledWith(session, "design");
    expect(mocks.create).toHaveBeenCalledWith("owner", key, expect.any(Object));
  },
);
it("reuses the latest owned draft unless Start another was selected", async () => {
  mocks.latest.mockResolvedValue("existing");
  expect(await openInvitation("noor", false)).toEqual({ id: "existing" });
  expect(mocks.create).not.toHaveBeenCalled();
  expect(await openInvitation("noor", true)).toEqual({ id: "created" });
  expect(mocks.latest).toHaveBeenCalledTimes(1);
});
it("does not create for unauthenticated, hidden or ineligible designs", async () => {
  mocks.session.mockResolvedValueOnce(null);
  expect(await openInvitation("noor", false)).toEqual({ status: 401 });
  expect(await openInvitation("baptism", true)).toEqual({ status: 422 });
  mocks.lookup.mockResolvedValue({ data: { draft_eligible: false } });
  expect(await openInvitation("noor", false)).toEqual({ status: 422 });
  expect(mocks.create).not.toHaveBeenCalled();
});
