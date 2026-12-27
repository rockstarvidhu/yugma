// @vitest-environment node
import { expect, it, vi } from "vitest";
import { publishedDraftsById } from "./store";
import { DRAFT_PAGE_SIZE } from "./contract";

vi.mock("server-only", () => ({}));

function reader() {
  const query = {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    not: vi.fn().mockReturnThis(),
    in: vi.fn(async (_key: string, ids: string[]) => ({
      data: ids
        .slice()
        .reverse()
        .map((id) => ({
          id,
          template_id: "b0000000-0000-4000-8000-000000000001",
          template: { registry_key: "noor" },
          schema_version: 1,
          version: 1,
          updated_at: "2026-12-01T00:00:00Z",
          data: {},
        })),
      error: null,
    })),
  };
  return {
    query,
    session: {
      ownerId: "owner-a",
      client: query as unknown as Parameters<
        typeof publishedDraftsById
      >[0]["client"],
    },
  };
}

it("loads published summaries in owner-scoped batches and keeps valid rows by ID", async () => {
  const { query, session } = reader();
  const ids = Array.from({ length: DRAFT_PAGE_SIZE + 1 }, () =>
    crypto.randomUUID(),
  );
  const drafts = await publishedDraftsById(session, [...ids, "invalid"]);
  expect(query.in).toHaveBeenCalledTimes(2);
  expect(query.eq.mock.calls).toEqual(
    Array(2)
      .fill([
        ["owner_id", session.ownerId],
        ["status", "published"],
      ])
      .flat(),
  );
  expect(query.not).toHaveBeenCalledWith("test_publication_title", "is", null);
  expect(drafts.size).toBe(ids.length);
  for (const id of ids) expect(drafts.get(id)?.id).toBe(id);
});

it("does not request published summaries for an empty list", async () => {
  const { query, session } = reader();
  expect((await publishedDraftsById(session, [])).size).toBe(0);
  expect(query.from).not.toHaveBeenCalled();
});
