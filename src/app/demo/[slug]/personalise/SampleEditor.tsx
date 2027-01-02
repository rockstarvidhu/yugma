"use client";
import { guestTracks } from "@/templates/guest-tracks";
import { photoPlan, movePhotos } from "@/components/studio/photo-layout";
import { useGuestAlbum } from "@/components/studio/GuestAlbum";
import { StoryFields } from "@/components/studio/StoryFields";
import { LongWay } from "@/templates/the-long-way/LongWay";
import { longWaySample } from "@/templates/the-long-way/sample";
import { WeddingGazette } from "@/templates/wedding-gazette/WeddingGazette";
import {
  gazetteDemo,
  gazettePhotos,
} from "@/templates/wedding-gazette/content";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { useState, useDeferredValue, useEffect } from "react";
import { GuestStudio } from "@/components/studio/GuestStudio";
import { StudioField } from "@/components/studio/StudioField";
import { StudioEventFields } from "@/components/studio/StudioEventFields";
import {
  invitationDraftSchema,
  invitationSchema,
  MAX_EVENTS,
  type Invitation,
  type InvitationDraft,
  type InvitationImage,
} from "@/lib/invitation-schema";
import { readEditorSnapshot, type DateFields } from "@/lib/studio/draft-fields";
import { localEventTime } from "@/lib/preview-invitation";
import { longWayMotifs } from "@/templates/the-long-way/motifs";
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
  "wedding-gazette": { ...gazetteDemo, weddingStory: undefined },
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
    const last = Math.max(
      defaults.length - 1,
      ...Object.keys(album.slots)
        .map(Number)
        .filter((i) => i < 20),
    );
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
            local ? fill(noorDemoPhotos).slice(0, 4) : undefined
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
      const album = albumPhotos(props).filter((p): p is InvitationImage => !!p);
      [album[0], album[4]] = [album[4], album[0]];
      return (
        <AllOfUs
          rehearseRsvp
          invitation={invitation}
          publishedGallery={fill(album)}
        />
      );
    }
    case "contact-sheet": {
      const sheet = sheetPhotos(props);
      [sheet[0], sheet[4]] = [sheet[4], sheet[0]];
      return (
        <ContactSheet
          rehearseRsvp
          invitation={invitation}
          publishedGallery={fill(sheet)}
        />
      );
    }
    case "wedding-issue":
      return (
        <WeddingIssue
          rehearseRsvp
          invitation={invitation}
          publishedGallery={fill(demoPhotos)}
          publishedPhotos={{ issueVenue: at(20) }}
        />
      );
    case "under-the-same-sky": {
      const [cover, venue] = skyPhotos(props);
      return (
        <UnderTheSameSky
          rehearseRsvp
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
          rehearseRsvp
          gestureSoundtrack={guestTracks["after-hours"]}
          invitation={invitation}
          publishedCover={at(0) ?? p.cover}
          publishedGallery={[p.letter, p.closing, ...p.events].map(
            (fallback, i) => {
              const position = i < 2 ? i : i + 2;
              return { ...(at(position + 1) ?? fallback ?? p.cover), position };
            },
          )}
        />
      );
    }
  }
}

function ceremonyTime(value: string) {
  const date = new Date(value + "Z");
  if (!value || Number.isNaN(date.getTime())) return "Choose a date";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  });
}
const dateMap = z.record(z.string(), z.string());
const session = z.object({
  draft: invitationDraftSchema,
  dates: dateMap,
  ends: dateMap,
  pins: dateMap,
});
export function SampleEditor({ slug, title }: { slug: string; title: string }) {
  const sample = samples[slug];
  const router = useRouter();
  const [draft, setDraft] = useState<InvitationDraft>(sample);
  const [dates, setDates] = useState<DateFields>({});
  const [ends, setEnds] = useState<DateFields>({});
  const [pins, setPins] = useState<DateFields>({});
  const storageKey = "yugma:editor:v1:" + slug;
  const [newEvent, setNewEvent] = useState<string>();
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState(
    "Text saves in this tab. Photos stay on this page.",
  );
  const [lastValid, setLastValid] = useState(sample);
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const saved = sessionStorage.getItem(storageKey);
        if (saved) {
          const state = session.parse(JSON.parse(saved));
          setDraft(state.draft);
          setDates(state.dates);
          setEnds(state.ends);
          setPins(state.pins);
        }
      } catch {
        setStatus("Could not restore this tab.");
      }
      setReady(true);
    }, 0);
    return () => clearTimeout(id);
  }, [storageKey]);
  useEffect(() => {
    if (!ready) return;
    let message = "Text saved in this tab. Photos stay on this page.";
    try {
      if (draft === sample) sessionStorage.removeItem(storageKey);
      if (
        draft !== sample ||
        Object.keys(dates).length ||
        Object.keys(ends).length ||
        Object.keys(pins).length
      ) {
        const state = { draft, dates, ends, pins };
        if (session.safeParse(state).success)
          sessionStorage.setItem(storageKey, JSON.stringify(state));
        else message = "Finish incomplete fields to save changes.";
      } else message = "Text saves in this tab. Photos stay on this page.";
    } catch {
      message = "Could not save. Keep this page open.";
    }
    const id = setTimeout(() => setStatus(message), 0);
    return () => clearTimeout(id);
  }, [draft, dates, ends, pins, ready, storageKey, sample]);
  const plan = photoPlan(
    slug,
    draft.events?.map((e) => e.title || "Event"),
  );
  if (slug === "wedding-issue")
    plan.push({ panel: "venue", label: "Venue photo", scene: "#venue" });
  const album = useGuestAlbum(plan.map((p) => p.label));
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
  const first = Object.keys(errors)[0];
  const issueSection =
    first === undefined
      ? undefined
      : first.startsWith("events")
        ? first.includes(".venue")
          ? "venue"
          : "celebrations"
        : first.startsWith("couple") || first.startsWith("noor")
          ? "couple"
          : slug === "the-long-way"
            ? "celebrations"
            : "content";
  for (const path of Object.keys(errors)) {
    if (/invalid input|undefined|expected |too small/i.test(errors[path]))
      errors[path] = path.endsWith("startsAt")
        ? "Choose a date and start time."
        : path.endsWith("title")
          ? "Enter a ceremony name."
          : "Complete this field.";
  }
  useEffect(() => {
    const { snapshot, issues } = readEditorSnapshot(draft, dates, ends, pins);
    const result = invitationSchema.safeParse(snapshot);
    if (!result.success || issues?.length) return;
    const id = setTimeout(() => setLastValid(result.data), 0);
    return () => clearTimeout(id);
  }, [draft, dates, ends, pins]);
  const invitation = useDeferredValue(
    issueSection ? lastValid : (parsed.data ?? lastValid),
  );
  const events = draft.events ?? [];
  const local = (iso?: string) =>
    iso ? localEventTime(iso, sample.timeZone) : "";
  const update = (patch: InvitationDraft) =>
    setDraft((current) => ({ ...current, ...patch }));
  return (
    <GuestStudio
      soundInitiallyEnabled={Object.hasOwn(guestTracks, slug)}
      templateKey={slug}
      draftStatus={status}
      issueSection={issueSection}
      onInvalidPreview={() => setNewEvent(undefined)}
      localPhotos={album.focused}
      album={album.slots}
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
        {(slug === "the-long-way" || slug === "wedding-gazette") && (
          <StoryFields
            template={slug}
            couple={draft.couple}
            value={draft.weddingStory}
            onChange={(weddingStory) => update({ weddingStory })}
          />
        )}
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
            <StudioField
              path="closingNote"
              label="Closing message"
              multiline
              issues={errors}
              value={draft.closingNote}
              onChange={(v) => update({ closingNote: v || undefined })}
            />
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
        {events.map((event, index) => (
          <div className="event-row" key={event.id}>
            <details
              className="event-fold"
              onBlur={(e) => {
                if (
                  newEvent === event.id &&
                  !e.currentTarget.contains(e.relatedTarget)
                )
                  setNewEvent(undefined);
              }}
              open={
                !event.title ||
                Object.keys(errors).some((key) =>
                  key.startsWith("events." + index + "."),
                ) ||
                undefined
              }
            >
              <summary data-number={String(index + 1).padStart(2, "0")}>
                <span>
                  {event.title || "New ceremony"}
                  <small>
                    {ceremonyTime(dates[event.id] ?? local(event.startsAt))}
                    {event.venue?.name ? " · " + event.venue.name : ""}
                  </small>
                </span>
              </summary>
              <StudioEventFields
                showDressCode={
                  slug !== "contact-sheet" &&
                  slug !== "all-of-us" &&
                  slug !== "the-long-way"
                }
                event={event}
                index={index}
                issues={newEvent === event.id ? {} : errors}
                disabled={false}
                arabicTitleEnabled={slug === "noor"}
                localDate={dates[event.id] ?? local(event.startsAt)}
                updateDate={(value) =>
                  setDates({ ...dates, [event.id]: value })
                }
                details={{
                  motifLabels:
                    slug === "the-long-way"
                      ? longWayMotifs
                      : slug === "mazha"
                        ? riverMotifLabels
                        : undefined,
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
              />
            </details>
            {events.length > 1 && (
              <button
                type="button"
                className="remove-event"
                data-ceremony-only
                aria-label={`Remove ceremony ${index + 1}`}
                onClick={() => {
                  const next = events.filter((e) => e !== event);
                  album.remap(
                    movePhotos(
                      slug,
                      events.map((e) => e.id),
                      next.map((e) => e.id),
                    ),
                  );
                  update({ events: next });
                }}
              >
                Remove
              </button>
            )}
          </div>
        ))}
        {events.length < MAX_EVENTS && (
          <button
            type="button"
            data-ceremony-only
            className="yv4-button"
            onClick={() => {
              const id = crypto.randomUUID();
              album.remap(
                movePhotos(
                  slug,
                  events.map((e) => e.id),
                  [...events.map((e) => e.id), id],
                ),
              );
              setNewEvent(id);
              update({ events: [...events, { id }] });
              requestAnimationFrame(() =>
                document
                  .getElementById("studio-events-" + events.length + "-title")
                  ?.focus(),
              );
            }}
          >
            Add ceremony
          </button>
        )}
      </div>
      <div data-guest-panel="photos">
        {plan.map((p, i) =>
          (p.event === undefined || p.event < (draft.events?.length ?? 0)) &&
          !p.retired
            ? album.field(i, p.scene)
            : null,
        )}
      </div>
    </GuestStudio>
  );
}
