"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { InvitationRenderer } from "@/invitations/renderer/InvitationRenderer";
import {
  invitationSchema,
  MAX_EVENTS,
  type InvitationDraft,
} from "@/lib/invitation-schema";
import { localEventTime } from "@/lib/preview-invitation";
import { readEditorSnapshot, type DateFields } from "@/lib/studio/draft-fields";
import {
  IMAGE_TYPES,
  MAX_PHOTO_BYTES,
  matchesPhotoSignature,
  type PhotoUploadRequest,
} from "@/lib/media/contract";
import {
  ScribbledPreviewContext,
  slots,
  type LocalPhotos,
  type Slot,
} from "./art";
import { scribbledSample } from "./sample";

const photoLabels = [
  "Cover photograph",
  "Story portrait",
  "Story detail",
  "Gallery portrait",
  "Gallery sunset",
  "Gallery hands",
];
const exampleAlt =
  "Illustrative stock photograph of a couple in wedding attire in a garden";

type InputProps = {
  label: string;
  initial?: string;
  name: string;
  type?: "text" | "url" | "date" | "time";
  max?: number;
};
function Input({ label, initial, name, type = "text", max }: InputProps) {
  return (
    <label>
      {label}
      <input name={name} type={type} defaultValue={initial} maxLength={max} />
    </label>
  );
}

export function ScribbledDemo() {
  const [invitation, setInvitation] = useState(scribbledSample);
  const [photos, setPhotos] = useState<LocalPhotos>({});
  const [editing, setEditing] = useState(false);
  const [edited, setEdited] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const urls = useRef(new Map<Slot, string>());
  const editorToggle = useRef<HTMLButtonElement>(null);
  const focusOnClose = useRef(false);
  useEffect(() => {
    if (!editing && focusOnClose.current) {
      focusOnClose.current = false;
      editorToggle.current?.focus();
    }
  }, [editing]);
  useEffect(() => {
    const current = urls.current;
    return () => {
      for (const url of current.values()) URL.revokeObjectURL(url);
      current.clear();
    };
  }, []);

  return (
    <div className="swl-demo">
      <DemoWatermark mode={edited ? "personalized" : "sample"} />
      <nav className="swl-demo-nav" aria-label="Scribbled With Love preview">
        <Link href="/templates">YUGMA invitations</Link>
        <button
          type="button"
          ref={editorToggle}
          aria-expanded={editing}
          aria-controls={editing ? "swl-editor" : undefined}
          onClick={() => setEditing(!editing)}
        >
          {editing ? "Close preview editor" : "Try Your Details"}
        </button>
        {edited && (
          <button
            type="button"
            onClick={() => {
              for (const url of urls.current.values()) URL.revokeObjectURL(url);
              urls.current.clear();
              setPhotos({});
              setInvitation(scribbledSample);
              setEdited(false);
              setFormVersion((version) => version + 1);
            }}
          >
            Reset to Sample
          </button>
        )}
      </nav>
      {editing && (
        <Editor
          key={formVersion}
          invitation={invitation}
          photos={photos}
          onApply={(next, nextPhotos, files) => {
            for (const slot of slots) {
              const file = files[slot];
              if (file || nextPhotos[slot] === null) {
                const old = urls.current.get(slot);
                if (old) URL.revokeObjectURL(old);
                urls.current.delete(slot);
              }
              const metadata = nextPhotos[slot];
              if (file && metadata) {
                const src = URL.createObjectURL(file);
                urls.current.set(slot, src);
                nextPhotos[slot] = { ...metadata, src };
              }
            }
            setInvitation(next);
            setPhotos(nextPhotos);
            setEdited(true);
            focusOnClose.current = true;
            setEditing(false);
          }}
        />
      )}
      <ScribbledPreviewContext.Provider value={{ photos, rehearseRsvp: true }}>
        <InvitationRenderer
          key={formVersion}
          templateId="scribbled-with-love"
          invitation={invitation}
        />
      </ScribbledPreviewContext.Provider>
    </div>
  );
}

function Editor({
  invitation,
  photos,
  onApply,
}: {
  invitation: typeof scribbledSample;
  photos: LocalPhotos;
  onApply: (
    invitation: typeof scribbledSample,
    photos: LocalPhotos,
    files: Partial<Record<Slot, File>>,
  ) => void;
}) {
  const [events, setEvents] = useState<NonNullable<InvitationDraft["events"]>>(
    invitation.events,
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [applying, setApplying] = useState(false);
  const errorBlock = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    first.current?.focus();
  }, []);
  useEffect(() => {
    if (errors.length) errorBlock.current?.focus();
  }, [errors]);

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (applying) return;
    const form = new FormData(event.currentTarget);
    const read = (key: string) => String(form.get(key) ?? "").trim();
    const dateFields: DateFields = {};
    const dateOnlyEventIds: string[] = [];
    const nextEvents = events.map((previous) => {
      const key = previous.id;
      const date = read(`${key}-date`);
      const time = read(`${key}-time`);
      if (!time) dateOnlyEventIds.push(key);
      dateFields[key] = date ? `${date}T${time || "00:00"}` : "";
      const name = read(`${key}-venue`);
      const address = read(`${key}-address`);
      const venueChanged =
        name !== previous.venue?.name || address !== previous.venue?.address;
      const mapsUrl = read(`${key}-map`);
      return {
        ...previous,
        title: read(`${key}-title`),
        venue: {
          name,
          address,
          mapsUrl:
            venueChanged && mapsUrl === previous.venue?.mapsUrl
              ? undefined
              : mapsUrl,
        },
        description: read(`${key}-description`),
        dressCode: read(`${key}-attire`),
        location: venueChanged ? undefined : previous.location,
      };
    });
    const snapshot = readEditorSnapshot(
      {
        ...invitation,
        couple: {
          partnerOne: read("partnerOne"),
          partnerTwo: read("partnerTwo"),
        },
        timeZone: read("timezone"),
        welcomeNote: read("welcomeNote"),
        closingNote: read("closingNote"),
        scribbled: {
          ...invitation.scribbled,
          annotation: read("annotation"),
          announcement: read("announcement"),
          city: read("city"),
          storyEnding: read("storyEnding"),
          memoriesNote: read("memoriesNote"),
          dateOnlyEventIds,
        },
        events: nextEvents,
      },
      dateFields,
    );
    if (!snapshot.snapshot) {
      setErrors(
        snapshot.issues.map(({ path, message }) => `${path}: ${message}`),
      );
      return;
    }
    const validated = invitationSchema.safeParse(snapshot.snapshot);
    if (!validated.success) {
      setErrors(
        validated.error.issues.map(
          ({ path, message }) => `${path.join(".")}: ${message}`,
        ),
      );
      return;
    }
    setApplying(true);
    try {
      const files: Partial<Record<Slot, File>> = {};
      const updated = { ...photos };
      const problems: string[] = [];
      for (const [index, slot] of slots.entries()) {
        const file = form.get(`${slot}-file`);
        const alt = read(`${slot}-alt`);
        const existing = photos[slot];
        if (form.has(`${slot}-remove`)) {
          updated[slot] = null;
          continue;
        }
        if (file instanceof File && file.size) {
          const type = file.type as PhotoUploadRequest["type"];
          if (
            !IMAGE_TYPES.includes(type) ||
            file.size > MAX_PHOTO_BYTES ||
            !matchesPhotoSignature(
              new Uint8Array(await file.slice(0, 12).arrayBuffer()),
              type,
            )
          ) {
            problems.push(
              `${photoLabels[index]} must be a JPEG, PNG or WebP up to 5 MB.`,
            );
            continue;
          }
          if (!alt || (alt === exampleAlt && slot === "cover")) {
            problems.push(
              `Add a description for the new ${photoLabels[index].toLowerCase()}.`,
            );
            continue;
          }
          files[slot] = file;
        }
        if (
          files[slot] ||
          existing ||
          (slot === "cover" && existing === undefined && invitation.coverImage)
        ) {
          if (!alt) {
            problems.push(
              `Add a description for ${photoLabels[index].toLowerCase()}.`,
            );
            continue;
          }
          const focalPosition = {
            x: Number(read(`${slot}-x`)) / 100,
            y: Number(read(`${slot}-y`)) / 100,
          };
          if (files[slot] || existing)
            updated[slot] = { src: existing?.src ?? "", alt, focalPosition };
          else if (validated.data.coverImage)
            validated.data.coverImage = {
              ...validated.data.coverImage,
              alt,
              focalPosition,
            };
        }
      }
      if (problems.length) {
        setErrors(problems);
        return;
      }
      onApply(validated.data, updated, files);
    } catch {
      setErrors([
        "A photo could not be read. Select the file again and retry.",
      ]);
    } finally {
      setApplying(false);
    }
  }

  return (
    <form
      id="swl-editor"
      className="swl-editor"
      onSubmit={apply}
      autoComplete="off"
    >
      <h2>Personalize the preview</h2>
      <p>
        Changes and selected photographs stay on this page. Reload to return to
        the sample.
      </p>
      <div className="swl-editor-grid">
        <label>
          First partner
          <input
            ref={first}
            name="partnerOne"
            defaultValue={invitation.couple.partnerOne}
            maxLength={80}
            required
          />
        </label>
        <Input
          label="Second partner"
          name="partnerTwo"
          initial={invitation.couple.partnerTwo}
          max={80}
        />
        <Input
          label="Invitation timezone"
          name="timezone"
          initial={invitation.timeZone}
          max={100}
        />
        <Input
          label="City on the cover"
          name="city"
          initial={invitation.scribbled?.city}
          max={120}
        />
        <Input
          label="Cover annotation"
          name="annotation"
          initial={invitation.scribbled?.annotation}
          max={160}
        />
        <Input
          label="Announcement"
          name="announcement"
          initial={invitation.scribbled?.announcement}
          max={120}
        />
        <Input
          label="Opening story note"
          name="welcomeNote"
          initial={invitation.welcomeNote}
          max={500}
        />
        <Input
          label="Second story note"
          name="storyEnding"
          initial={invitation.scribbled?.storyEnding}
          max={500}
        />
        <Input
          label="Memories note"
          name="memoriesNote"
          initial={invitation.scribbled?.memoriesNote}
          max={240}
        />
        <Input
          label="Closing note"
          name="closingNote"
          initial={invitation.closingNote}
          max={500}
        />
      </div>
      {events.map((event, index) => {
        const key = event.id;
        const local = event.startsAt
          ? localEventTime(event.startsAt, invitation.timeZone)
          : "";
        return (
          <fieldset key={key}>
            <legend>Ceremony {index + 1}</legend>
            <div className="swl-editor-grid">
              <Input
                name={`${key}-title`}
                label="Event title"
                initial={event.title}
                max={100}
              />
              <Input
                name={`${key}-date`}
                label="Date"
                type="date"
                initial={local.slice(0, 10)}
              />
              <Input
                name={`${key}-time`}
                label="Time (optional)"
                type="time"
                initial={
                  invitation.scribbled?.dateOnlyEventIds?.includes(key)
                    ? ""
                    : local.slice(11, 16)
                }
              />
              <Input
                name={`${key}-venue`}
                label="Venue name"
                initial={event.venue?.name}
                max={120}
              />
              <Input
                name={`${key}-address`}
                label="Venue address"
                initial={event.venue?.address}
                max={240}
              />
              <Input
                name={`${key}-map`}
                label="Directions URL (optional)"
                type="url"
                initial={event.venue?.mapsUrl}
                max={2048}
              />
              <Input
                name={`${key}-description`}
                label="Description (optional)"
                initial={event.description}
                max={500}
              />
              <Input
                name={`${key}-attire`}
                label="Attire (optional)"
                initial={event.dressCode}
                max={100}
              />
            </div>
            {events.length > 1 && (
              <button
                type="button"
                onClick={() => setEvents(events.filter(({ id }) => id !== key))}
              >
                Remove ceremony {index + 1}
              </button>
            )}
          </fieldset>
        );
      })}
      {events.length < MAX_EVENTS && (
        <button
          type="button"
          onClick={() => setEvents([...events, { id: crypto.randomUUID() }])}
        >
          Add ceremony
        </button>
      )}
      <details>
        <summary>Photographs and cropping</summary>
        {slots.map((slot, index) => {
          const meta =
            photos[slot] ??
            (slot === "cover" && photos.cover !== null
              ? invitation.coverImage
              : undefined);
          return (
            <fieldset key={slot}>
              <legend>{photoLabels[index]}</legend>
              <div className="swl-editor-grid">
                <label>
                  Choose photograph
                  <input
                    name={`${slot}-file`}
                    type="file"
                    accept={IMAGE_TYPES.join(",")}
                  />
                </label>
                <Input
                  name={`${slot}-alt`}
                  label="Image description"
                  initial={meta?.alt}
                  max={240}
                />
                {(["x", "y"] as const).map((axis) => (
                  <label key={axis}>
                    {axis === "x" ? "Horizontal" : "Vertical"} focal position
                    <input
                      name={`${slot}-${axis}`}
                      type="range"
                      min={0}
                      max={100}
                      defaultValue={Math.round(
                        (meta?.focalPosition?.[axis] ?? 0.5) * 100,
                      )}
                    />
                  </label>
                ))}
                <label className="swl-remove">
                  <input type="checkbox" name={`${slot}-remove`} />
                  Use placeholder for this slot
                </label>
              </div>
            </fieldset>
          );
        })}
      </details>
      {errors.length > 0 && (
        <div ref={errorBlock} role="alert" tabIndex={-1}>
          <p>Review these fields and try again.</p>
          <ul>
            {errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}
      <button type="submit" disabled={applying}>
        {applying ? "Checking details…" : "Apply to Preview"}
      </button>
    </form>
  );
}
