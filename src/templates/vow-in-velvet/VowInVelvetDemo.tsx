"use client";

import { useLocalPhotos } from "@/components/studio/useLocalPhotos";
import { WeddingInput } from "@/components/studio/WeddingWindow";
import Link from "next/link";
import { GuestStudio } from "@/components/studio/GuestStudio";
import { useRef, useState, type FormEvent } from "react";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { previewFields, validatePreview } from "@/lib/preview-invitation";
import { MAX_PHOTO_BYTES } from "@/lib/media/contract";
import { supportedMapLink } from "@/lib/venue-directions";
import type { Invitation } from "@/types/invitation";

import { VELVET_SLOTS } from "./content";
import { VowInVelvet } from "./VowInVelvet";

export function VowInVelvetDemo({
  sample,
  editHref,
  startEditing,
}: {
  sample: Invitation;
  editHref?: string;
  startEditing: boolean;
}) {
  const [invitation, setInvitation] = useState(sample);
  const {
    photos,
    applying,
    field: photoField,
    problem,
    localPhotos,
  } = useLocalPhotos<(typeof VELVET_SLOTS)[number]>(MAX_PHOTO_BYTES);
  const [editing, setEditing] = useState(startEditing);

  const [error, setError] = useState("");
  const toggle = useRef<HTMLButtonElement>(null);

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (applying) return;
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "").trim();
    const next = validatePreview(
      {
        ...invitation,
        weddingStory: {
          text: read("story"),
          partnerOne: read("familyOne"),
          partnerTwo: read("familyTwo"),
        },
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
        welcomeNote: fields.welcomeNote,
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
    setInvitation(next.invitation);
  }

  const fields = previewFields(invitation);
  if (editing) {
    return (
      <GuestStudio
        templateKey="vow-in-velvet"
        localPhotos={localPhotos}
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
          <VowInVelvet demoPhotos invitation={data} publishedPhotos={photos} />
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
                Time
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
              {invitation.events[index].motif === "reception" &&
                invitation.events.length > 1 && (
                  <button
                    type="button"
                    data-ceremony-only
                    onClick={() => {
                      setInvitation({
                        ...invitation,
                        events: invitation.events.filter((_, i) => i !== index),
                      });
                      setError("");
                    }}
                  >
                    Remove reception
                  </button>
                )}
            </fieldset>
          ))}
          {invitation.events.length === 1 && (
            <button
              data-guest-panel="celebrations"
              type="button"
              onClick={() =>
                setInvitation({
                  ...invitation,
                  events: [
                    ...invitation.events,
                    ...sample.events.filter((e) => e.motif === "reception"),
                  ],
                })
              }
            >
              Add reception
            </button>
          )}
          <fieldset data-guest-panel="photos">
            <legend>Photo strip and album</legend>
            {problem && <p role="alert">{problem}</p>}
            {VELVET_SLOTS.map((slot, index) =>
              photoField(
                slot,
                index < 3
                  ? "Photo " + (index + 1)
                  : index === 3
                    ? "First partner portrait"
                    : "Second partner portrait",
              ),
            )}
          </fieldset>
          <fieldset data-guest-panel="content">
            <legend>Our story</legend>
            <label>
              Our story
              <textarea
                name="story"
                defaultValue={invitation.weddingStory?.text}
                maxLength={600}
              />
            </label>
            <label>
              First partner’s family and address
              <textarea
                name="familyOne"
                defaultValue={invitation.weddingStory?.partnerOne}
                maxLength={160}
              />
            </label>
            <label>
              Second partner’s family and address
              <textarea
                name="familyTwo"
                defaultValue={invitation.weddingStory?.partnerTwo}
                maxLength={160}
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
            if (editHref) {
              window.open(editHref, "_top");
              return;
            }
            setError("");
            setEditing(!editing);
          }}
        >
          {editing ? "Close preview editor" : "Personalize"}
        </button>
      </nav>
      <VowInVelvet
        demoPhotos
        invitation={invitation}
        publishedPhotos={photos}
      />
    </main>
  );
}
