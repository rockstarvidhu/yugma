"use client";

import Link from "next/link";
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
  mazhaCalendar,
  mazhaEvents,
  remainingWeddingTime,
  weddingDate,
  weddingTime,
} from "./dates";
import { MazhaRsvp } from "./MazhaRsvp";

type Photo = CoverPhotoSource & { caption?: string };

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

function privateSource(photo: Photo | undefined, draftId: string | undefined) {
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
          focal && { objectPosition: `${focal.x * 100}% ${focal.y * 100}%` }
        }
        onError={() => setFailed(true)}
      />
      {photo.caption && <figcaption>{photo.caption}</figcaption>}
    </figure>
  );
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

  function download() {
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
      <div className="mazha-water-effects" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="mazha-chapter-inner mazha-count-inner" data-mazha-ink>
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
          onClick={download}
        >
          Add to Calendar
        </button>
      </div>
      <Art className="mazha-floating-leaf" src={mazhaAssets.floatingLeaf} />
    </section>
  );
}

function useSectionMotion(
  open: boolean,
  root: React.RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    if (!open || !root.current || !("IntersectionObserver" in window)) return;
    const parent = root.current;
    let frame = 0;
    const layered = new Set<HTMLElement>();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    function paint() {
      frame = 0;
      if (!reduce.matches)
        for (const section of layered) {
          const offset = section.getBoundingClientRect().top;
          section.style.setProperty(
            "--mazha-drift",
            `${Math.max(-24, Math.min(24, offset * 0.05))}px`,
          );
        }
    }
    function request() {
      if (!frame && layered.size) frame = requestAnimationFrame(paint);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const section = entry.target as HTMLElement;
          section.toggleAttribute("data-visible", entry.isIntersecting);
          if (entry.isIntersecting) {
            section.setAttribute("data-entered", "");
            layered.add(section);
          } else layered.delete(section);
        }
        request();
      },
      { threshold: 0.04 },
    );
    parent
      .querySelectorAll("[data-mazha-motion]")
      .forEach((section) => observer.observe(section));
    const onVisibility = () =>
      parent.toggleAttribute("data-paused", document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    onVisibility();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, [open, root]);
}

export function MazhaSections({
  invitation,
  open,
  privateDraftId,
  publishedCover,
  liveRsvpSlug,
  demoPhotos,
  rehearsal,
}: {
  invitation: Invitation;
  open: boolean;
  privateDraftId?: string;
  publishedCover?: CoverPhotoSource;
  liveRsvpSlug?: string;
  demoPhotos?: Photo[];
  rehearsal: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  useSectionMotion(open, root);
  const { events, mainEvent } = mazhaEvents(invitation);
  const { timeZone, couple, welcomeNote, hosts, closingNote, mazha } =
    invitation;
  const names = `${couple.partnerOne} & ${couple.partnerTwo}`;
  const venue = mainEvent.venue;
  const venuePhoto =
    publishedCover ?? privateSource(invitation.coverImage, privateDraftId);
  const photos =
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
      <section
        className="mazha-stationery mazha-chapter"
        aria-labelledby="mazha-formal"
        data-mazha-motion
      >
        <div className="mazha-torn" aria-hidden="true" />
        <Art src={mazhaAssets.jasmine} className="mazha-formal-sprig" />
        <div className="mazha-chapter-inner">
          {mazha?.blessing && (
            <p className="mazha-blessing" data-mazha-ink>
              {mazha.blessing}
            </p>
          )}
          <p data-mazha-ink>
            {mazha?.heading ??
              "You are warmly invited to celebrate the wedding of"}
          </p>
          <h2 id="mazha-formal" data-mazha-ink>
            {names}
          </h2>
          <p className="mazha-when" data-mazha-ink>
            <time dateTime={mainEvent.startsAt}>
              {weddingDate(mainEvent.startsAt, timeZone)}
            </time>
            <span>{venue.name}</span>
          </p>
          {hosts?.length ? (
            <p className="mazha-hosts" data-mazha-ink>
              {hosts.join(" · ")}
            </p>
          ) : null}
          {welcomeNote && (
            <p className="mazha-formal-copy" data-mazha-ink>
              {welcomeNote}
            </p>
          )}
        </div>
      </section>

      <section
        className="mazha-festivities mazha-chapter"
        aria-labelledby="mazha-festivities"
        data-mazha-motion
      >
        <div className="mazha-chapter-inner mazha-itinerary">
          <div data-mazha-ink>
            <h2 id="mazha-festivities">The Festivities</h2>
            <p className="mazha-timezone">All times in {timeZone}</p>
          </div>
          <ol>
            {events.map((event) => {
              const motif = event.motif && motifs[event.motif];
              return (
                <li key={event.id} data-mazha-ink>
                  <div className="mazha-event-art">
                    {motif ? (
                      <Art
                        src={motif}
                        className={
                          event.motif === "reception" ? "mazha-lantern" : ""
                        }
                      />
                    ) : (
                      <span aria-hidden="true" />
                    )}
                  </div>
                  <div>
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
      >
        <Art src={mazhaAssets.sprig} className="mazha-venue-sprig" />
        <div className="mazha-chapter-inner mazha-venue-content" data-mazha-ink>
          <div>
            <h2 id="mazha-venue">Venue</h2>
            <h3>{venue.name}</h3>
            <address>{venue.address}</address>
            {venue.arrivalNote && <p>{venue.arrivalNote}</p>}
            {openingDirections(venue, "View on Maps")}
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
          <div className="mazha-water-effects">
            <i />
            <i />
            <i />
          </div>
          <Art src={mazhaAssets.canoe} className="mazha-canoe" />
        </div>
      </section>

      {!!photos.length && (
        <section
          className="mazha-gallery mazha-chapter"
          aria-labelledby="mazha-moments"
          data-mazha-motion
        >
          <div className="mazha-chapter-inner">
            <h2 id="mazha-moments" data-mazha-ink>
              Our Moments
            </h2>
            <div
              className="mazha-photos"
              data-count={Math.min(photos.length, 4)}
            >
              {photos.map((photo, index) => (
                <div
                  className="mazha-photo-frame"
                  key={`${photo.src}-${index}`}
                  data-mazha-ink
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
        <div className="mazha-chapter-inner" data-mazha-ink>
          <h2 id="mazha-closing">
            {invitation.rsvp?.enabled ? "Will you join us?" : "With love"}
          </h2>
          {closingNote && <p className="mazha-closing-note">{closingNote}</p>}
          {invitation.rsvp?.enabled && (rehearsal || liveRsvpSlug) && (
            <MazhaRsvp liveSlug={liveRsvpSlug} />
          )}
        </div>
        <div aria-hidden="true" className="mazha-closing-art">
          <Art src={mazhaAssets.jasmine} className="mazha-closing-sprig" />
          <div className="mazha-water-effects">
            <i />
            <i />
            <i />
          </div>
          <Art src={mazhaAssets.closingCanoe} className="mazha-canoe" />
        </div>
        <footer className="mazha-footer">
          <Link href="/" prefetch={false}>
            Made with YUGMA
          </Link>
        </footer>
      </section>
    </div>
  );
}
