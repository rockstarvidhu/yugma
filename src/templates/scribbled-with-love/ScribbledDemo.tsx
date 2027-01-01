"use client";
import { withDemoFamily } from "@/templates/demo-family";
import { namedPanel } from "@/components/studio/photo-layout";

import { PhotoPicker } from "@/components/studio/PhotoPicker";
import { WeddingInput } from "@/components/studio/WeddingWindow";
import { Encore, type EncorePhotos } from "../encore/Encore";
import {
  encoreSample,
  encorePhotos,
  encoreIllustrations,
} from "../encore/sample";
import Link from "next/link";
import { GuestStudio } from "@/components/studio/GuestStudio";
import { useGuestPhotoUrls } from "@/components/studio/useGuestPhotoUrls";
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
import { ScribbledPreviewContext, slots as scrapbookSlots } from "./art";
import { scribbledSample, scribbledSamplePhotos } from "./sample";
import { PhotoControls } from "@/components/studio/PhotoControls";
import { photoZoom } from "./photo-framing";

type Slot = keyof EncorePhotos;
const encoreSlots = [
  ...scrapbookSlots,
  "childhoodOne",
  "childhoodTwo",
] as const;
const previewScenes = {
  content: '[data-swl-scene="story"]',
  celebrations: '[data-swl-scene="events"]',
  venue: ".swl-itinerary li",
  photos: '[data-swl-scene="gallery"]',
} as const;

const photoLabels = [
  "Cover photograph",
  "Story portrait",
  "Story detail",
  "Gallery portrait",
  "Gallery sunset",
  "Gallery hands",
  "First partner’s childhood photo",
  "Second partner’s childhood photo",
];

type LivePreview = {
  invitation?: typeof scribbledSample;
  photos: EncorePhotos;
  showSlots: boolean;
  heroMode: "photo" | "illustration";
};

type InputProps = {
  label: string;
  initial?: string;
  name: string;
  type?: "text" | "url" | "date" | "time";
  max?: number;
  ceremonyOnly?: boolean;
  previewScene?: string;
};
function Input({
  label,
  initial,
  name,
  type = "text",
  max,
  ceremonyOnly,
  previewScene,
}: InputProps) {
  return (
    <label
      data-ceremony-only={ceremonyOnly || undefined}
      data-preview-scene={previewScene}
    >
      {label}
      <WeddingInput
        name={name}
        type={type}
        defaultValue={initial}
        maxLength={max}
      />
    </label>
  );
}

export function ScribbledDemo({
  encore = false,
  editHref,
  startEditing = false,
}: {
  encore?: boolean;
  editHref?: string;
  startEditing?: boolean;
} = {}) {
  const samplePhotos = encore ? encorePhotos : scribbledSamplePhotos;
  const sample = encore ? encoreSample : scribbledSample;
  const [invitation, setInvitation] = useState(sample);
  const [photos, setPhotos] = useState<EncorePhotos>(samplePhotos);
  const [editing, setEditing] = useState(startEditing);
  const [showPhotoSlots, setShowPhotoSlots] = useState(false);
  const [edited, setEdited] = useState(false);
  const [live, setLive] = useState<LivePreview>();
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
    setPhotos(samplePhotos);
    setInvitation(sample);
    setEdited(false);
    setLive(undefined);
    setShowPhotoSlots(false);
    setFormVersion((version) => version + 1);
  }

  if (editing) {
    const current = live?.invitation ?? invitation;
    return (
      <GuestStudio
        templateKey={encore ? "kalyani" : "scribbled-with-love"}
        namedPhotos={live?.photos ?? photos}
        title={encore ? "Kalyani" : "Scribbled With Love"}
        soundAvailable={encore}
        soundInitiallyEnabled
        reset={edited ? reset : undefined}
        invitation={
          live
            ? {
                ...current,
                scribbled: { ...current.scribbled, heroMode: live.heroMode },
              }
            : current
        }
        previewScenes={
          encore
            ? { ...previewScenes, venue: ".encore-events li" }
            : previewScenes
        }
        sections={["couple", "content", "celebrations", "venue", "photos"]}
        close={() => {
          setLive(undefined);
          focusOnClose.current = true;
          setEditing(false);
        }}
        preview={
          encore
            ? {
                template: "encore",
                photos: live?.photos ?? photos,
                showPhotoSlots: live?.showSlots ?? showPhotoSlots,
              }
            : (data) => (
                <ScribbledPreviewContext.Provider
                  value={{
                    photos: live?.photos ?? photos,
                    showPhotoSlots: live?.showSlots ?? showPhotoSlots,
                    rehearseRsvp: true,
                    skipOpening: true,
                  }}
                >
                  <InvitationRenderer
                    templateId="scribbled-with-love"
                    invitation={data}
                  />
                </ScribbledPreviewContext.Provider>
              )
        }
      >
        <Editor
          encore={encore}
          key={formVersion}
          invitation={invitation}
          photos={photos}
          livePhotos={live?.photos}
          showPhotoSlots={showPhotoSlots}
          onLive={(next) =>
            setLive((previous) => ({
              ...next,
              invitation: next.invitation ?? previous?.invitation,
            }))
          }
          onApply={(next, nextPhotos, files, showSlots) => {
            setShowPhotoSlots(showSlots);
            for (const slot of encore ? encoreSlots : scrapbookSlots) {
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
            setLive(undefined);
          }}
        />
      </GuestStudio>
    );
  }

  if (encore)
    return (
      <>
        <DemoWatermark mode={edited ? "personalized" : "sample"} />
        <Encore
          invitation={
            !edited
              ? withDemoFamily(
                  invitation,
                  "S/o Lakshmi & Rajan",
                  "D/o Anitha & Joseph",
                )
              : invitation
          }
          photos={photos}
          showPhotoSlots={showPhotoSlots}
        />
      </>
    );
  return (
    <div className="swl-demo">
      <DemoWatermark mode={edited ? "personalized" : "sample"} />
      <nav className="swl-demo-nav" aria-label="Scribbled With Love preview">
        <Link href="/templates">YUGMA invitations</Link>
        <button
          type="button"
          ref={editorToggle}
          aria-expanded={editing}
          onClick={() => {
            if (editHref) {
              window.open(editHref, "_top");
              return;
            }
            setEditing(!editing);
          }}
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
          templateId="scribbled-with-love"
          invitation={
            !edited
              ? withDemoFamily(
                  invitation,
                  "S/o Lakshmi & Rajan",
                  "D/o Anitha & Joseph",
                )
              : invitation
          }
        />
      </ScribbledPreviewContext.Provider>
    </div>
  );
}

function Editor({
  encore,
  invitation,
  photos,
  livePhotos,
  showPhotoSlots,
  onApply,
  onLive,
}: {
  encore: boolean;
  invitation: typeof scribbledSample;
  photos: EncorePhotos;
  livePhotos?: EncorePhotos;
  showPhotoSlots: boolean;
  onLive: (preview: LivePreview) => void;
  onApply: (
    invitation: typeof scribbledSample,
    photos: EncorePhotos,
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
  const [selectedMotifs, setSelectedMotifs] = useState<
    Partial<Record<string, (typeof eventMotifs)[number]>>
  >({});
  const formRef = useRef<HTMLFormElement>(null);
  const newEventId = useRef<string | null>(null);
  const slots = encore ? encoreSlots : scrapbookSlots;

  const photoUrl = useGuestPhotoUrls(MAX_PHOTO_BYTES);
  const eventLabel = encore ? "celebration" : "ceremony";
  useEffect(() => {
    if (!newEventId.current) return;
    const field = formRef.current?.elements.namedItem(
      `${newEventId.current}-title`,
    );
    if (field instanceof HTMLInputElement) field.focus();
    newEventId.current = null;
  }, [events]);

  function addEvent() {
    if (events.length >= MAX_EVENTS) return;
    const id = crypto.randomUUID();
    newEventId.current = id;
    setEvents([...events, { id }]);
  }
  function move(index: number, delta: number) {
    const ordered = [...events];
    [ordered[index], ordered[index + delta]] = [
      ordered[index + delta],
      ordered[index],
    ];
    setEvents(ordered);
    setCustomOrder(true);
    if (formRef.current) showLive(formRef.current, ordered, true);
  }
  function remove(id: string) {
    const remaining = events.filter((event) => event.id !== id);
    setEvents(remaining);
    if (formRef.current) showLive(formRef.current, remaining);
  }

  const [errors, setErrors] = useState<string[]>([]);
  const [applying, setApplying] = useState(false);
  const errorBlock = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (errors.length) errorBlock.current?.focus();
  }, [errors]);

  function readDetails(
    form: FormData,
    ordered = events,
    manualOrder = customOrder,
  ) {
    const read = (key: string) => String(form.get(key) ?? "").trim();
    const dateFields: DateFields = {};
    const dateOnlyEventIds: string[] = [];
    const issues: string[] = [];
    const zone = timeZoneSchema.safeParse(read("timezone"));
    const nextEvents = ordered.map((previous) => {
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
    if (issues.length) return { issues };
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
          customEventOrder: manualOrder || undefined,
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
    if (!snapshot.snapshot)
      return {
        issues: snapshot.issues.map(
          ({ path, message }) => path + ": " + message,
        ),
      };
    const parsed = invitationSchema.safeParse(snapshot.snapshot);
    if (!parsed.success)
      return {
        issues: parsed.error.issues.map(
          ({ path, message }) => path.join(".") + ": " + message,
        ),
      };
    return { invitation: parsed.data };
  }

  function photoDetails(form: FormData, slot: Slot) {
    const read = (key: string) =>
      String(form.get(slot + "-" + key) ?? "").trim();
    return {
      alt: (form.get(slot + "-file") as File | null)?.size
        ? photoLabels[slots.findIndex((s) => s === slot)]
        : read("alt"),
      focalPosition: { x: Number(read("x")) / 100, y: Number(read("y")) / 100 },
      zoom: (Number(read("zoom")) || photoZoom.fit) / 100,
      caption: read("caption") || undefined,
    };
  }

  function showLive(
    element: HTMLFormElement,
    ordered = events,
    manualOrder = customOrder,
  ) {
    const form = new FormData(element);
    const { invitation: current } = readDetails(form, ordered, manualOrder);
    const currentPhotos = { ...photos };
    for (const [index, slot] of slots.entries()) {
      const input = element.elements.namedItem(slot + "-file");
      const upload =
        input instanceof HTMLInputElement ? input.files?.[0] : undefined;
      const src = photoUrl(slot, upload) ?? photos[slot]?.src;
      if (form.has(slot + "-remove")) currentPhotos[slot] = null;
      else if (src) {
        const details = photoDetails(form, slot);
        currentPhotos[slot] = {
          ...details,
          src,
          alt: details.alt || photoLabels[index],
        };
      }
    }
    onLive({
      invitation: current,
      photos: currentPhotos,
      showSlots: form.has("showSlots"),
      heroMode: form.get("heroMode") === "photo" ? "photo" : "illustration",
    });
  }

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (applying) return;
    const form = new FormData(event.currentTarget);
    const { invitation: current, issues } = readDetails(form);
    if (!current) {
      setErrors(issues);
      return;
    }
    setApplying(true);
    try {
      const files: Partial<Record<Slot, File>> = {};
      const updated = { ...photos };
      const problems: string[] = [];
      for (const [index, slot] of slots.entries()) {
        const file = form.get(`${slot}-file`);
        const details = photoDetails(form, slot);
        const { alt } = details;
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
              `${encore && slot === "gallerySunset" ? "Gallery walk" : photoLabels[index]} must be a JPEG, PNG or WebP up to 5 MB.`,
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
          if (files[slot] || existing)
            updated[slot] = { ...details, src: existing?.src ?? "" };
          else if (current.coverImage)
            current.coverImage = { ...current.coverImage, ...details };
        }
      }
      if (problems.length) {
        setErrors(problems);
        return;
      }
      setErrors([]);
      onApply(current, updated, files, form.has("showSlots"));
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
      ref={formRef}
      className="swl-editor"
      onChange={(event) => {
        const field = event.target;
        const artwork = event.currentTarget.elements.namedItem("heroMode");
        if (field instanceof HTMLInputElement) {
          const coverUpload =
            field.name === "cover-file" && photoUrl("cover", field.files?.[0]);
          if (artwork instanceof HTMLSelectElement && coverUpload)
            artwork.value = "photo";
        }
        showLive(event.currentTarget);
      }}
      onSubmit={apply}
      autoComplete="off"
    >
      <div className="swl-editor-grid" data-guest-panel="couple">
        <label>
          {encore ? "Groom's name" : "First partner"}
          <input
            name="partnerOne"
            defaultValue={invitation.couple.partnerOne}
            maxLength={80}
            required
          />
        </label>
        <Input
          label={encore ? "Bride's name" : "Second partner"}
          name="partnerTwo"
          initial={invitation.couple.partnerTwo}
          max={80}
        />
        <input type="hidden" name="timezone" value={invitation.timeZone} />
      </div>
      <div className="swl-editor-grid" data-guest-panel="content">
        <Input
          label="City on the cover"
          name="city"
          initial={invitation.scribbled?.city}
          max={120}
        />
        {!encore && (
          <label data-preview-scene='[data-swl-scene="hero"]'>
            Cover artwork
            <select
              name="heroMode"
              defaultValue={invitation.scribbled?.heroMode ?? "illustration"}
            >
              <option value="illustration">Illustrated couple</option>
              <option value="photo">Personal photograph</option>
            </select>
          </label>
        )}
        <Input
          label="Cover annotation"
          previewScene={'[data-swl-scene="hero"]'}
          name="annotation"
          initial={invitation.scribbled?.annotation}
          max={160}
        />
        <Input
          label="Announcement"
          previewScene={'[data-swl-scene="hero"]'}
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
      {encore && (
        <div data-guest-panel="celebrations">
          <p>
            {events.length} of {MAX_EVENTS} celebrations. Add, remove or reorder
            your wedding events. Keep at least one celebration for the
            invitation date.
          </p>
          <button
            type="button"
            disabled={events.length >= MAX_EVENTS}
            onClick={addEvent}
          >
            Add celebration
          </button>
        </div>
      )}
      {events.map((event, index) => {
        const key = event.id;
        const motif = selectedMotifs[key] ?? event.motif ?? "celebration";
        const local = event.startsAt
          ? localEventTime(event.startsAt, invitation.timeZone)
          : "";
        return (
          <fieldset key={key} data-guest-panel="celebrations venue">
            <legend>
              {encore ? "Celebration" : "Ceremony"} {index + 1}
            </legend>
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
                  onChange={(change) => {
                    if (!encore) return;
                    const selected = eventMotifs.find(
                      (value) => value === change.target.value,
                    );
                    if (selected)
                      setSelectedMotifs((previous) => ({
                        ...previous,
                        [key]: selected,
                      }));
                  }}
                >
                  {eventMotifs.map((value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("-", " ")}
                    </option>
                  ))}
                </select>
                {encore && motif !== "none" && (
                  <span className="encore-motif-preview" aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={encoreIllustrations[motif]} alt="" />
                  </span>
                )}
              </label>
              <div
                className="ux-guest-field-group"
                data-venue-only={encore ? undefined : true}
              >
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
              </div>
              <div className="ux-guest-field-group" data-venue-only>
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
              Move {eventLabel} {index + 1} up
            </button>
            <button
              data-ceremony-only
              type="button"
              disabled={index === events.length - 1}
              onClick={() => move(index, 1)}
            >
              Move {eventLabel} {index + 1} down
            </button>
            {events.length > 1 && (
              <button
                data-ceremony-only
                type="button"
                onClick={() => remove(key)}
              >
                Remove {eventLabel} {index + 1}
              </button>
            )}
          </fieldset>
        );
      })}
      {!encore && events.length < MAX_EVENTS && (
        <button
          type="button"
          data-guest-panel="celebrations"
          onClick={addEvent}
        >
          Add ceremony
        </button>
      )}
      <div className="ux-guest-field-group">
        <label data-guest-panel="photos" className="swl-remove">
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
          const selected = livePhotos?.[slot] ?? photos[slot];
          const source = selected?.src ?? meta?.src;
          return (
            <fieldset
              key={slot}
              className="guest-photo-slot"
              data-guest-panel={namedPanel(
                encore ? "kalyani" : "scribbled-with-love",
                slot,
              )}
              data-preview-scene={
                slot === "cover"
                  ? encore
                    ? ".encore-lockets .inset-0"
                    : '[data-swl-scene="hero"]'
                  : slot.startsWith("childhood")
                    ? ".encore-lockets"
                    : ".swl-photo-" + slot
              }
            >
              <legend>
                {encore && slot === "cover"
                  ? "Couple locket"
                  : encore && slot === "gallerySunset"
                    ? "Gallery walk"
                    : photoLabels[index]}
              </legend>
              <div className="swl-editor-grid">
                <label>
                  Choose photograph
                  <PhotoPicker name={`${slot}-file`} limit={MAX_PHOTO_BYTES} />
                </label>
                {livePhotos?.[slot]?.src?.startsWith("blob:") && (
                  // eslint-disable-next-line @next/next/no-img-element -- Browser local preview
                  <img
                    className="guest-photo-thumb"
                    src={livePhotos[slot].src}
                    alt={photoLabels[index]}
                  />
                )}
                <div hidden={!livePhotos?.[slot] && !meta}>
                  <input
                    type="hidden"
                    name={`${slot}-alt`}
                    value={meta?.alt || photoLabels[index]}
                  />
                  <input
                    type="hidden"
                    name={`${slot}-caption`}
                    value={
                      meta && "caption" in meta ? (meta.caption ?? "") : ""
                    }
                  />
                  {(["x", "y", "zoom"] as const).map((axis) => (
                    <input
                      key={axis}
                      type="hidden"
                      name={`${slot}-${axis}`}
                      defaultValue={
                        100 *
                        (axis === "zoom"
                          ? (photos[slot]?.zoom ?? 1)
                          : (meta?.focalPosition?.[axis] ?? 0.5))
                      }
                    />
                  ))}
                  {source && (
                    <PhotoControls
                      src={source}
                      value={{
                        x:
                          selected?.focalPosition?.x ??
                          meta?.focalPosition?.x ??
                          0.5,
                        y:
                          selected?.focalPosition?.y ??
                          meta?.focalPosition?.y ??
                          0.5,
                        zoom: selected?.zoom ?? 1,
                      }}
                      onChange={({ x, y, zoom = 1 }) => {
                        const form = formRef.current;
                        if (!form) return;
                        for (const [axis, value] of Object.entries({
                          x,
                          y,
                          zoom,
                        })) {
                          const input = form.elements.namedItem(
                            slot + "-" + axis,
                          );
                          if (input instanceof HTMLInputElement)
                            input.value = String(value * 100);
                        }
                        const artwork = form.elements.namedItem("heroMode");
                        if (
                          slot === "cover" &&
                          artwork instanceof HTMLSelectElement
                        )
                          artwork.value = "photo";
                        showLive(form);
                      }}
                    />
                  )}
                  <label className="swl-remove">
                    <input type="checkbox" name={`${slot}-remove`} />
                    Remove this photograph
                  </label>
                </div>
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
