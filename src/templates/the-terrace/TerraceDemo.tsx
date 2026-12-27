"use client";

import { useLocalPhotos } from "@/components/studio/useLocalPhotos";
import { WeddingInput } from "@/components/studio/WeddingWindow";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import Link from "next/link";
import { GuestStudio } from "@/components/studio/GuestStudio";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { previewFields, validatePreview } from "@/lib/preview-invitation";
import { MAX_ORIGINAL_PHOTO_MB } from "@/lib/media/contract";

import { supportedMapLink } from "@/lib/venue-directions";
import { MAX_EVENTS, timeZoneSchema } from "@/lib/invitation-schema";

import type { Invitation } from "@/types/invitation";
import {
  TERRACE_GALLERY_SLOTS,
  TERRACE_NAME,
  TERRACE_PHOTO_LABELS,
} from "./content";
import { TerraceFields } from "./TerraceFields";
import { TerraceInvitation } from "./TerraceInvitation";

const photoFields = [
  "coverImage",
  "storyPortrait",
  ...TERRACE_GALLERY_SLOTS,
] as const;

export function TerraceDemo({
  sample,
  editHref,
  startEditing,
}: {
  sample: Invitation;
  editHref?: string;
  startEditing: boolean;
}) {
  const [invitation, setInvitation] = useState(sample);
  const [eventIds, setEventIds] = useState(() =>
    sample.events.map(({ id }) => id),
  );
  const [details, setDetails] = useState(sample.terrace);
  const {
    photos,
    applying,
    field: photoField,
    problem,
    localPhotos,
  } = useLocalPhotos<(typeof photoFields)[number]>();
  const [editing, setEditing] = useState(startEditing);

  const [error, setError] = useState("");
  const restoreFocus = useRef(false);
  const eventToFocus = useRef<string | null>(null);

  useEffect(() => {
    if (restoreFocus.current) {
      restoreFocus.current = false;
      document.getElementById("terrace-open-invitation")?.focus();
    }
  }, [editing]);
  useEffect(() => {
    if (eventToFocus.current) {
      document.getElementById(`terrace-event-${eventToFocus.current}`)?.focus();
      eventToFocus.current = null;
    }
  }, [eventIds]);

  function addEvent() {
    if (eventIds.length >= MAX_EVENTS) return;
    const id = crypto.randomUUID();
    eventToFocus.current = id;
    setEventIds([...eventIds, id]);
    setError("");
  }

  function removeEvent(id: string, index: number) {
    if (eventIds.length <= 1) return;
    eventToFocus.current = eventIds[index + 1] ?? eventIds[index - 1];
    setEventIds(eventIds.filter((key) => key !== id));
    const remaining = invitation.events.filter((e) => e.id !== id);
    if (remaining.length) setInvitation({ ...invitation, events: remaining });
    setError("");
  }

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (applying) return;

    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "").trim();
    const zone = timeZoneSchema.safeParse(read("timeZone"));
    if (!zone.success) {
      setError(zone.error.issues[0].message);
      return;
    }
    const edits = eventIds.map((id) => {
      const original = invitation.events.find((event) => event.id === id);
      const venueName = read(`venue-${id}`);
      const venueAddress = read(`address-${id}`);
      const mapsUrl = read(`map-${id}`);
      const originalVenue = original?.venue;
      const venueChanged =
        originalVenue &&
        (originalVenue.name !== venueName ||
          originalVenue.address !== venueAddress);
      return {
        id,
        original,
        title: read(`title-${id}`),
        description: read(`description-${id}`),
        date: read(`date-${id}`),
        time: read(`time-${id}`),
        venueName,
        venueAddress,
        mapsUrl:
          venueChanged && mapsUrl === originalVenue.mapsUrl ? "" : mapsUrl,
      };
    });
    const invalidMap = edits.find(
      ({ mapsUrl }) => mapsUrl && !supportedMapLink(mapsUrl),
    );
    if (invalidMap) {
      setError(`Enter a valid maps link for ${invalidMap.title}.`);
      return;
    }
    const next = validatePreview(
      {
        ...invitation,
        timeZone: zone.data,
        terrace: details,
        music: { enabled: data.has("openingMusic") },
        closingNote: read("closingNote"),
        events: edits.map(({ id, original, title, description }) => ({
          ...original,
          id,
          title,
          description,
          startsAt: original?.startsAt ?? "",
          venue: original?.venue ?? { name: "", address: "" },
        })),
      },
      {
        partnerOne: read("partnerOne"),
        partnerTwo: read("partnerTwo"),
        welcomeNote: read("welcomeNote"),
        events: edits,
      },
    );
    if (!next.invitation) {
      setError(Object.values(next.errors)[0]);
      return;
    }
    next.invitation.events.forEach((current, index) => {
      current.venue.mapsUrl = edits[index].mapsUrl || undefined;
    });

    setError("");
    setInvitation(next.invitation);
  }

  const fields = previewFields(invitation);
  const toggle = (
    <button
      type="button"
      aria-expanded={editing}
      aria-controls={editing ? "preview-editor" : undefined}
      disabled={applying}
      onClick={() => {
        if (editHref) {
          window.open(editHref, "_top");
          return;
        }
        setError("");
        setDetails(invitation.terrace);
        setEventIds(invitation.events.map(({ id }) => id));
        restoreFocus.current = true;
        setEditing(!editing);
      }}
    >
      {editing ? "Back to invitation" : "Personalize"}
    </button>
  );
  if (editing) {
    return (
      <GuestStudio
        templateKey="the-terrace"
        localPhotos={localPhotos}
        hasLocalPhotos={Object.keys(photos).length > 0}
        title={TERRACE_NAME}
        soundAvailable
        invitation={invitation}
        sections={[
          "couple",
          "content",
          "celebrations",
          "venue",
          "photos",
          "music",
        ]}
        close={() => {
          restoreFocus.current = true;
          setEditing(false);
        }}
        preview={(data) => (
          <TerraceInvitation
            invitation={data}
            publishedCover={photos.coverImage}
            publishedPhotos={photos}
          />
        )}
      >
        <form className="terrace-editor" onSubmit={apply}>
          <fieldset data-guest-panel="couple">
            <legend>Cover details</legend>
            <label>
              First partner’s name
              <input
                name="partnerOne"
                defaultValue={fields.partnerOne}
                maxLength={80}
                required
              />
            </label>
            <label>
              Second partner’s name
              <input
                name="partnerTwo"
                defaultValue={fields.partnerTwo}
                maxLength={80}
                required
              />
            </label>
            <label className="terrace-span">
              Wedding timezone
              <input
                name="timeZone"
                defaultValue={invitation.timeZone}
                maxLength={100}
                required
              />
            </label>
            <p className="terrace-span">
              The main ceremony sets the cover date and countdown.
            </p>
          </fieldset>
          <fieldset data-guest-panel="music">
            <legend>Playback preference</legend>
            <label className="terrace-span terrace-toggle">
              <input
                type="checkbox"
                name="openingMusic"
                defaultChecked={invitation.music?.enabled !== false}
              />
              Play music when the invitation opens
            </label>
          </fieldset>
          <div data-guest-panel="content">
            <TerraceFields details={details} onChange={setDetails} />
          </div>
          {eventIds.map((id, index) => {
            const savedIndex = invitation.events.findIndex(
              (event) => event.id === id,
            );
            const current = invitation.events[savedIndex];
            const event = fields.events[savedIndex];
            return (
              <fieldset
                key={id}
                disabled={applying}
                data-guest-panel="celebrations venue"
              >
                <legend>{current?.title ?? `Event ${index + 1}`}</legend>
                <label className="terrace-span" data-ceremony-only>
                  Event name
                  <input
                    id={`terrace-event-${id}`}
                    name={`title-${id}`}
                    defaultValue={current?.title}
                    placeholder="e.g. Mehendi"
                    maxLength={100}
                    required
                  />
                </label>
                <label data-ceremony-only>
                  Date
                  <WeddingInput
                    type="date"
                    name={`date-${id}`}
                    defaultValue={event?.date}
                    required
                  />
                </label>
                <label data-ceremony-only>
                  Local time
                  <input
                    type="time"
                    name={`time-${id}`}
                    defaultValue={event?.time}
                    required
                  />
                </label>
                <label data-venue-only>
                  Venue
                  <input
                    name={`venue-${id}`}
                    defaultValue={event?.venueName}
                    maxLength={120}
                    required
                  />
                </label>
                <label data-venue-only>
                  Address
                  <input
                    name={`address-${id}`}
                    defaultValue={event?.venueAddress}
                    maxLength={240}
                    required
                  />
                </label>
                <label className="terrace-span" data-venue-only>
                  Maps link (optional)
                  <input
                    type="url"
                    name={`map-${id}`}
                    defaultValue={current?.venue.mapsUrl}
                    maxLength={2048}
                  />
                </label>
                <label className="terrace-span" data-ceremony-only>
                  Description
                  <textarea
                    name={`description-${id}`}
                    defaultValue={current?.description}
                    maxLength={500}
                    rows={3}
                  />
                </label>
                {eventIds.length > 1 && (
                  <button
                    data-ceremony-only
                    type="button"
                    aria-label={`Remove event ${index + 1}`}
                    onClick={() => removeEvent(id, index)}
                  >
                    Remove event
                  </button>
                )}
              </fieldset>
            );
          })}
          <div
            className="terrace-event-actions"
            data-guest-panel="celebrations"
          >
            <button
              type="button"
              disabled={applying || eventIds.length >= MAX_EVENTS}
              onClick={addEvent}
            >
              Add event
            </button>
            <p>
              {eventIds.length} of {MAX_EVENTS} events
            </p>
          </div>
          <fieldset
            data-guest-panel="photos"
            aria-describedby="terrace-photo-guidelines"
          >
            <legend>Photos</legend>
            <p id="terrace-photo-guidelines" className="terrace-span">
              JPEG, PNG, or WebP. Up to {MAX_ORIGINAL_PHOTO_MB} MB per photo. A
              portrait cover with room above the couple works best.
            </p>
            {problem && <p role="alert">{problem}</p>}
            {photoFields.map((slot) =>
              photoField(slot, TERRACE_PHOTO_LABELS[slot]),
            )}
          </fieldset>
          <fieldset data-guest-panel="content">
            <legend>With Love &amp; Best Wishes</legend>
            <label>
              Couple’s message
              <textarea
                name="welcomeNote"
                defaultValue={fields.welcomeNote}
                maxLength={500}
                rows={4}
              />
            </label>
            <label>
              Family wishes and acknowledgements
              <textarea
                name="closingNote"
                defaultValue={invitation.closingNote}
                maxLength={500}
                rows={4}
              />
            </label>
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={applying}>
            {applying ? "Preparing photos…" : "Preview invitation"}
          </button>
        </form>
      </GuestStudio>
    );
  }

  return (
    <main className="terrace-demo">
      <DemoWatermark mode={invitation === sample ? "sample" : "personalized"} />
      <TerraceInvitation
        invitation={invitation}
        publishedCover={photos.coverImage}
        publishedPhotos={photos}
        previewActions={
          <div className="terrace-preview-actions">
            <Link href="/templates">All templates</Link>
            {toggle}
          </div>
        }
      />
    </main>
  );
}
