"use client";

import Link from "next/link";
import "@/components/studio/studio.css";
import { useRef, useState, type FormEvent } from "react";
import { StudioEventFields } from "@/components/studio/StudioEventFields";
import { StudioField } from "@/components/studio/StudioField";
import {
  invitationSchema,
  MAX_EVENTS,
  type InvitationDraft,
} from "@/lib/invitation-schema";
import { localEventTime } from "@/lib/preview-invitation";
import { readEditorSnapshot, type DateFields } from "@/lib/studio/draft-fields";
import {
  entreNousSample,
  entreNousSoundtrack,
  NAYANAKAVYA_NAME,
} from "./content";
import { EntreNousInvitation } from "./EntreNousInvitation";

export function EntreNousDemo({ startEditing }: { startEditing: boolean }) {
  const [invitation, setInvitation] = useState(entreNousSample);
  const [draft, setDraft] = useState<InvitationDraft>(entreNousSample);
  const [editing, setEditing] = useState(startEditing);
  const [dates, setDates] = useState<DateFields>({});
  const [issues, setIssues] = useState<Record<string, string>>({});
  const editorHeading = useRef<HTMLHeadingElement>(null);
  const events = draft.events ?? [];

  function showEditor() {
    setDraft(invitation);
    setDates({});
    setIssues({});
    setEditing(true);
    requestAnimationFrame(() => editorHeading.current?.focus());
  }

  function showInvitation() {
    setEditing(false);
    requestAnimationFrame(() =>
      document.getElementById("entre-open-invitation")?.focus(),
    );
  }

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!events.length) {
      setIssues({ events: "Add at least one wedding event." });
      return;
    }
    const result = readEditorSnapshot(draft, dates);
    const parsed =
      result.snapshot && invitationSchema.safeParse(result.snapshot);
    if (!parsed || !parsed.success) {
      const errors =
        result.issues ??
        (parsed
          ? parsed.error.issues.map(({ path, message }) => ({
              path: path.join("."),
              message,
            }))
          : []);
      setIssues(
        Object.fromEntries(errors.map(({ path, message }) => [path, message])),
      );
      return;
    }
    setInvitation(parsed.data);
    showInvitation();
  }

  function move(index: number, delta: number) {
    const reordered = [...events];
    const other = index + delta;
    [reordered[index], reordered[other]] = [reordered[other], reordered[index]];
    setDraft({ ...draft, events: reordered });
    setIssues({});
  }

  return editing ? (
    <main className="entre-demo-editor">
      <nav aria-label="Template preview">
        <Link href="/templates">All templates</Link>
        <button type="button" onClick={showInvitation}>
          Back to invitation
        </button>
      </nav>
      <form id="preview-editor" noValidate onSubmit={apply}>
        <h1 ref={editorHeading} tabIndex={-1}>
          Personalize {NAYANAKAVYA_NAME}
        </h1>
        <p>
          Try your details in this browser preview. Sign in to save a private
          draft when Studio access is available.
        </p>
        <fieldset className="studio-events">
          <legend>Couple and story</legend>
          <div className="studio-grid">
            <StudioField
              path="couple.partnerOne"
              label="First partner’s name"
              value={draft.couple?.partnerOne}
              issues={issues}
              onChange={(partnerOne) =>
                setDraft({ ...draft, couple: { ...draft.couple, partnerOne } })
              }
            />
            <StudioField
              path="couple.partnerTwo"
              label="Second partner’s name"
              value={draft.couple?.partnerTwo}
              issues={issues}
              onChange={(partnerTwo) =>
                setDraft({ ...draft, couple: { ...draft.couple, partnerTwo } })
              }
            />
            <StudioField
              path="timeZone"
              label="Wedding timezone"
              value={draft.timeZone}
              issues={issues}
              onChange={(timeZone) => setDraft({ ...draft, timeZone })}
            />
          </div>
          <StudioField
            path="entreNous.story"
            label="Our story"
            multiline
            value={draft.entreNous?.story}
            issues={issues}
            onChange={(story) =>
              setDraft({ ...draft, entreNous: { ...draft.entreNous, story } })
            }
          />
        </fieldset>
        <h2>Wedding events</h2>
        {events.map((item, index) => (
          <StudioEventFields
            key={item.id}
            event={item}
            index={index}
            eventLabel="Event"
            issues={issues}
            disabled={false}
            localDate={
              dates[item.id] ??
              (item.startsAt
                ? localEventTime(item.startsAt, invitation.timeZone)
                : "")
            }
            update={(patch) =>
              setDraft({
                ...draft,
                events: events.map((candidate) =>
                  candidate.id === item.id ? { ...item, ...patch } : candidate,
                ),
              })
            }
            updateDate={(value) =>
              setDates((previous) => ({ ...previous, [item.id]: value }))
            }
            remove={() => {
              setDraft({
                ...draft,
                events: events.filter((candidate) => candidate.id !== item.id),
              });
              setIssues({});
            }}
            order={{
              moveUp: index > 0 ? () => move(index, -1) : undefined,
              moveDown:
                index < events.length - 1 ? () => move(index, 1) : undefined,
            }}
          />
        ))}
        {Object.keys(issues).length > 0 && (
          <p role="alert">{Object.values(issues)[0]}</p>
        )}
        <div className="entre-demo-controls">
          <button
            type="button"
            disabled={events.length >= MAX_EVENTS}
            onClick={() =>
              setDraft({
                ...draft,
                events: [...events, { id: crypto.randomUUID() }],
              })
            }
          >
            Add event
          </button>
          <button type="submit">Preview invitation</button>
        </div>
      </form>
    </main>
  ) : (
    <main>
      <EntreNousInvitation
        invitation={invitation}
        gestureSoundtrack={entreNousSoundtrack.src}
        sample
      />
      <footer className="entre-demo-footer">
        <Link href="/templates">All templates</Link>
        <button type="button" onClick={showEditor}>
          Personalize
        </button>
      </footer>
    </main>
  );
}
