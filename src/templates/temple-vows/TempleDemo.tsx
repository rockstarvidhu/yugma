"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { StudioEventFields } from "@/components/studio/StudioEventFields";
import { StudioField } from "@/components/studio/StudioField";
import {
  invitationSchema,
  MAX_EVENTS,
  timeZoneSchema,
  type Invitation,
  type InvitationDraft,
} from "@/lib/invitation-schema";
import { localEventTime } from "@/lib/preview-invitation";
import {
  readEditorSnapshot,
  type DateFields,
  type DraftEvent,
} from "@/lib/studio/draft-fields";
import { TempleFields } from "./TempleFields";
import { TempleInvitation } from "./TempleInvitation";
import { templeSample } from "./content";

function TempleEditor({
  initial,
  apply,
  cancel,
}: {
  initial: Invitation;
  apply: (value: Invitation) => void;
  cancel: () => void;
}) {
  const [draft, setDraft] = useState<InvitationDraft>(initial);
  const [dates, setDates] = useState<DateFields>({});
  const [issues, setIssues] = useState<Record<string, string>>({});
  const events = draft.events ?? [];
  const zone = timeZoneSchema.safeParse(draft.timeZone);
  function update(patch: Partial<InvitationDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }
  function changeEvent(id: string, patch: Partial<DraftEvent>) {
    update({
      events: events.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    });
  }
  function move(index: number, delta: number) {
    const next = [...events];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    update({ events: next });
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const { snapshot, issues: errors } = readEditorSnapshot(draft, dates);
    if (errors?.length) {
      setIssues(Object.fromEntries(errors.map((i) => [i.path, i.message])));
      return;
    }
    const parsed = invitationSchema.safeParse(snapshot);
    if (!parsed.success) {
      setIssues(
        Object.fromEntries(
          parsed.error.issues.map((i) => [i.path.join("."), i.message]),
        ),
      );
      return;
    }
    apply(parsed.data);
  }
  return (
    <main className="tv-editor">
      <form className="tv-form" id="preview-editor" onSubmit={submit}>
        <h1>Personalize Temple Vows</h1>
        <p>
          Try your details in this preview. Use Studio to save a private draft.
        </p>
        {(["partnerOne", "partnerTwo"] as const).map((key, i) => (
          <StudioField
            key={key}
            label={i ? "Second partner" : "First partner"}
            path={"couple." + key}
            value={draft.couple?.[key]}
            onChange={(value) =>
              update({ couple: { ...draft.couple, [key]: value } })
            }
            issues={issues}
          />
        ))}
        <StudioField
          path="welcomeNote"
          label="Welcome note"
          multiline
          value={draft.welcomeNote}
          onChange={(welcomeNote) => update({ welcomeNote })}
          issues={issues}
        />
        <TempleFields
          draft={draft}
          onChange={(temple) => update({ temple })}
          issues={issues}
        />
        <StudioField
          path="closingNote"
          label="Blessings and closing note"
          multiline
          value={draft.closingNote}
          onChange={(closingNote) => update({ closingNote })}
          issues={issues}
        />
        <h2>Event flow</h2>
        <StudioField
          path="timeZone"
          label="Wedding timezone"
          value={draft.timeZone}
          onChange={(timeZone) => update({ timeZone })}
          issues={issues}
        />
        {events.map((event, index) => (
          <div key={event.id}>
            <StudioEventFields
              event={event}
              index={index}
              issues={issues}
              disabled={false}
              localDate={
                dates[event.id] ??
                (event.startsAt && zone.success
                  ? localEventTime(event.startsAt, zone.data)
                  : "")
              }
              update={(patch) => changeEvent(event.id, patch)}
              updateDate={(value) =>
                setDates((old) => ({ ...old, [event.id]: value }))
              }
              order={{
                moveUp: index > 0 ? () => move(index, -1) : undefined,
                moveDown:
                  index + 1 < events.length ? () => move(index, 1) : undefined,
              }}
              remove={() =>
                update({ events: events.filter((e) => e.id !== event.id) })
              }
            />
          </div>
        ))}
        <button
          type="button"
          disabled={events.length >= MAX_EVENTS}
          onClick={() =>
            update({ events: [...events, { id: crypto.randomUUID() }] })
          }
        >
          Add ceremony
        </button>
        {!!Object.keys(issues).length && (
          <p role="alert">{Object.values(issues)[0]}</p>
        )}
        <footer>
          <button type="submit">Preview invitation</button>
          <button type="button" onClick={cancel}>
            Cancel
          </button>
        </footer>
      </form>
    </main>
  );
}
export function TempleDemo({ startEditing }: { startEditing: boolean }) {
  const [invitation, setInvitation] = useState(templeSample);
  const [editing, setEditing] = useState(startEditing);
  if (editing)
    return (
      <TempleEditor
        initial={invitation}
        apply={(value) => {
          setInvitation(value);
          setEditing(false);
          window.scrollTo(0, 0);
        }}
        cancel={() => setEditing(false)}
      />
    );
  return (
    <main>
      <TempleInvitation
        invitation={invitation}
        actions={
          <div className="tv-demo-tools">
            <Link href="/templates">Collection</Link>
            <button type="button" onClick={() => setEditing(true)}>
              Personalize
            </button>
          </div>
        }
      />
    </main>
  );
}
