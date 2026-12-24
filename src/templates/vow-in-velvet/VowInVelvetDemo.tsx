"use client";

import { WeddingInput } from "@/components/studio/WeddingWindow";
import Link from "next/link";
import { GuestStudio } from "@/components/studio/GuestStudio";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { previewFields, validatePreview } from "@/lib/preview-invitation";
import {
  IMAGE_TYPES,
  MAX_PHOTO_BYTES,
  matchesPhotoSignature,
  uploadRequestSchema,
} from "@/lib/media/contract";
import { supportedMapLink } from "@/lib/venue-directions";
import type { Invitation } from "@/types/invitation";
import type { PublishedScrapbookPhotos } from "@/templates/types";
import { PHOTOBOOTH_SLOTS } from "./content";
import { VowInVelvet } from "./VowInVelvet";

export function VowInVelvetDemo({
  sample,
  startEditing,
}: {
  sample: Invitation;
  startEditing: boolean;
}) {
  const [invitation, setInvitation] = useState(sample);
  const [photos, setPhotos] = useState<PublishedScrapbookPhotos>({});
  const [editing, setEditing] = useState(startEditing);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const toggle = useRef<HTMLButtonElement>(null);
  const urls = useRef(new Map<string, string>());
  useEffect(() => {
    const current = urls.current;
    return () => {
      for (const url of current.values()) URL.revokeObjectURL(url);
      current.clear();
    };
  }, []);

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (applying) return;
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "").trim();
    const next = validatePreview(
      {
        ...invitation,
        closingNote: read("closingNote"),
        events: invitation.events.map((current, index) => ({
          ...current,
          venue: {
            ...current.venue,
            mapsUrl: read(`map-${index}`) || undefined,
          },
        })),
      },
      {
        partnerOne: read("partnerOne"),
        partnerTwo: read("partnerTwo"),
        welcomeNote: read("welcomeNote"),
        events: invitation.events.map((_, index) => ({
          date: read(`date-${index}`),
          time: read(`time-${index}`),
          venueName: read(`venue-${index}`),
          venueAddress: read(`address-${index}`),
        })),
      },
    );
    if (!next.invitation) {
      setError(Object.values(next.errors)[0]);
      return;
    }
    for (const [index, current] of next.invitation.events.entries()) {
      const url = read(`map-${index}`);
      if (url && !supportedMapLink(url)) {
        setError(`Enter a valid maps link for ${current.title}.`);
        return;
      }
      current.venue.mapsUrl = url || undefined;
    }
    setError("");
    setApplying(true);
    const nextPhotos = { ...photos };
    const uploads = PHOTOBOOTH_SLOTS.map((slot) => ({
      slot,
      file: data.get(slot),
    })).filter(
      (
        upload,
      ): upload is { slot: (typeof PHOTOBOOTH_SLOTS)[number]; file: File } =>
        upload.file instanceof File && upload.file.size > 0,
    );
    try {
      for (const { file } of uploads) {
        const upload = uploadRequestSchema.safeParse({
          type: file.type,
          bytes: file.size,
        });
        if (
          !upload.success ||
          !matchesPhotoSignature(
            new Uint8Array(await file.slice(0, 12).arrayBuffer()),
            upload.data.type,
          )
        ) {
          setError("Choose JPEG, PNG, or WebP photos up to 5 MB each.");
          return;
        }
      }
      for (const { slot, file } of uploads) {
        const previous = urls.current.get(slot);
        if (previous) URL.revokeObjectURL(previous);
        const src = URL.createObjectURL(file);
        urls.current.set(slot, src);
        nextPhotos[slot] = {
          src,
          alt: `Couple photograph ${PHOTOBOOTH_SLOTS.indexOf(slot) + 1}`,
        };
      }
      setInvitation(next.invitation);
      setPhotos(nextPhotos);
    } catch {
      setError("A photo could not be opened. Choose it again.");
    } finally {
      setApplying(false);
    }
  }

  const fields = previewFields(invitation);
  if (editing) {
    return (
      <GuestStudio
        templateKey="vow-in-velvet"
        hasLocalPhotos={Object.keys(photos).length > 0}
        title="Vow in Velvet"
        soundAvailable
        invitation={invitation}
        sections={["couple", "content", "celebrations", "venue", "photos"]}
        close={() => {
          setEditing(false);
          requestAnimationFrame(() => toggle.current?.focus());
        }}
        preview={(data) => (
          <VowInVelvet invitation={data} publishedPhotos={photos} />
        )}
      >
        <form className="bp-editor" onSubmit={apply}>
          <fieldset data-guest-panel="couple">
            <legend>Couple</legend>
            <label>
              First partner’s name
              <input
                name="partnerOne"
                defaultValue={fields.partnerOne}
                required
              />
            </label>
            <label>
              Second partner’s name
              <input
                name="partnerTwo"
                defaultValue={fields.partnerTwo}
                required
              />
            </label>
          </fieldset>
          {fields.events.map((event, index) => (
            <fieldset
              key={invitation.events[index].id}
              data-guest-panel="celebrations venue"
            >
              <legend>{invitation.events[index].title}</legend>
              <label data-ceremony-only>
                Date
                <WeddingInput
                  type="date"
                  name={`date-${index}`}
                  defaultValue={event.date}
                  required
                />
              </label>
              <label data-ceremony-only>
                Time ({invitation.timeZone})
                <input
                  type="time"
                  name={`time-${index}`}
                  defaultValue={event.time}
                  required
                />
              </label>
              <label data-venue-only>
                Venue
                <input
                  name={`venue-${index}`}
                  defaultValue={event.venueName}
                  required
                />
              </label>
              <label data-venue-only>
                Address
                <input
                  name={`address-${index}`}
                  defaultValue={event.venueAddress}
                  required
                />
              </label>
              <label data-venue-only>
                Maps link (optional)
                <input
                  type="url"
                  name={`map-${index}`}
                  defaultValue={invitation.events[index].venue.mapsUrl}
                />
              </label>
            </fieldset>
          ))}
          <fieldset
            data-guest-panel="photos"
            aria-describedby="bp-photo-guidelines"
          >
            <legend>Photo strip and album</legend>
            <p id="bp-photo-guidelines">
              JPEG, PNG, or WebP. Up to {MAX_PHOTO_BYTES / 1024 ** 2} MB per
              photo.
            </p>
            {PHOTOBOOTH_SLOTS.map((slot, index) => (
              <label key={slot}>
                Photo {index + 1}
                <input type="file" name={slot} accept={IMAGE_TYPES.join(",")} />
              </label>
            ))}
          </fieldset>
          <fieldset data-guest-panel="content">
            <legend>With Love</legend>
            <label>
              Couple’s message
              <textarea
                name="welcomeNote"
                defaultValue={fields.welcomeNote}
                maxLength={500}
              />
            </label>
            <label>
              Family wishes
              <textarea
                name="closingNote"
                defaultValue={invitation.closingNote}
                maxLength={500}
              />
            </label>
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={applying}>
            {applying ? "Checking photos…" : "Apply to preview"}
          </button>
        </form>
      </GuestStudio>
    );
  }

  return (
    <main className="bp-demo">
      <DemoWatermark mode={invitation === sample ? "sample" : "personalized"} />
      <nav className="bp-demo-nav" aria-label="Vow in Velvet preview">
        <Link href="/templates">All templates</Link>
        <button
          type="button"
          ref={toggle}
          aria-expanded={editing}
          aria-controls={editing ? "preview-editor" : undefined}
          disabled={applying}
          onClick={() => {
            setError("");
            setEditing(!editing);
          }}
        >
          {editing ? "Close preview editor" : "Personalize"}
        </button>
      </nav>
      <VowInVelvet invitation={invitation} publishedPhotos={photos} />
    </main>
  );
}
