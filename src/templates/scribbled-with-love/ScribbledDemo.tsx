"use client";

import Link from "next/link";
import { GuestStudio } from "@/components/studio/GuestStudio";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { InvitationRenderer } from "@/invitations/renderer/InvitationRenderer";
import {
  invitationSchema,
  MAX_EVENTS,
  eventMotifs,
  timeZoneSchema,
  type InvitationDraft,
} from "@/lib/invitation-schema";
import { supportedMapLink } from "@/lib/venue-directions";
import { localEventTime, resolveEventStart } from "@/lib/preview-invitation";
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
import { scribbledSample, scribbledSamplePhotos } from "./sample";

const photoLabels = [
  "Cover photograph",
  "Story portrait",
  "Story detail",
  "Gallery portrait",
  "Gallery sunset",
  "Gallery hands",
];

type InputProps = {
  label: string;
  initial?: string;
  name: string;
  type?: "text" | "url" | "date" | "time";
  max?: number;
  ceremonyOnly?: boolean;
};
function Input({
  label,
  initial,
  name,
  type = "text",
  max,
  ceremonyOnly,
}: InputProps) {
  return (
    <label data-ceremony-only={ceremonyOnly || undefined}>
      {label}
      <input name={name} type={type} defaultValue={initial} maxLength={max} />
    </label>
  );
}

export function ScribbledDemo({
  startEditing = false,
  localSoundtrack = false,
}: { startEditing?: boolean; localSoundtrack?: boolean } = {}) {
  const [invitation, setInvitation] = useState(scribbledSample);
  const [photos, setPhotos] = useState<LocalPhotos>(scribbledSamplePhotos);
  const [editing, setEditing] = useState(startEditing);
  const [showPhotoSlots, setShowPhotoSlots] = useState(false);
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

  function reset() {
    for (const url of urls.current.values()) URL.revokeObjectURL(url);
    urls.current.clear();
    setPhotos(scribbledSamplePhotos);
    setInvitation(scribbledSample);
    setEdited(false);
    setShowPhotoSlots(false);
    setFormVersion((version) => version + 1);
  }

  if (editing) {
    return (
      <GuestStudio
        title="Scribbled With Love"
        reset={edited ? reset : undefined}
        invitation={invitation}
        sections={["couple", "content", "celebrations", "venue", "photos"]}
        close={() => {
          focusOnClose.current = true;
          setEditing(false);
        }}
        preview={(data) => (
          <ScribbledPreviewContext.Provider
            value={{
              photos,
              showPhotoSlots,
              rehearseRsvp: true,
              skipOpening: true,
            }}
          >
            <InvitationRenderer
              templateId="scribbled-with-love"
              invitation={data}
            />
          </ScribbledPreviewContext.Provider>
        )}
      >
        <Editor
          key={formVersion}
          invitation={invitation}
          photos={photos}
          showPhotoSlots={showPhotoSlots}
          onApply={(next, nextPhotos, files, showSlots) => {
            setShowPhotoSlots(showSlots);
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
          }}
        />
      </GuestStudio>
    );
  }

  return (
    <div className="swl-demo">
      <DemoWatermark mode={edited ? "personalized" : "sample"} />
      <nav className="swl-demo-nav" aria-label="Scribbled With Love preview">
        <Link href="/templates">YUGMA invitations</Link>
        <button
          type="button"
          ref={editorToggle}
          aria-expanded={editing}
          onClick={() => setEditing(!editing)}
        >
          {editing ? "Close preview editor" : "Try Your Details"}
        </button>
        {edited && (
          <button type="button" onClick={reset}>
            Reset to Sample
          </button>
        )}
      </nav>
      <p className="swl-demo-disclosure">
        Fictional demo · AI-generated illustration and sample photos
      </p>
      <ScribbledPreviewContext.Provider
        value={{
          photos,
          showPhotoSlots,
          rehearseRsvp: true,
          skipOpening: formVersion > 0,
        }}
      >
        <InvitationRenderer
          presentationKey={formVersion}
          localSoundtrack={localSoundtrack}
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
  showPhotoSlots,
  onApply,
}: {
  invitation: typeof scribbledSample;
  photos: LocalPhotos;
  showPhotoSlots: boolean;
  onApply: (
    invitation: typeof scribbledSample,
    photos: LocalPhotos,
    files: Partial<Record<Slot, File>>,
    showSlots: boolean,
  ) => void;
}) {
  const [events, setEvents] = useState<NonNullable<InvitationDraft["events"]>>(
    () =>
      invitation.scribbled?.customEventOrder
        ? invitation.events
        : [...invitation.events].sort(
            (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
          ),
  );
  const [customOrder, setCustomOrder] = useState(
    !!invitation.scribbled?.customEventOrder,
  );
  function move(index: number, delta: number) {
    const ordered = [...events];
    [ordered[index], ordered[index + delta]] = [
      ordered[index + delta],
      ordered[index],
    ];
    setEvents(ordered);
    setCustomOrder(true);
  }
  const [errors, setErrors] = useState<string[]>([]);
  const [applying, setApplying] = useState(false);
  const errorBlock = useRef<HTMLDivElement>(null);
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
    const issues: string[] = [];
    const zone = timeZoneSchema.safeParse(read("timezone"));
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
      const lat = read(`${key}-lat`),
        lng = read(`${key}-lng`),
        placeId = read(`${key}-place`),
        arrivalNote = read(`${key}-arrival`);
      const old = previous.venue;
      if (Boolean(lat) !== Boolean(lng))
        issues.push(
          "Enter both latitude and longitude for " + read(`${key}-title`) + ".",
        );
      const coordinates =
        lat && lng
          ? { latitude: Number(lat), longitude: Number(lng) }
          : undefined;
      if (mapsUrl && mapsUrl !== old?.mapsUrl && !supportedMapLink(mapsUrl))
        issues.push(
          "Use a supported HTTPS map link for " + read(`${key}-title`) + ".",
        );
      const localEnd = read(`${key}-end`);
      const end =
        localEnd && zone.success
          ? resolveEventStart(localEnd, zone.data, previous.endsAt)
          : undefined;
      if (end && "error" in end) issues.push("Ceremony end: " + end.error);
      if (localEnd && !time)
        issues.push("Add a start time when setting an end time.");
      return {
        ...previous,
        endsAt: end && "startsAt" in end ? end.startsAt : undefined,
        motif: eventMotifs.find((motif) => motif === read(`${key}-motif`)),
        title: read(`${key}-title`),
        venue: {
          name,
          address,
          coordinates:
            venueChanged &&
            old?.coordinates?.latitude === coordinates?.latitude &&
            old?.coordinates?.longitude === coordinates?.longitude
              ? undefined
              : coordinates,
          placeId:
            venueChanged && old?.placeId === placeId
              ? undefined
              : placeId || undefined,
          arrivalNote:
            venueChanged && old?.arrivalNote === arrivalNote
              ? undefined
              : arrivalNote || undefined,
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
    if (issues.length) {
      setErrors(issues);
      return;
    }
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
          heroMode: read("heroMode") === "photo" ? "photo" : "illustration",
          customEventOrder: customOrder || undefined,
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
          if (!alt || alt === scribbledSamplePhotos[slot].alt) {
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
            updated[slot] = {
              src: existing?.src ?? "",
              alt,
              focalPosition,
              caption: read(`${slot}-caption`) || undefined,
            };
          else if (validated.data.coverImage)
            validated.data.coverImage = {
              ...validated.data.coverImage,
              alt,
              caption: read(`${slot}-caption`) || undefined,
              focalPosition,
            };
        }
      }
      if (problems.length) {
        setErrors(problems);
        return;
      }
      onApply(validated.data, updated, files, form.has("showSlots"));
    } catch {
      setErrors([
        "A photo could not be read. Select the file again and retry.",
      ]);
    } finally {
      setApplying(false);
    }
  }

  return (
    <form className="swl-editor" onSubmit={apply} autoComplete="off">
      <div className="swl-editor-grid" data-guest-panel="couple">
        <label>
          First partner
          <input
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
      </div>
      <div className="swl-editor-grid" data-guest-panel="content">
        <Input
          label="City on the cover"
          name="city"
          initial={invitation.scribbled?.city}
          max={120}
        />
        <label>
          Cover artwork
          <select
            name="heroMode"
            defaultValue={invitation.scribbled?.heroMode ?? "illustration"}
          >
            <option value="illustration">Illustrated couple</option>
            <option value="photo">Personal photograph</option>
          </select>
        </label>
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
      <p data-guest-panel="venue">
        Opening directions or loading a map shares the selected venue with the
        map provider.
      </p>
      {events.map((event, index) => {
        const key = event.id;
        const local = event.startsAt
          ? localEventTime(event.startsAt, invitation.timeZone)
          : "";
        return (
          <fieldset key={key} data-guest-panel="celebrations venue">
            <legend>Ceremony {index + 1}</legend>
            <div className="swl-editor-grid">
              <Input
                name={`${key}-title`}
                ceremonyOnly
                label="Event title"
                initial={event.title}
                max={100}
              />
              <Input
                name={`${key}-date`}
                ceremonyOnly
                label="Date"
                type="date"
                initial={local.slice(0, 10)}
              />
              <Input
                name={`${key}-time`}
                ceremonyOnly
                label="Time (optional)"
                type="time"
                initial={
                  invitation.scribbled?.dateOnlyEventIds?.includes(key)
                    ? ""
                    : local.slice(11, 16)
                }
              />
              <label data-ceremony-only>
                Ends at (optional)
                <input
                  type="datetime-local"
                  name={`${key}-end`}
                  defaultValue={
                    event.endsAt
                      ? localEventTime(event.endsAt, invitation.timeZone)
                      : ""
                  }
                />
              </label>
              <label data-ceremony-only>
                Event illustration
                <select
                  name={`${key}-motif`}
                  defaultValue={event.motif ?? "celebration"}
                >
                  {eventMotifs.map((value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("-", " ")}
                    </option>
                  ))}
                </select>
              </label>
              <div className="ux-guest-field-group" data-venue-only>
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
                  name={`${key}-arrival`}
                  label="Parking or entrance note (optional)"
                  initial={event.venue?.arrivalNote}
                  max={300}
                />
                <Input
                  name={`${key}-place`}
                  label="Google place ID (optional)"
                  initial={event.venue?.placeId}
                  max={256}
                />
                {(["latitude", "longitude"] as const).map((axis, i) => (
                  <label key={axis}>
                    {i === 0 ? "Latitude (optional)" : "Longitude (optional)"}
                    <input
                      type="number"
                      step="any"
                      min={i === 0 ? -90 : -180}
                      max={i === 0 ? 90 : 180}
                      name={key + (i === 0 ? "-lat" : "-lng")}
                      defaultValue={event.venue?.coordinates?.[axis]}
                    />
                  </label>
                ))}
              </div>
              <Input
                name={`${key}-description`}
                ceremonyOnly
                label="Description (optional)"
                initial={event.description}
                max={500}
              />
              <Input
                name={`${key}-attire`}
                ceremonyOnly
                label="Attire (optional)"
                initial={event.dressCode}
                max={100}
              />
            </div>
            <button
              data-ceremony-only
              type="button"
              disabled={index === 0}
              onClick={() => move(index, -1)}
            >
              Move ceremony {index + 1} up
            </button>
            <button
              data-ceremony-only
              type="button"
              disabled={index === events.length - 1}
              onClick={() => move(index, 1)}
            >
              Move ceremony {index + 1} down
            </button>
            {events.length > 1 && (
              <button
                data-ceremony-only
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
          data-guest-panel="celebrations"
          onClick={() => setEvents([...events, { id: crypto.randomUUID() }])}
        >
          Add ceremony
        </button>
      )}
      <div className="ux-guest-field-group" data-guest-panel="photos">
        <label className="swl-remove">
          <input
            type="checkbox"
            name="showSlots"
            defaultChecked={showPhotoSlots}
          />
          Show empty photo slots in this rehearsal
        </label>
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
                <Input
                  name={`${slot}-caption`}
                  label="Photo caption (optional)"
                  initial={meta && "caption" in meta ? meta.caption : undefined}
                  max={500}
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
                  Remove this photograph
                </label>
              </div>
            </fieldset>
          );
        })}
      </div>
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
