"use client";

import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GuestStudio } from "@/components/studio/GuestStudio";
import type { Invitation } from "@/lib/invitation-schema";
import { PhotoPicker } from "@/components/studio/PhotoPicker";
import { PhotoControls } from "@/components/studio/PhotoControls";
import { useGuestAlbum } from "@/components/studio/GuestAlbum";
import type { FocalPosition } from "@/lib/invitation-schema";
import { BAPTISM_ALBUM_LIMIT } from "./content";
import { preparePhotoPreview } from "@/lib/media/prepare-photo";
import { localEventTime, resolveEventStart } from "@/lib/preview-invitation";
import { Baptism } from "./Baptism";
import { BAPTISM_NAME, baptismSoundtrack } from "./content";

const ceremony = {
  id: "baptism",
  title: "Holy Baptism",
  startsAt: "2027-01-04T18:30:00+05:30",
  venue: {
    name: "St. Mary's Basilica",
    address: "Ernakulam, Kochi, Kerala",
  },
};
const sample = {
  babyName: "Grace Loraine",
  baptismChild: "daughter",
  couple: { partnerOne: "Geo", partnerTwo: "Elizabeth" },
  timeZone: "Asia/Kolkata",
  events: [ceremony],
} satisfies Invitation;
const sampleDate = localEventTime(ceremony.startsAt, sample.timeZone);

export function BaptismDemo() {
  return (
    <>
      <DemoWatermark />
      <Baptism
        sample
        invitation={sample}
        gestureSoundtrack={baptismSoundtrack.src}
      />
    </>
  );
}

export function BaptismPreviewEditor() {
  const router = useRouter();
  const [invitation, setInvitation] = useState<Invitation>(sample);
  const [date, setDate] = useState(sampleDate);
  const album = useGuestAlbum(
    Array.from(
      { length: BAPTISM_ALBUM_LIMIT },
      (_, i) => "Family photo " + (i + 1),
    ),
  );
  const [photo, setPhoto] = useState<{
    src: string;
    name: string;
    focalPosition?: FocalPosition;
  }>();
  const [photoError, setPhotoError] = useState("");
  const [previewRevision, setPreviewRevision] = useState(0);
  const photoTask = useRef<AbortController | null>(null);
  const time = resolveEventStart(date, sample.timeZone, ceremony.startsAt);

  useEffect(() => () => photoTask.current?.abort(), []);
  useEffect(() => {
    if (photo) return () => URL.revokeObjectURL(photo.src);
  }, [photo]);

  async function choosePhoto(file: File) {
    photoTask.current?.abort();
    const task = new AbortController();
    photoTask.current = task;
    setPhotoError("");
    try {
      const { src } = await preparePhotoPreview(file, task.signal);
      if (task.signal.aborted) URL.revokeObjectURL(src);
      else setPhoto({ src, name: file.name });
    } catch (error) {
      if (!task.signal.aborted) {
        setPhotoError(
          error instanceof Error ? error.message : "Couldn't open the photo.",
        );
      }
    }
  }

  function clearPhoto() {
    photoTask.current?.abort();
    setPhoto(undefined);
    setPhotoError("");
  }

  function updateVenue(field: "name" | "address", value: string) {
    setInvitation((previous) => {
      const event = previous.events[0];
      return {
        ...previous,
        events: [{ ...event, venue: { ...event.venue, [field]: value } }],
      };
    });
  }

  const event = invitation.events[0];
  return (
    <GuestStudio
      templateKey="baptism"
      hasLocalPhotos={!!photo || album.images.length > 0}
      localPhotos={[
        photo && { ...photo, alt: "Baby portrait" },
        ...album.focused,
      ]}
      title={BAPTISM_NAME}
      invitation={invitation}
      sections={["content", "celebrations", "photos"]}
      initialSection="content"
      close={() => router.replace("/demo/baptism")}
      soundAvailable
      reset={() => {
        setInvitation(sample);
        setDate(sampleDate);
        clearPhoto();
        album.clear();
        setPreviewRevision((revision) => revision + 1);
      }}
      preview={(data) => (
        <Baptism
          key={previewRevision}
          sample
          embedded
          previewSound
          invitation={data}
          gestureSoundtrack={baptismSoundtrack.src}
          publishedCover={photo && { ...photo, alt: "Baby portrait" }}
          publishedGallery={album.images.length ? album.images : undefined}
        />
      )}
    >
      <fieldset data-guest-panel="content">
        <label>
          Baby’s name
          <input
            value={invitation.babyName ?? ""}
            maxLength={80}
            onChange={(e) =>
              setInvitation({ ...invitation, babyName: e.target.value })
            }
          />
        </label>
        <label>
          Son or daughter
          <select
            value={invitation.baptismChild}
            onChange={(e) =>
              setInvitation({
                ...invitation,
                baptismChild: e.target.value === "son" ? "son" : "daughter",
              })
            }
          >
            <option value="daughter">Daughter</option>
            <option value="son">Son</option>
          </select>
        </label>
        {(["partnerOne", "partnerTwo"] as const).map((key, index) => (
          <label key={key}>
            {index === 0 ? "First parent’s name" : "Second parent’s name"}
            <input
              value={invitation.couple[key]}
              maxLength={80}
              onChange={(e) =>
                setInvitation({
                  ...invitation,
                  couple: { ...invitation.couple, [key]: e.target.value },
                })
              }
            />
          </label>
        ))}
      </fieldset>
      <fieldset data-guest-panel="celebrations">
        <label>
          Ceremony date and time (IST)
          <input
            type="datetime-local"
            value={date}
            aria-invalid={"error" in time}
            onChange={(e) => {
              const value = e.target.value;
              setDate(value);
              const result = resolveEventStart(
                value,
                sample.timeZone,
                event.startsAt,
              );
              if ("startsAt" in result)
                setInvitation({
                  ...invitation,
                  events: [{ ...event, startsAt: result.startsAt }],
                });
            }}
          />
        </label>
        {"error" in time && <p role="alert">{time.error}</p>}
        <label>
          Venue name
          <input
            value={event.venue.name}
            maxLength={160}
            onChange={(e) => updateVenue("name", e.target.value)}
          />
        </label>
        <label>
          Venue address
          <input
            value={event.venue.address}
            maxLength={360}
            onChange={(e) => updateVenue("address", e.target.value)}
          />
        </label>
      </fieldset>
      <fieldset data-guest-panel="photos">{album.controls}</fieldset>
      <fieldset
        className="guest-photo-slot"
        data-guest-panel="content"
        data-photo-src={photo?.src}
      >
        <label>
          Baby photo
          <PhotoPicker
            aria-label="Baby photo"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              if (file) void choosePhoto(file);
            }}
          />
        </label>
        {photoError && <p role="alert">{photoError}</p>}
        {photo && (
          <>
            <p role="status">{photo.name}</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- Local image preview */}
            <img
              className="guest-photo-thumb"
              alt="Selected baby photo"
              src={photo.src}
            />
            <PhotoControls
              src={photo.src}
              value={photo.focalPosition}
              onChange={(focalPosition) =>
                setPhoto({ ...photo, focalPosition })
              }
            />
            <button type="button" className="yv4-button" onClick={clearPhoto}>
              Use sample photo
            </button>
          </>
        )}
      </fieldset>
    </GuestStudio>
  );
}
