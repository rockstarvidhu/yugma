"use client";
import { PhotoControls } from "@/components/studio/PhotoControls";
import { LongWay } from "@/templates/the-long-way/LongWay";
import { longWaySample } from "@/templates/the-long-way/sample";
import { WeddingGazette } from "@/templates/wedding-gazette/WeddingGazette";
import {
  gazetteDemo,
  gazettePhotos,
} from "@/templates/wedding-gazette/content";
import { useRouter } from "next/navigation";
import { useState, useDeferredValue, useEffect } from "react";
import { GuestStudio } from "@/components/studio/GuestStudio";
import { StudioField } from "@/components/studio/StudioField";
import { StudioEventFields } from "@/components/studio/StudioEventFields";
import {
  invitationSchema,
  MAX_EVENTS,
  type Invitation,
  type InvitationDraft,
  type InvitationImage,
} from "@/lib/invitation-schema";
import { readEditorSnapshot, type DateFields } from "@/lib/studio/draft-fields";
import { localEventTime } from "@/lib/preview-invitation";
import {
  IMAGE_TYPES,
  imageTypeSchema,
  MAX_ORIGINAL_PHOTO_MB,
} from "@/lib/media/contract";
import { riverMotifLabels } from "@/templates/mazha/content";
import { MazhaInvitation } from "@/templates/mazha/MazhaInvitation";
import { mazhaSample, mazhaSamplePhotos } from "@/templates/mazha/sample";
import { NoorInvitation } from "@/templates/noor/NoorInvitation";
import { noorSample, noorDemoPhotos } from "@/templates/noor/sample";
import { AllOfUs, albumPhotos } from "@/templates/all-of-us/AllOfUs";
import { albumDemo } from "@/templates/all-of-us/content";
import {
  ContactSheet,
  sheetPhotos,
} from "@/templates/contact-sheet/ContactSheet";
import { sheetDemo } from "@/templates/contact-sheet/content";
import {
  WeddingIssue,
  demoPhotos,
} from "@/templates/wedding-issue/WeddingIssue";
import { issueDemo } from "@/templates/wedding-issue/content";
import {
  UnderTheSameSky,
  skyPhotos,
} from "@/templates/under-the-same-sky/UnderTheSameSky";
import { skyDemo } from "@/templates/under-the-same-sky/content";
import { AfterHours, hoursPhotos } from "@/templates/after-hours/AfterHours";
import { hoursDemo } from "@/templates/after-hours/content";

const samples: Record<string, Invitation> = {
  "the-long-way": longWaySample,
  "wedding-gazette": gazetteDemo,
  mazha: mazhaSample,
  noor: noorSample,
  "after-hours": hoursDemo,
  "all-of-us": albumDemo,
  "contact-sheet": sheetDemo,
  "wedding-issue": issueDemo,
  "under-the-same-sky": skyDemo,
};
function renderInvitation(
  slug: string,
  invitation: Invitation,
  photos: InvitationImage[],
) {
  const props = { invitation, demo: true };
  const local = photos.length ? photos : undefined;
  switch (slug) {
    case "the-long-way":
      return <LongWay invitation={invitation} publishedCover={local?.[0]} />;
    case "wedding-gazette":
      return (
        <WeddingGazette
          invitation={invitation}
          demo
          publishedGallery={local ?? gazettePhotos}
        />
      );
    case "noor":
      return (
        <NoorInvitation
          invitation={invitation}
          demoPhotos={local ?? noorDemoPhotos}
        />
      );
    case "mazha":
      return (
        <MazhaInvitation
          invitation={invitation}
          demoPhotos={local ?? mazhaSamplePhotos}
        />
      );
    case "all-of-us": {
      const album = albumPhotos(props);
      [album[0], album[4]] = [album[4], album[0]];
      return (
        <AllOfUs invitation={invitation} publishedGallery={local ?? album} />
      );
    }
    case "contact-sheet": {
      const sheet = sheetPhotos(props);
      [sheet[0], sheet[4]] = [sheet[4], sheet[0]];
      return (
        <ContactSheet
          invitation={invitation}
          publishedGallery={local ?? sheet}
        />
      );
    }
    case "wedding-issue":
      return (
        <WeddingIssue
          invitation={invitation}
          publishedGallery={local ?? demoPhotos}
        />
      );
    case "under-the-same-sky": {
      const [cover, venue] = skyPhotos(props);
      return (
        <UnderTheSameSky
          invitation={invitation}
          publishedCover={photos[0] ?? cover}
          publishedGallery={local ? photos.slice(1) : venue ? [venue] : []}
        />
      );
    }
    case "after-hours": {
      const p = hoursPhotos(props);
      return (
        <AfterHours
          invitation={invitation}
          publishedCover={photos[0] ?? p.cover}
          publishedGallery={
            local
              ? photos.slice(1)
              : [p.letter, p.closing, p.evening, p.attire, ...p.events].filter(
                  (v): v is InvitationImage => !!v,
                )
          }
        />
      );
    }
  }
}

export function SampleEditor({ slug, title }: { slug: string; title: string }) {
  const sample = samples[slug];
  const router = useRouter();
  const [draft, setDraft] = useState<InvitationDraft>(sample);
  const [dates, setDates] = useState<DateFields>({});
  const [ends, setEnds] = useState<DateFields>({});
  const [pins, setPins] = useState<DateFields>({});
  const [originals, setPhotos] = useState<InvitationImage[]>([]);
  const [crops, setCrops] = useState<
    Record<string, InvitationImage["focalPosition"]>
  >({});
  const photos = originals.map((photo) => ({
    ...photo,
    focalPosition: crops[photo.src],
  }));
  const [photoError, setPhotoError] = useState("");
  const limit =
    slug === "the-long-way"
      ? 1
      : slug === "wedding-gazette"
        ? 7
        : slug === "under-the-same-sky"
          ? 2
          : slug === "mazha"
            ? 3
            : slug === "noor"
              ? 2
              : slug === "after-hours"
                ? 9
                : slug === "all-of-us"
                  ? 18
                  : 20;
  useEffect(
    () => () => originals.forEach((photo) => URL.revokeObjectURL(photo.src)),
    [originals],
  );
  function reset() {
    setDraft(sample);
    setDates({});
    setEnds({});
    setPins({});
    setPhotos([]);
    setPhotoError("");
  }
  const { snapshot, issues } = readEditorSnapshot(draft, dates, ends, pins);
  const parsed = invitationSchema.safeParse(snapshot);
  const errors: Record<string, string> = Object.fromEntries(
    issues?.map((i) => [i.path, i.message]) ??
      parsed.error?.issues.map((i) => [i.path.join("."), i.message]) ??
      [],
  );
  const invitation = useDeferredValue(parsed.data ?? sample);
  const events = draft.events ?? [];
  const local = (iso?: string) =>
    iso ? localEventTime(iso, sample.timeZone) : "";
  const update = (patch: InvitationDraft) =>
    setDraft((current) => ({ ...current, ...patch }));
  return (
    <GuestStudio
      templateKey={slug}
      localPhotos={photos}
      hasLocalPhotos={photos.length > 0}
      title={title}
      invitation={invitation}
      initialSection="couple"
      sections={
        slug === "the-long-way"
          ? ["couple", "celebrations", "venue", "photos"]
          : ["couple", "content", "celebrations", "venue", "photos"]
      }
      reset={reset}
      close={() => router.push("/demo/" + slug)}
      preview={(data) => renderInvitation(slug, data, photos)}
    >
      <div data-guest-panel="couple">
        {(["partnerOne", "partnerTwo"] as const).map((key, i) => (
          <StudioField
            key={key}
            path={"couple." + key}
            label={i ? "Second partner" : "First partner"}
            value={draft.couple?.[key]}
            issues={errors}
            onChange={(value) =>
              update({ couple: { ...draft.couple, [key]: value } })
            }
          />
        ))}
        {slug === "noor" &&
          (["partnerOneArabic", "partnerTwoArabic"] as const).map((key, i) => (
            <StudioField
              key={key}
              path={"noor." + key}
              label={(i ? "Second" : "First") + " partner in Arabic"}
              value={draft.noor?.[key]}
              issues={errors}
              onChange={(value) =>
                update({ noor: { ...draft.noor, [key]: value } })
              }
            />
          ))}
      </div>
      {slug !== "the-long-way" && (
        <div data-guest-panel="content">
          <StudioField
            path="welcomeNote"
            label={
              slug === "wedding-gazette"
                ? "Love story (headline, story and quote on separate lines)"
                : "Welcome note"
            }
            multiline
            value={draft.welcomeNote}
            issues={errors}
            onChange={(welcomeNote) =>
              update({ welcomeNote: welcomeNote || undefined })
            }
          />
          {slug === "wedding-gazette" && (
            <>
              <StudioField
                path="closingNote"
                label="Closing message"
                multiline
                issues={errors}
                value={draft.closingNote}
                onChange={(v) => update({ closingNote: v || undefined })}
              />
              <label>
                <input
                  type="checkbox"
                  checked={!!draft.rsvp?.enabled}
                  onChange={(e) =>
                    update({ rsvp: { enabled: e.target.checked } })
                  }
                />{" "}
                Show RSVP rehearsal
              </label>
            </>
          )}
          {(slug === "wedding-gazette" || slug === "after-hours") && (
            <label>
              <input
                type="checkbox"
                checked={draft.showCountdown !== false}
                onChange={(e) => update({ showCountdown: e.target.checked })}
              />{" "}
              Show countdown
            </label>
          )}
        </div>
      )}
      <div data-guest-panel="celebrations venue">
        <p>Times use {sample.timeZone}.</p>
        {events.map((event, index) => (
          <StudioEventFields
            key={event.id}
            event={event}
            index={index}
            issues={errors}
            disabled={false}
            arabicTitleEnabled={slug === "noor"}
            localDate={dates[event.id] ?? local(event.startsAt)}
            updateDate={(value) => setDates({ ...dates, [event.id]: value })}
            details={{
              motifLabels: slug === "mazha" ? riverMotifLabels : undefined,
              localEnd: ends[event.id] ?? local(event.endsAt),
              updateEnd: (v) => setEnds({ ...ends, [event.id]: v }),
              coordinateInput: pins[event.id] ?? "",
              updateCoordinates: (v) => setPins({ ...pins, [event.id]: v }),
            }}
            update={(patch) =>
              update({
                events: events.map((e) =>
                  e === event ? { ...event, ...patch } : e,
                ),
              })
            }
            remove={() => update({ events: events.filter((e) => e !== event) })}
          />
        ))}
        {events.length < MAX_EVENTS && (
          <button
            type="button"
            data-ceremony-only
            className="yv4-button"
            onClick={() =>
              update({ events: [...events, { id: crypto.randomUUID() }] })
            }
          >
            Add ceremony
          </button>
        )}
      </div>
      <div data-guest-panel="photos">
        <label>
          {limit === 1 ? "Choose a photo" : "Choose up to " + limit + " photos"}
          <input
            type="file"
            multiple={limit > 1}
            accept={IMAGE_TYPES.join(",")}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (!files.length) return;
              if (
                files.length > limit ||
                files.some(
                  (f) =>
                    !imageTypeSchema.safeParse(f.type).success ||
                    f.size > MAX_ORIGINAL_PHOTO_MB * 1024 * 1024,
                )
              ) {
                setPhotoError(
                  "Choose up to " +
                    limit +
                    " JPEG, PNG or WebP photos, at most " +
                    MAX_ORIGINAL_PHOTO_MB +
                    " MB each.",
                );
                return;
              }
              setPhotoError("");
              setPhotos(
                files.map((file, i) => ({
                  src: URL.createObjectURL(file),
                  alt: "Preview photo " + (i + 1),
                })),
              );
            }}
          />
        </label>
        {photos.map((photo, i) => (
          <fieldset key={photo.src}>
            <legend>Photo {i + 1}</legend>
            <PhotoControls
              src={photo.src}
              value={photo.focalPosition}
              onChange={(value) =>
                setCrops((old) => ({ ...old, [photo.src]: value }))
              }
            />
          </fieldset>
        ))}
        {photoError && <p role="alert">{photoError}</p>}
        {photos.length > 0 && (
          <button
            type="button"
            className="yv4-button"
            onClick={() => {
              setPhotos([]);
              setPhotoError("");
            }}
          >
            Restore sample photos
          </button>
        )}
      </div>
      {!parsed.success && (
        <p role="alert">
          Complete the highlighted fields to update the preview.{" "}
          {Object.values(errors)[0]}
        </p>
      )}
    </GuestStudio>
  );
}
