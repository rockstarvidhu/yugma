import { useEffect, useRef } from "react";
import { StudioEventFields } from "@/components/studio/StudioEventFields";
import { StudioField } from "@/components/studio/StudioField";
import { Button } from "@/components/ui/Button";
import type { InvitationDraft } from "@/lib/invitation-schema";
import { localEventTime } from "@/lib/preview-invitation";
import type { DateFields } from "@/lib/studio/draft-fields";
import {
  addTempleProgrammeItem,
  canAddTempleProgrammeItem,
  type TempleProgrammeAction,
} from "./programme";

export function TempleProgrammeEditor({
  draft,
  change,
  dates,
  updateDate,
  zone,
  issues,
  disabled,
  initialFocus,
}: {
  draft: InvitationDraft;
  change: (update: (current: InvitationDraft) => InvitationDraft) => void;
  dates: DateFields;
  updateDate: (id: string, value: string) => void;
  zone?: string;
  issues: Record<string, string>;
  disabled?: boolean;
  initialFocus?: { kind: TempleProgrammeAction["kind"]; id: string };
}) {
  const focus = useRef(initialFocus);
  useEffect(() => {
    const target = focus.current;
    if (!target) return;
    const fields =
      target.kind === "flow" ? draft.events : draft.temple?.eventPages;
    const index = fields?.findIndex(({ id }) => id === target.id) ?? -1;
    if (index < 0) return;
    focus.current = undefined;
    const prefix = target.kind === "flow" ? "events" : "temple-eventPages";
    document.getElementById(`studio-${prefix}-${index}-title`)?.focus();
  }, [draft.events, draft.temple?.eventPages]);

  function add(action: TempleProgrammeAction) {
    const id = crypto.randomUUID();
    focus.current = { kind: action.kind, id };
    change((current) => addTempleProgrammeItem(current, action, id));
  }

  function renderFlowGroup(pageId?: string) {
    const action = { kind: "flow", pageId } as const;
    const flows = (draft.events ?? [])
      .map((event, index) => ({ event, index }))
      .filter(({ event }) => event.templePageId === pageId);

    function move(from: string, to: string) {
      change((current) => {
        const events = [...(current.events ?? [])];
        const index = events.findIndex(({ id }) => id === from);
        const destination = events.findIndex(({ id }) => id === to);
        if (index < 0 || destination < 0) return current;
        [events[index], events[destination]] = [
          events[destination],
          events[index],
        ];
        return { ...current, events };
      });
    }

    return (
      <>
        {flows.map(({ event, index }, position) => (
          <StudioEventFields
            key={event.id}
            event={event}
            index={index}
            eventLabel="Event flow"
            disabled={Boolean(disabled)}
            issues={issues}
            localDate={
              dates[event.id] ??
              (event.startsAt && zone
                ? localEventTime(event.startsAt, zone)
                : "")
            }
            updateDate={(value) => updateDate(event.id, value)}
            update={(patch) =>
              change((current) => ({
                ...current,
                events: current.events?.map((item) =>
                  item.id === event.id ? { ...item, ...patch } : item,
                ),
              }))
            }
            remove={
              pageId || flows.length > 1
                ? () =>
                    change((current) => ({
                      ...current,
                      events: current.events?.filter(
                        ({ id }) => id !== event.id,
                      ),
                    }))
                : undefined
            }
            order={{
              moveUp:
                position > 0
                  ? () => move(event.id, flows[position - 1].event.id)
                  : undefined,
              moveDown:
                position + 1 < flows.length
                  ? () => move(event.id, flows[position + 1].event.id)
                  : undefined,
            }}
          />
        ))}
        <Button
          variant="secondary"
          disabled={disabled || !canAddTempleProgrammeItem(draft, action)}
          onClick={() => add(action)}
        >
          Add event flow
        </Button>
      </>
    );
  }

  return (
    <div className="temple-programme">
      <fieldset className="studio-events" disabled={disabled}>
        <legend>Wedding celebrations</legend>
        {renderFlowGroup()}
      </fieldset>
      {draft.temple?.eventPages?.map((page, index) => (
        <fieldset key={page.id} className="studio-events" disabled={disabled}>
          <legend>{page.title || `Event page ${index + 2}`}</legend>
          <StudioField
            path={`temple.eventPages.${index}.title`}
            label="Event page title"
            hint="For example, Wedding Reception."
            value={page.title}
            issues={issues}
            onChange={(title) =>
              change((current) => ({
                ...current,
                temple: {
                  ...current.temple,
                  eventPages: current.temple?.eventPages?.map((item) =>
                    item.id === page.id ? { ...item, title } : item,
                  ),
                },
              }))
            }
          />
          {renderFlowGroup(page.id)}
          <Button
            variant="ghost"
            onClick={() =>
              change((current) => ({
                ...current,
                temple: {
                  ...current.temple,
                  eventPages: current.temple?.eventPages?.filter(
                    ({ id }) => id !== page.id,
                  ),
                },
                events: current.events?.map((event) =>
                  event.templePageId === page.id
                    ? { ...event, templePageId: undefined }
                    : event,
                ),
              }))
            }
          >
            Remove page
          </Button>
          <p className="text-sm">
            Removing this page moves its event flow to Wedding celebrations.
          </p>
        </fieldset>
      ))}
      <Button
        variant="secondary"
        disabled={
          disabled || !canAddTempleProgrammeItem(draft, { kind: "page" })
        }
        onClick={() => add({ kind: "page" })}
      >
        Add event
      </Button>
    </div>
  );
}
