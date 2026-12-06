"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { StudioField } from "@/components/studio/StudioField";
import {
  invitationSchema,
  timeZoneSchema,
  type Invitation,
  type InvitationDraft,
} from "@/lib/invitation-schema";
import { IMAGE_TYPES, MAX_ORIGINAL_PHOTO_MB } from "@/lib/media/contract";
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
import {
  addTempleProgrammeItem,
  canAddTempleProgrammeItem,
  type TempleProgrammeAction,
} from "./programme";

type EditMode = "all" | "album" | TempleProgrammeAction;

function TempleEditor({
  initial,
  mode,
  apply,
  cancel,
}: {
  initial: Invitation;
  mode: EditMode;
  apply: (value: Invitation, photos: File[]) => void;
  cancel: () => void;
}) {
  const [focus] = useState(() =>
    typeof mode === "object"
      ? { kind: mode.kind, id: crypto.randomUUID() }
      : undefined,
  );
  const [draft, setDraft] = useState<InvitationDraft>(() =>
    focus && typeof mode === "object"
      ? addTempleProgrammeItem(initial, mode, focus.id)
      : initial,
  );
  const [dates, setDates] = useState<DateFields>({});
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoError, setPhotoError] = useState("");
  const photoInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (mode === "album") photoInput.current?.focus();
  }, [mode]);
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
    apply(parsed.data, photos);
  }
  return (
    <main className="tv-editor">
      <form className="tv-form" id="preview-editor" onSubmit={submit}>
        <h1>Personalize {TEMPLE_NAME}</h1>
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
        <fieldset>
          <legend>Our moments</legend>
          <label>
            Replace album photos
            <input
              ref={photoInput}
              type="file"
              accept={IMAGE_TYPES.join(",")}
              multiple
              aria-describedby="tv-album-help"
              aria-invalid={Boolean(photoError)}
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                const invalid =
                  files.length > TEMPLE_ALBUM_LIMIT ||
                  files.some(
                    (file) =>
                      !IMAGE_TYPES.some((type) => type === file.type) ||
                      file.size === 0 ||
                      file.size > MAX_ORIGINAL_PHOTO_MB * 1024 * 1024,
                  );
                setPhotoError(
                  invalid
                    ? `Choose up to ${TEMPLE_ALBUM_LIMIT} JPEG, PNG, or WebP photos, each up to ${MAX_ORIGINAL_PHOTO_MB} MB.`
                    : "",
                );
                setPhotos(invalid ? [] : files);
              }}
            />
          </label>
          <p id="tv-album-help">
            Choose up to {TEMPLE_ALBUM_LIMIT} photos. Your selection is used in
            this preview.
          </p>
          {photoError && <p role="alert">{photoError}</p>}
        </fieldset>
        <h2>Ceremony details</h2>
        <StudioField
          path="timeZone"
          label="Wedding timezone"
          value={draft.timeZone}
          onChange={(timeZone) => update({ timeZone })}
          issues={issues}
        />
        <TempleProgrammeEditor
          draft={draft}
          change={setDraft}
          dates={dates}
          updateDate={(id, value) =>
            setDates((current) => ({ ...current, [id]: value }))
          }
          zone={zone.success ? zone.data : undefined}
          issues={issues}
          initialFocus={focus}
        />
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
  const [album, setAlbum] =
    useState<readonly InvitationImage[]>(templeSampleAlbum);
  const [editing, setEditing] = useState<EditMode | null>(
    startEditing ? "all" : null,
  );
  const [playIntro, setPlayIntro] = useState(!startEditing);
  const uploadedUrls = useRef<string[]>([]);
  const eventButton = useRef<HTMLButtonElement>(null);
  const flowButtons = useRef(new Map<string | undefined, HTMLButtonElement>());
  const musicPosition = useRef(0);
  const albumButton = useRef<HTMLButtonElement>(null);
  useEffect(
    () => () => uploadedUrls.current.forEach((url) => URL.revokeObjectURL(url)),
    [],
  );

  function edit(mode: EditMode) {
    setPlayIntro(false);
    setEditing(mode);
  }

  function closeEditor() {
    setEditing(null);
    if (editing === "all") {
      window.scrollTo(0, 0);
      return;
    }
    requestAnimationFrame(() => {
      const button =
        typeof editing === "object" && editing
          ? editing.kind === "page"
            ? eventButton.current
            : flowButtons.current.get(editing.pageId)
          : albumButton.current;
      button?.focus();
      button?.scrollIntoView?.({ block: "center" });
    });
  }

  if (editing)
    return (
      <TempleEditor
        initial={invitation}
        mode={editing}
        apply={(value, photos) => {
          setInvitation(value);
          if (photos.length) {
            const nextAlbum = photos.map((photo, index) => ({
              src: URL.createObjectURL(photo),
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
          closeEditor();
        }}
        cancel={closeEditor}
      />
    );
  return (
    <main>
      <TempleInvitation
        invitation={invitation}
        album={album}
        gestureSoundtrack={
          invitation.music?.enabled !== false ? TEMPLE_SOUNDTRACK : undefined
        }
        musicPosition={musicPosition}
        playIntro={playIntro}
        eventFlowAction={(pageId) => {
          const action = { kind: "flow", pageId } as const;
          return (
            <button
              ref={(button) => {
                if (button) flowButtons.current.set(pageId, button);
                else flowButtons.current.delete(pageId);
              }}
              type="button"
              className="tv-preview-action"
              disabled={!canAddTempleProgrammeItem(invitation, action)}
              onClick={() => edit(action)}
            >
              Add event flow
            </button>
          );
        }}
        eventPageAction={
          <button
            ref={eventButton}
            type="button"
            className="tv-preview-action"
            disabled={!canAddTempleProgrammeItem(invitation, { kind: "page" })}
            onClick={() => edit({ kind: "page" })}
          >
            Add event
          </button>
        }
        albumAction={
          <button
            ref={albumButton}
            type="button"
            className="tv-preview-action"
            onClick={() => edit("album")}
          >
            Edit photos
          </button>
        }
      />
    </main>
  );
}
