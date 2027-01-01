"use client";
import { namedPanel } from "@/components/studio/photo-layout";

import { useLocalPhotos } from "@/components/studio/useLocalPhotos";
import { entreNousPhotoSlots } from "@/lib/invitation-schema";
import { entreNousPhotoLabels } from "./content";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import Link from "next/link";
import "@/components/studio/studio.css";
import { useState, type FormEvent } from "react";
import { GuestStudio } from "@/components/studio/GuestStudio";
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

export function EntreNousDemo({
  editHref,
  startEditing,
}: {
  editHref?: string;
  startEditing: boolean;
}) {
  const { photos, field, localPhotos, problem } =
    useLocalPhotos<(typeof entreNousPhotoSlots)[number]>();
  const [invitation, setInvitation] = useState(entreNousSample);
  const [draft, setDraft] = useState<InvitationDraft>(entreNousSample);
  const [editing, setEditing] = useState(startEditing);
  const [dates, setDates] = useState<DateFields>({});
  const [issues, setIssues] = useState<Record<string, string>>({});
  const events = draft.events ?? [];

  function showEditor() {
    if (editHref) {
      window.open(editHref, "_top");
      return;
    }
    setDraft(invitation);
    setDates({});
    setIssues({});
    setEditing(true);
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
    setDates({});
    setDraft(parsed.data);
    setIssues({});
  }

  function move(index: number, delta: number) {
    const reordered = [...events];
    const other = index + delta;
    [reordered[index], reordered[other]] = [reordered[other], reordered[index]];
    setDraft({ ...draft, events: reordered });
    setIssues({});
  }

  return editing ? (
    <GuestStudio
      templateKey="nayanakavya"
      localPhotos={localPhotos}
      hasLocalPhotos={localPhotos.some(Boolean)}
      title={NAYANAKAVYA_NAME}
      invitation={invitation}
      sections={["couple", "content", "celebrations", "venue", "photos"]}
      close={showInvitation}
      soundAvailable
      preview={(data) => (
        <EntreNousInvitation
          publishedPhotos={photos}
          invitation={data}
          sample
          gestureSoundtrack={entreNousSoundtrack.src}
        />
      )}
    >
      <form noValidate onSubmit={apply}>
        {problem && <p role="alert">{problem}</p>}
        {entreNousPhotoSlots.map((slot) => (
          <fieldset
            key={slot}
            data-guest-panel={namedPanel("entre-nous", slot)}
          >
            {field(slot, entreNousPhotoLabels[slot])}
          </fieldset>
        ))}
        <fieldset className="studio-events" data-guest-panel="couple">
          <legend>Couple</legend>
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
          </div>
        </fieldset>
        <fieldset className="studio-events" data-guest-panel="content">
          <legend>Story</legend>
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
        <div
          className="ux-guest-field-group"
          data-guest-panel="celebrations venue"
        >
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
                    candidate.id === item.id
                      ? { ...item, ...patch }
                      : candidate,
                  ),
                })
              }
              updateDate={(value) =>
                setDates((previous) => ({ ...previous, [item.id]: value }))
              }
              remove={
                events.length > 1
                  ? () => {
                      setDraft({
                        ...draft,
                        events: events.filter(
                          (candidate) => candidate.id !== item.id,
                        ),
                      });
                      setIssues({});
                      const remaining = invitation.events.filter(
                        (e) => e.id !== item.id,
                      );
                      if (remaining.length)
                        setInvitation({ ...invitation, events: remaining });
                    }
                  : undefined
              }
              order={{
                moveUp: index > 0 ? () => move(index, -1) : undefined,
                moveDown:
                  index < events.length - 1 ? () => move(index, 1) : undefined,
              }}
            />
          ))}
        </div>
        {Object.keys(issues).length > 0 && (
          <p role="alert">{Object.values(issues)[0]}</p>
        )}
        <div className="entre-demo-controls">
          <button
            type="button"
            data-guest-panel="celebrations"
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
    </GuestStudio>
  ) : (
    <main>
      <DemoWatermark
        mode={invitation === entreNousSample ? "sample" : "personalized"}
      />
      <EntreNousInvitation
        publishedPhotos={photos}
        invitation={
          invitation === entreNousSample
            ? {
                ...invitation,
                weddingStory: {
                  partnerOne:
                    "S/o Devika & Suresh Menon, Thekkethil House, Kochi",
                  partnerTwo: "D/o Anitha & Ravi Nair, Lotus House, Alappuzha",
                },
              }
            : invitation
        }
        gestureSoundtrack={entreNousSoundtrack.src}
        sample
      />
      <footer className="entre-demo-footer">
        <Link href="/templates">All templates</Link>
        <button id="entre-open-invitation" type="button" onClick={showEditor}>
          Personalize
        </button>
      </footer>
    </main>
  );
}
