import {
  MAX_TEMPLE_EVENT_FLOWS,
  MAX_TEMPLE_EVENT_PAGES,
  type InvitationDraft,
} from "@/lib/invitation-schema";

export type TempleProgrammeAction =
  { kind: "page" } | { kind: "flow"; pageId?: string };

export function canAddTempleProgrammeItem(
  draft: InvitationDraft,
  action: TempleProgrammeAction,
) {
  if ((draft.events?.length ?? 0) >= MAX_TEMPLE_EVENT_FLOWS) return false;
  const pages = draft.temple?.eventPages ?? [];
  return action.kind === "page"
    ? pages.length < MAX_TEMPLE_EVENT_PAGES
    : !action.pageId || pages.some(({ id }) => id === action.pageId);
}

export function addTempleProgrammeItem(
  draft: InvitationDraft,
  action: TempleProgrammeAction,
  id: string,
): InvitationDraft {
  if (!canAddTempleProgrammeItem(draft, action)) return draft;
  if (action.kind === "page") {
    return {
      ...draft,
      temple: {
        ...draft.temple,
        eventPages: [...(draft.temple?.eventPages ?? []), { id }],
      },
    };
  }
  return {
    ...draft,
    temple: draft.temple ?? {},
    events: [...(draft.events ?? []), { id, templePageId: action.pageId }],
  };
}
