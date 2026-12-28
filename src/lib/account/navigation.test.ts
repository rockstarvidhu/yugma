// @vitest-environment node
import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";
import { listCartDrafts, listDrafts } from "@/lib/drafts/store";
import { listOwnedOrders } from "./store";

vi.mock("server-only", () => ({}));
const service = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/service", () => ({
  createServiceClient: service,
  canCreatePrivateDraft: () => true,
}));

const id = (n: number) =>
  "a1234567-1234-4123-8123-" + String(n).padStart(12, "0");
const ownerId = id(100);
const date = "2026-11-20T10:00:00Z";
function reader(fetcher: (url: URL) => Promise<Response>) {
  const client = createClient("https://local.invalid", "fixture", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input) => fetcher(new URL(String(input))) },
  });
  return { client, ownerId };
}

it("uses one owner-scoped cart read and keeps the original cursor across dismissed drafts", async () => {
  const rows = Array.from({ length: 21 }, (_, i) => ({
    id: id(i),
    data: {},
    template_id: id(98),
    schema_version: 1,
    version: 1,
    updated_at: date,
    template: { registry_key: "noor" },
    dismissal:
      i === 0
        ? null
        : i === 1
          ? []
          : i === 2
            ? { invitation_id: id(i) }
            : [{ invitation_id: id(i) }],
  }));
  const urls: URL[] = [];
  const session = reader(async (url) => {
    urls.push(url);
    return Response.json(rows);
  });
  const cart = await listCartDrafts(session, null);
  expect(urls).toHaveLength(1);
  expect(urls[0].searchParams.get("select")).toContain(
    "invitation_cart_dismissals",
  );
  expect(urls[0].searchParams.get("owner_id")).toBe("eq." + ownerId);
  expect(urls[0].searchParams.get("status")).toBe("eq.draft");
  expect(cart.drafts.map((d) => d.id)).toEqual([id(0), id(1)]);
  expect(cart.nextCursor).toBe(id(19));
  expect((await listDrafts(session, cart.nextCursor)).drafts).toHaveLength(20);
  expect(urls[1].searchParams.get("id")).toBe("gt." + id(19));
  expect(urls[1].searchParams.get("select")).not.toContain("dismissal");
});

it("overlaps template and order reads, scopes each page to its owner and fetches fresh payment state", async () => {
  const owners: string[] = [];
  let status = "pending";
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  service.mockReturnValue(
    reader(async (url) => {
      expect(url.pathname).toBe("/rest/v1/orders");
      owners.push(url.searchParams.get("owner_id")!);
      await gate;
      return Response.json([
        {
          id: id(1),
          invitation_id: id(2),
          template_id: id(3),
          status,
          amount_paise: 129900,
          currency: "INR",
          payment_mode: "test",
          gateway_order_id: null,
          test_entitlement: null,
          created_at: date,
          verified_at: null,
        },
      ]);
    }).client,
  );
  let lookups = 0;
  const session = reader(async (url) => {
    expect(url.pathname).toBe("/rest/v1/templates");
    lookups++;
    return Response.json([{ id: id(3), registry_key: "noor" }], {
      headers: { "Content-Range": "0-0/1" },
    });
  });
  const first = listOwnedOrders(session);
  await vi.waitFor(() => expect(lookups).toBe(1));
  release();
  expect((await first).orders[0]).toMatchObject({
    status: "pending",
    templateKey: "noor",
  });
  status = "captured";
  expect((await listOwnedOrders(session)).orders[0].status).toBe("captured");
  await listOwnedOrders({ ...session, ownerId: id(101) });
  expect(owners).toEqual([ownerId, ownerId, id(101)].map((x) => "eq." + x));
  expect(lookups).toBe(3);
});
