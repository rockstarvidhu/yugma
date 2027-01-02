"use client";
import { useGuestAlbum } from "@/components/studio/GuestAlbum";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { GuestStudio } from "@/components/studio/GuestStudio";
import { StoryFields } from "@/components/studio/StoryFields";
import { StudioField } from "@/components/studio/StudioField";
import {
  invitationSchema,
  timeZoneSchema,
  type Invitation,
  type InvitationDraft,
} from "@/lib/invitation-schema";
import type { InvitationImage } from "@/types/invitation";
import { readEditorSnapshot, type DateFields } from "@/lib/studio/draft-fields";
import { TempleFields } from "./TempleFields";
import { TempleInvitation } from "./TempleInvitation";
import {
  TEMPLE_ALBUM_LIMIT,
  TEMPLE_NAME,
  TEMPLE_SOUNDTRACK,
  templeSample,
  templeSampleAlbum,
} from "./content";
import { TempleProgrammeEditor } from "./TempleProgrammeEditor";

function TempleEditor({
  initial,
  apply,
  cancel,
  album,
}: {
  initial: Invitation;
  apply: (
    value: Invitation,
    photos: File[],
    framing: InvitationImage[],
  ) => void;
  cancel: () => void;
  album: readonly InvitationImage[];
}) {
  const [draft, setDraft] = useState<InvitationDraft>(initial);
  const [dates, setDates] = useState<DateFields>({});
  const [issues, setIssues] = useState<Record<string, string>>({});
  const gallery = useGuestAlbum([
    ...Array.from(
      { length: TEMPLE_ALBUM_LIMIT },
      (_, i) => "Album photo " + (i + 1),
    ),
    "First partner portrait",
    "Second partner portrait",
  ]);
  const { files: photos, picker: photoInput, error: photoError } = gallery;
  const local = Object.entries(gallery.slots).map(([slot, item]) => ({
    ...item.image,
    position: Number(slot),
  }));
  const zone = timeZoneSchema.safeParse(draft.timeZone);
  function update(patch: Partial<InvitationDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (photoError) {
      photoInput.current?.focus();
      return;
    }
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
    apply(parsed.data, photos, local);
  }
  const live = invitationSchema.safeParse(
    readEditorSnapshot(draft, dates).snapshot,
  );
  return (
    <GuestStudio
      templateKey="temple-vows"
      localPhotos={gallery.focused}
      hasLocalPhotos={photos.length > 0}
      title={TEMPLE_NAME}
      invitation={live.success ? live.data : initial}
      sections={["couple", "content", "celebrations", "photos"]}
      close={cancel}
      soundAvailable
      preview={(data) => (
        <TempleInvitation
          invitation={data}
          album={local.length ? local : album}
          playIntro={false}
          gestureSoundtrack={
            data.music?.enabled ? TEMPLE_SOUNDTRACK : undefined
          }
        />
      )}
    >
      <form className="tv-form" onSubmit={submit}>
        <div className="ux-guest-field-group" data-guest-panel="couple">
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
          <StoryFields
            template="temple-vows"
            couple={draft.couple}
            value={draft.weddingStory}
            onChange={(weddingStory) => update({ weddingStory })}
          />
        </div>
        <div className="ux-guest-field-group" data-guest-panel="content">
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
        </div>
        <fieldset data-guest-panel="photos">
          <legend>Our moments</legend>
          {gallery.controls}
        </fieldset>
        <div className="ux-guest-field-group" data-guest-panel="celebrations">
          <TempleProgrammeEditor
            draft={draft}
            change={setDraft}
            dates={dates}
            updateDate={(id, value) =>
              setDates((current) => ({ ...current, [id]: value }))
            }
            zone={zone.success ? zone.data : undefined}
            issues={issues}
          />
        </div>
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
    </GuestStudio>
  );
}
export function TempleDemo({
  startEditing,
}: {
  editHref?: string;
  startEditing: boolean;
}) {
  const [invitation, setInvitation] = useState(templeSample);
  const [album, setAlbum] =
    useState<readonly InvitationImage[]>(templeSampleAlbum);
  const [editing, setEditing] = useState(startEditing);
  const uploadedUrls = useRef<string[]>([]);

  useEffect(
    () => () => uploadedUrls.current.forEach((url) => URL.revokeObjectURL(url)),
    [],
  );

  function closeEditor() {
    setEditing(false);
    window.scrollTo(0, 0);
  }
  if (editing)
    return (
      <TempleEditor
        initial={invitation}
        album={album}
        apply={(value, photos, framing) => {
          setInvitation(value);
          if (photos.length) {
            const nextAlbum = photos.map((photo, index) => ({
              src: URL.createObjectURL(photo),
              position: framing[index]?.position,
              focalPosition: framing[index]?.focalPosition,
              alt:
                photo.name
                  .replace(/\.[^.]+$/, "")
                  .replace(/[-_]+/g, " ")
                  .trim() || `Album photo ${index + 1}`,
            }));
            uploadedUrls.current.forEach((url) => URL.revokeObjectURL(url));
            uploadedUrls.current = nextAlbum.map(({ src }) => src);
            setAlbum(nextAlbum);
          }
        }}
        cancel={closeEditor}
      />
    );
  return (
    <main>
      <DemoWatermark
        mode={invitation === templeSample ? "sample" : "personalized"}
      />
      <TempleInvitation
        invitation={invitation}
        album={album}
        gestureSoundtrack={
          invitation.music?.enabled !== false ? TEMPLE_SOUNDTRACK : undefined
        }
        playIntro={!startEditing}
      />
    </main>
  );
}
