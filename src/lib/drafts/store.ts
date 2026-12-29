import "server-only";
import { z } from "zod";
import { createServiceClient } from "@/lib/auth/service";
import type { getServerAuth } from "@/lib/auth/server";
import {
  invitationDraftSchema,
  type InvitationDraft,
} from "@/lib/invitation-schema";
import {
  DRAFT_PAGE_SIZE,
  DRAFT_SCHEMA_VERSION,
  draftIdSchema,
  type Draft,
} from "./contract";

type DraftReader = {
  client: NonNullable<Awaited<ReturnType<typeof getServerAuth>>>;
  ownerId: string;
};

const ownerColumns =
  "id,template_id,schema_version,version,updated_at,started_on,locks_at,data,template:templates!invitations_template_id_fkey(registry_key)";
const draftDataRow = z.object({
  id: draftIdSchema,
  template_id: draftIdSchema,
  schema_version: z.literal(DRAFT_SCHEMA_VERSION),
  version: z.number().int().positive(),
  started_on: z.iso.date().nullish(),
  locks_at: z.iso.datetime({ offset: true }).nullish(),
  updated_at: z.iso.datetime({ offset: true }),
  data: invitationDraftSchema,
});
const ownerRow = draftDataRow.extend({
  template: z.object({ registry_key: z.string() }),
});
const mutationRow = draftDataRow.extend({ registry_key: z.string() });

function toDraft(
  row: z.output<typeof draftDataRow>,
  templateKey: string,
): Draft {
  return {
    id: row.id,
    templateId: row.template_id,
    templateKey,
    version: row.version,
    schemaVersion: row.schema_version,
    ...(row.started_on && { startedOn: row.started_on }),
    ...(row.locks_at && { locksAt: row.locks_at }),
    updatedAt: row.updated_at,
    data: row.data,
  };
}

async function draftPage(
  { client, ownerId }: DraftReader,
  after: string | null,
  columns: string,
) {
  const query = client
    .from("invitations")
    .select(columns)
    .eq("owner_id", ownerId)
    .eq("status", "draft")
    .order("id")
    .limit(DRAFT_PAGE_SIZE + 1);
  const { data, error } = await (after ? query.gt("id", after) : query);
  if (error) throw error;
  return data;
}

function pageFromRows(rows: z.output<typeof ownerRow>[]) {
  const drafts = rows
    .slice(0, DRAFT_PAGE_SIZE)
    .map((row) => toDraft(row, row.template.registry_key));
  return {
    drafts,
    nextCursor:
      rows.length > DRAFT_PAGE_SIZE ? drafts[DRAFT_PAGE_SIZE - 1].id : null,
  };
}

export async function listDrafts(reader: DraftReader, after: string | null) {
  return pageFromRows(
    ownerRow.array().parse(await draftPage(reader, after, ownerColumns)),
  );
}

// PostgREST joins on (invitation_id, owner_id) under the same customer RLS.
// Preserve the original cursor even when a whole page has been dismissed.
const dismissal = z.object({ invitation_id: draftIdSchema });
const cartRow = ownerRow.extend({
  dismissal: z.union([dismissal, z.array(dismissal), z.null()]),
});

export async function listCartDrafts(
  reader: DraftReader,
  after: string | null,
) {
  const rows = cartRow
    .array()
    .parse(
      await draftPage(
        reader,
        after,
        ownerColumns + ",dismissal:invitation_cart_dismissals(invitation_id)",
      ),
    );
  const page = pageFromRows(rows);
  return {
    ...page,
    drafts: page.drafts.filter((_, i) => {
      const value = rows[i].dismissal;
      return Array.isArray(value) ? !value.length : value === null;
    }),
  };
}

export async function findLatestOwnedDraft(
  { client, ownerId }: DraftReader,
  templateId: string,
) {
  const { data, error } = await client
    .from("invitations")
    .select("id")
    .eq("owner_id", ownerId)
    .eq("template_id", templateId)
    .eq("status", "draft")
    .order("updated_at", { ascending: false })
    .order("id")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? draftIdSchema.parse(data.id) : null;
}

async function loadOwnedInvitation(
  { client, ownerId }: DraftReader,
  id: string,
  status: "draft" | "published",
) {
  const query = client
    .from("invitations")
    .select(ownerColumns)
    .eq("id", id)
    .eq("owner_id", ownerId)
    .eq("status", status);
  if (status === "published") query.not("test_publication_title", "is", null);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = ownerRow.parse(data);
  return toDraft(row, row.template.registry_key);
}

export function loadDraft(reader: DraftReader, id: string) {
  return loadOwnedInvitation(reader, id, "draft");
}

export function loadOwnedPublishedInvitation(reader: DraftReader, id: string) {
  return loadOwnedInvitation(reader, id, "published");
}

// Limit URL size and keep each batch below the database row limit. The
// dashboard must still render other invitations if one saved row is invalid.
export async function publishedDraftsById(
  { client, ownerId }: DraftReader,
  ids: string[],
) {
  const drafts = new Map<string, Draft>();
  const batches: string[][] = [];
  for (let i = 0; i < ids.length; i += DRAFT_PAGE_SIZE)
    batches.push(ids.slice(i, i + DRAFT_PAGE_SIZE));
  await Promise.all(
    batches.map(async (batch) => {
      const { data, error } = await client
        .from("invitations")
        .select(ownerColumns)
        .eq("owner_id", ownerId)
        .eq("status", "published")
        .not("test_publication_title", "is", null)
        .in("id", batch);
      if (error) return;
      for (const item of data ?? []) {
        const parsed = ownerRow.safeParse(item);
        if (!parsed.success) continue;
        const row = parsed.data;
        drafts.set(row.id, toDraft(row, row.template.registry_key));
      }
    }),
  );
  return drafts;
}

export async function createDraft(
  ownerId: string,
  templateKey: string,
  draft: InvitationDraft,
  startedOn?: string,
) {
  const { data, error } = await createServiceClient()
    .rpc("create_started_draft", {
      p_start: startedOn ?? null,
      p_owner_id: ownerId,
      p_registry_key: templateKey,
      p_data: { ...draft, timeZone: "Asia/Kolkata" },
    })
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = mutationRow.parse(data);
  return toDraft(row, row.registry_key);
}

export async function saveDraft(
  ownerId: string,
  id: string,
  expectedVersion: number,
  draft: InvitationDraft,
) {
  const { data, error } = await createServiceClient()
    .rpc("save_private_draft", {
      p_owner_id: ownerId,
      p_draft_id: id,
      p_expected_version: expectedVersion,
      p_data: { ...draft, timeZone: "Asia/Kolkata" },
    })
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = mutationRow.parse(data);
  return toDraft(row, row.registry_key);
}

export function withinEditWindow(draft?: Draft | null) {
  return Boolean(draft?.locksAt && Date.parse(draft.locksAt) > Date.now());
}
export async function weddingLocked(draft: Draft) {
  if (!draft.locksAt || withinEditWindow(draft)) return false;
  const { data, error } = await createServiceClient().rpc("wedding_locked", {
    p_id: draft.id,
  });
  if (error) throw error;
  return data === true;
}

export async function deleteDraft(
  ownerId: string,
  id: string,
  version: number,
) {
  const { data, error } = await createServiceClient().rpc(
    "discard_unordered_draft",
    { p_owner: ownerId, p_id: id, p_version: version },
  );
  if (error) throw error;
  return data === true;
}

export async function savePublished(
  reader: DraftReader,
  id: string,
  version: number,
  content: InvitationDraft,
  mode: "test" | "live",
) {
  const { data, error } = await createServiceClient().rpc(
    "edit_published_wedding",
    {
      p_owner: reader.ownerId,
      p_id: id,
      p_version: version,
      p_data: { ...content, timeZone: "Asia/Kolkata" },
      p_mode: mode,
    },
  );
  if (error) throw error;
  if (data !== true) return null;
  const saved = await loadOwnedPublishedInvitation(reader, id);
  return saved?.version === version + 1 ? saved : null;
}
