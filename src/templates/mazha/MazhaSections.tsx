"use client";

import { MeetCouple, FamilyStory, AddressCopy } from "../GuestDetails";
import { photoScale } from "@/lib/photo-framing";
import { useEffect, useRef, useState } from "react";
import type {
  Invitation,
  WeddingEvent,
  WeddingVenue,
} from "@/lib/invitation-schema";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { venueDirections } from "@/lib/venue-directions";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import { mazhaAssets } from "./assets";
import {
  formalWeddingDate,
  mazhaCalendar,
  mazhaEvents,
  remainingWeddingTime,
  weddingDate,
  weddingTime,
} from "./dates";
import { useChapterMotion } from "./chapter-motion";
import { MazhaRsvp } from "./MazhaRsvp";

type Photo = CoverPhotoSource & { caption?: string; position?: number };

const motifs: Partial<Record<NonNullable<WeddingEvent["motif"]>, string>> = {
  haldi: mazhaAssets.haldi,
  mehendi: mazhaAssets.mehendi,
  "wedding-rings": mazhaAssets.wedding,
  reception: mazhaAssets.reception,
};

function openingDirections(venue: WeddingVenue, label: string) {
  return (
    <a
      className="mazha-link"
      href={venueDirections(venue).link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} for ${venue.name}`}
    >
      {label}
      <span aria-hidden="true"> ↗</span>
    </a>
  );
}

export function privateSource(
  photo: Photo | undefined,
  draftId: string | undefined,
) {
  const id = privatePhotoId(photo?.src);
  if (id && photo && draftId)
    return { ...photo, src: draftMediaPath(draftId, id) };
}

function Art({ src, className = "" }: { src: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      aria-hidden="true"
      className={className}
      src={src}
      loading="lazy"
      decoding="async"
    />
  );
}

function Photograph({
  photo,
  className = "",
}: {
  photo: Photo;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  const focal = photo.focalPosition;
  return (
    <figure className={`mazha-photograph ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.src}
        alt={photo.alt}
        loading="lazy"
        decoding="async"
        style={
          focal && {
            ...photoScale(focal),
            objectPosition: `${focal.x * 100}% ${focal.y * 100}%`,
          }
        }
        onError={() => setFailed(true)}
      />
      {photo.caption && <figcaption>{photo.caption}</figcaption>}
    </figure>
  );
}

export function downloadCalendar(event: WeddingEvent, names: string) {
  const payload = mazhaCalendar(event, names, new Date());
  const url = URL.createObjectURL(
    new Blob([payload], { type: "text/calendar;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "wedding.ics";
  link.click();
  // Allow the browser to begin reading the download before releasing its URL.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Countdown({ event, names }: { event: WeddingEvent; names: string }) {
  const section = useRef<HTMLElement>(null);
  const [now, setNow] = useState<number>();
  const target = Date.parse(event.startsAt);
  useEffect(() => {
    if (!section.current) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let visible = false;
    function tick() {
      setNow(Date.now());
    }
    function update() {
      clearInterval(timer);
      if (!visible || document.hidden) return;
      tick();
      timer = setInterval(tick, 1000);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(section.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const values =
    now === undefined ? undefined : remainingWeddingTime(target, now);
  const expired = now !== undefined && now >= target;
  return (
    <section
      ref={section}
      className="mazha-countdown mazha-chapter"
      aria-labelledby="mazha-count-title"
      data-mazha-motion
    >
      <Water rain />
      <div
        className="mazha-chapter-inner mazha-count-inner"
        data-mazha-reveal="countdown"
      >
        <h2 id="mazha-count-title">Until we say I do</h2>
        {expired ? (
          <p className="mazha-arrived">The wedding day has arrived.</p>
        ) : (
          <dl className="mazha-clock" aria-label="Time until the wedding">
            {["Days", "Hours", "Minutes", "Seconds"].map((label, index) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd
                  data-long-days={
                    index === 0 && (values?.[0] ?? 0) >= 1000 ? "" : undefined
                  }
                >
                  {values?.[index].toString().padStart(2, "0") ?? "–"}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <button
          type="button"
          className="mazha-link mazha-calendar"
          onClick={() => downloadCalendar(event, names)}
        >
          Add to Calendar
        </button>
      </div>
      <Art className="mazha-floating-leaf" src={mazhaAssets.floatingLeaf} />
    </section>
  );
}

function Water({ rain = false }: { rain?: boolean }) {
  return (
    <div
      className="mazha-water-effects"
      data-rain={rain || undefined}
      aria-hidden="true"
    >
      {rain && <div className="mazha-water-rain" />}
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}

function Vessel({ src }: { src: string }) {
  return (
    <div className="mazha-vessel" aria-hidden="true">
      <Art className="mazha-canoe" src={src} />
      <Art className="mazha-reflection" src={src} />
      <span className="mazha-wake" />
    </div>
  );
}

export function MazhaSections({
  invitation,
  open,
  privateDraftId,
  publishedCover,
  publishedGallery,
  liveRsvpSlug,
  demoPhotos,
  rehearsal,
}: {
  invitation: Invitation;
  open: boolean;
  privateDraftId?: string;
  publishedCover?: CoverPhotoSource;
  publishedGallery?: Photo[];
  liveRsvpSlug?: string;
  demoPhotos?: Photo[];
  rehearsal: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  useChapterMotion(open, root);
  const { events, mainEvent } = mazhaEvents(invitation);
  const { timeZone, couple, welcomeNote, hosts, closingNote, mazha } =
    invitation;
  const names = `${couple.partnerOne} & ${couple.partnerTwo}`;
  const venue = mainEvent.venue;
  const date = formalWeddingDate(mainEvent.startsAt, timeZone);
  const venuePhoto =
    publishedCover ?? privateSource(invitation.coverImage, privateDraftId);
  const photos =
    publishedGallery ??
    demoPhotos ??
    (invitation.gallery ?? []).flatMap((photo) => {
      const source = privateSource(photo, privateDraftId);
      return source ? [source] : [];
    });

  return (
    <div
      ref={root}
      data-open={open ? "" : undefined}
      className="mazha-chapters"
    >
      <MeetCouple design="mazha" invitation={invitation} />
      <section
        className="mazha-stationery mazha-chapter"
        aria-labelledby="mazha-formal"
        data-mazha-motion
        data-mazha-layered
      >
        <div className="mazha-torn" aria-hidden="true" />
        <Art src={mazhaAssets.jasmine} className="mazha-formal-sprig" />
        <div
          className="mazha-chapter-inner mazha-formal-lines"
          data-mazha-reveal="stationery"
        >
          {mazha?.blessing && (
            <p className="mazha-blessing">{mazha.blessing}</p>
          )}
          <p>
            {mazha?.heading ??
              "You are warmly invited to celebrate the wedding of"}
          </p>
          <h2 id="mazha-formal">{names}</h2>
          <div className="mazha-when">
            <time
              className="mazha-wedding-date"
              dateTime={mainEvent.startsAt}
              aria-label={date.label}
            >
              <span className="mazha-wedding-day">{date.weekday}</span>
              <span>{date.date}</span>
            </time>
            <p className="mazha-formal-venue">{venue.name}</p>
          </div>
          {hosts?.length ? (
            <p className="mazha-hosts">{hosts.join(" · ")}</p>
          ) : null}
          {welcomeNote && <p className="mazha-formal-copy">{welcomeNote}</p>}
          <FamilyStory invitation={invitation} />
        </div>
      </section>

      <section
        className="mazha-festivities mazha-chapter"
        aria-labelledby="mazha-festivities"
        data-mazha-motion
      >
        <div className="mazha-chapter-inner mazha-itinerary">
          <div className="mazha-itinerary-heading">
            <h2 id="mazha-festivities">The Festivities</h2>
            <p className="mazha-timezone">All times in {timeZone}</p>
          </div>
          <ol>
            {events.map((event) => {
              const illustration =
                event.motif !== "none" &&
                (motifs[event.motif ?? "celebration"] ?? mazhaAssets.sprig);
              return (
                <li
                  key={event.id}
                  data-yg-main={event.id === mainEvent.id || undefined}
                  data-mazha-reveal="ceremony"
                  data-without-art={illustration ? undefined : ""}
                >
                  {illustration && (
                    <div className="mazha-event-art">
                      <Art
                        src={illustration}
                        className={
                          event.motif === "reception" ? "mazha-lantern" : ""
                        }
                      />
                    </div>
                  )}
                  <div className="mazha-event-details">
                    <h3>{event.title}</h3>
                    <time dateTime={event.startsAt}>
                      {weddingDate(event.startsAt, timeZone)}
                    </time>
                    <p className="mazha-event-time">
                      <time dateTime={event.startsAt}>
                        {weddingTime(event.startsAt, timeZone)}
                      </time>
                      {event.endsAt && (
                        <>
                          {" "}
                          –{" "}
                          <time dateTime={event.endsAt}>
                            {weddingDate(event.startsAt, timeZone) !==
                              weddingDate(event.endsAt, timeZone) &&
                              weddingDate(event.endsAt, timeZone) + " · "}
                            {weddingTime(event.endsAt, timeZone)}
                          </time>
                        </>
                      )}
                    </p>
                    <p className="mazha-event-venue">{event.venue.name}</p>
                    {event.venue.address !== venue.address && (
                      <address>{event.venue.address}</address>
                    )}
                    {event.description && <p>{event.description}</p>}
                    {event.dressCode && <p>{event.dressCode}</p>}
                    {openingDirections(event.venue, "Directions")}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section
        className="mazha-venue mazha-chapter"
        aria-labelledby="mazha-venue"
        data-mazha-motion
        data-mazha-layered
      >
        <Art src={mazhaAssets.sprig} className="mazha-venue-sprig" />
        <div className="mazha-chapter-inner mazha-venue-content">
          <div>
            <h2 id="mazha-venue">Wedding venue</h2>
            <h3>{venue.name}</h3>
            <address>{venue.address}</address>
            {venue.arrivalNote && <p>{venue.arrivalNote}</p>}
            {openingDirections(venue, "View on Maps")}
            <AddressCopy venue={venue} />
          </div>
          {venuePhoto && (
            <Photograph
              key={venuePhoto.src}
              photo={venuePhoto}
              className="mazha-venue-photo"
            />
          )}
        </div>
        <div className="mazha-backwater" aria-hidden="true">
          <Art src={mazhaAssets.hills} className="mazha-bank" />
          <Water />
          <Vessel src={mazhaAssets.canoe} />
        </div>
      </section>

      {!!photos.length && (
        <section
          className="mazha-gallery mazha-chapter"
          aria-labelledby="mazha-moments"
          data-mazha-motion
          data-mazha-layered
        >
          <div className="mazha-chapter-inner">
            <h2 id="mazha-moments">Our Moments</h2>
            <div
              className="mazha-photos"
              data-count={Math.min(photos.length, 4)}
            >
              {photos.map((photo, index) => (
                <div
                  className="mazha-photo-frame"
                  key={`${photo.src}-${index}`}
                  data-mazha-reveal="print"
                >
                  <Photograph photo={photo} />
                </div>
              ))}
              <Art
                src={mazhaAssets.jasmine}
                className="mazha-gallery-jasmine"
              />
            </div>
            {demoPhotos && (
              <p className="mazha-photo-caption">
                Fictional sample photographs
              </p>
            )}
          </div>
        </section>
      )}

      <Countdown event={mainEvent} names={names} />

      <section
        className="mazha-closing mazha-chapter"
        aria-labelledby="mazha-closing"
        data-mazha-motion
      >
        <div className="mazha-chapter-inner">
          <h2 id="mazha-closing">
            {invitation.rsvp?.enabled ? "Will you join us?" : "With love"}
          </h2>
          {invitation.rsvp?.enabled && (rehearsal || liveRsvpSlug) && (
            <MazhaRsvp liveSlug={liveRsvpSlug} />
          )}
        </div>
        <div className="mazha-farewell">
          {closingNote && (
            <div className="mazha-farewell-words" data-mazha-reveal="farewell">
              <p className="mazha-closing-note">{closingNote}</p>
              <p className="mazha-farewell-signature">{names}</p>
            </div>
          )}
          <div aria-hidden="true" className="mazha-closing-art">
            <Art src={mazhaAssets.jasmine} className="mazha-closing-sprig" />
            <Water />
            <Vessel src={mazhaAssets.closingCanoe} />
          </div>
        </div>
      </section>
    </div>
  );
}
