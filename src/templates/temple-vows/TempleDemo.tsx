"use client";
import { PhotoControls } from "@/components/studio/PhotoControls";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { GuestStudio } from "@/components/studio/GuestStudio";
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
  album,
}: {
  initial: Invitation;
  mode: EditMode;
  apply: (
    value: Invitation,
    photos: File[],
    framing: InvitationImage[],
  ) => void;
  cancel: () => void;
  album: readonly InvitationImage[];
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
  const [local, setLocal] = useState<InvitationImage[]>([]);
  const urls = useRef<string[]>([]);
  useEffect(
    () => () => urls.current.forEach((url) => URL.revokeObjectURL(url)),
    [],
  );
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
    apply(parsed.data, photos, local);
  }
  return (
    <GuestStudio
      templateKey="temple-vows"
      localPhotos={local}
      hasLocalPhotos={photos.length > 0}
      title={TEMPLE_NAME}
      invitation={initial}
      sections={["couple", "content", "celebrations", "photos"]}
      initialSection={
        mode === "all"
          ? undefined
          : mode === "album"
            ? "photos"
            : "celebrations"
      }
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
                urls.current.forEach((url) => URL.revokeObjectURL(url));
                urls.current = invalid
                  ? []
                  : files.map((file) => URL.createObjectURL(file));
                setLocal(
                  urls.current.map((src, i) => ({
                    src,
                    alt: "Album photo " + (i + 1),
                  })),
                );
              }}
            />
          </label>
          <p id="tv-album-help">
            Choose up to {TEMPLE_ALBUM_LIMIT} photos. Your selection is used in
            this preview.
          </p>
          {local.map((photo) => (
            <fieldset key={photo.src}>
              <legend>{photo.alt}</legend>
              <PhotoControls
                src={photo.src}
                value={photo.focalPosition}
                onChange={(value) =>
                  setLocal((old) =>
                    old.map((p) =>
                      p === photo ? { ...photo, focalPosition: value } : p,
                    ),
                  )
                }
              />
            </fieldset>
          ))}
          {photoError && <p role="alert">{photoError}</p>}
        </fieldset>
        <div className="ux-guest-field-group" data-guest-panel="celebrations">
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
        album={album}
        apply={(value, photos, framing) => {
          setInvitation(value);
          if (photos.length) {
            const nextAlbum = photos.map((photo, index) => ({
              src: URL.createObjectURL(photo),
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
          if (editing !== "all") closeEditor();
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
