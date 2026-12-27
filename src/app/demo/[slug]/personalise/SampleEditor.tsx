"use client";
import { guestTracks } from "@/templates/guest-tracks";
import { useGuestAlbum, photoTitles } from "@/components/studio/GuestAlbum";
import { LongWay } from "@/templates/the-long-way/LongWay";
import { longWaySample } from "@/templates/the-long-way/sample";
import { WeddingGazette } from "@/templates/wedding-gazette/WeddingGazette";
import {
  gazetteDemo,
  gazettePhotos,
} from "@/templates/wedding-gazette/content";
import { useRouter } from "next/navigation";
import { useState, useDeferredValue } from "react";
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
  album: ReturnType<typeof useGuestAlbum>,
) {
  const props = { invitation, demo: true };
  const photos = album.images;
  const at = (n: number) => album.slots[n]?.image;
  const local = photos.length ? photos : undefined;
  function fill(defaults: InvitationImage[]) {
    const last = Math.max(-1, ...Object.keys(album.slots).map(Number));
    return local
      ? Array.from(
          { length: last + 1 },
          (_, i) => at(i) ?? defaults[i % defaults.length] ?? photos[0],
        )
      : defaults;
  }
  switch (slug) {
    case "the-long-way":
      return (
        <LongWay
          invitation={invitation}
          publishedCover={at(0)}
          publishedGallery={[at(1), at(2)].filter(
            (p): p is InvitationImage => !!p,
          )}
        />
      );
    case "wedding-gazette":
      return (
        <WeddingGazette
          invitation={invitation}
          demo
          publishedGallery={fill(gazettePhotos)}
        />
      );
    case "noor":
      return (
        <NoorInvitation
          invitation={invitation}
          publishedCover={at(4)}
          publishedGallery={
            local ? [0, 1, 2, 3].flatMap((i) => at(i) ?? []) : undefined
          }
          demoPhotos={local ? undefined : noorDemoPhotos}
        />
      );
    case "mazha":
      return (
        <MazhaInvitation
          invitation={invitation}
          demoPhotos={fill(mazhaSamplePhotos)}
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
        <ContactSheet invitation={invitation} publishedGallery={fill(sheet)} />
      );
    }
    case "wedding-issue":
      return (
        <WeddingIssue
          invitation={invitation}
          publishedGallery={fill(demoPhotos)}
        />
      );
    case "under-the-same-sky": {
      const [cover, venue] = skyPhotos(props);
      return (
        <UnderTheSameSky
          invitation={invitation}
          publishedCover={at(0) ?? cover}
          publishedGallery={
            at(1) ? [album.slots[1].image] : venue ? [venue] : []
          }
        />
      );
    }
    case "after-hours": {
      const p = hoursPhotos(props);
      return (
        <AfterHours
          gestureSoundtrack={guestTracks["after-hours"]}
          invitation={invitation}
          publishedCover={at(0) ?? p.cover}
          publishedGallery={[
            p.letter,
            p.closing,
            p.evening,
            p.attire,
            ...p.events,
          ].map((fallback, i) => at(i + 1) ?? fallback ?? p.cover)}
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
  const album = useGuestAlbum(
    photoTitles(
      slug,
      draft.events?.map((e) => e.title || "Event"),
    ),
  );
  function reset() {
    setDraft(sample);
    setDates({});
    setEnds({});
    setPins({});
    album.clear();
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
      soundInitiallyEnabled={Object.hasOwn(guestTracks, slug)}
      templateKey={slug}
      localPhotos={album.focused}
      hasLocalPhotos={album.images.length > 0}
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
      preview={(data) => renderInvitation(slug, data, album)}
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
      <div data-guest-panel="photos">{album.controls}</div>
      {!parsed.success && (
        <p role="alert">
          Complete the highlighted fields to update the preview.{" "}
          {Object.values(errors)[0]}
        </p>
      )}
    </GuestStudio>
  );
}
