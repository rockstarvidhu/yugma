"use client";
/* eslint-disable @next/next/no-img-element -- Registered transparent layers and authenticated photo paths must be served directly. */
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { WeddingEvent, WeddingVenue } from "@/lib/invitation-schema";
import { supportedMapLink, venueDirections } from "@/lib/venue-directions";

import type { MazhaProps } from "./MazhaInvitation";
import { privateSource, downloadCalendar } from "./MazhaSections";
import { MazhaRsvp } from "./MazhaRsvp";
import {
  formalWeddingDate,
  mazhaEvents,
  remainingWeddingTime,
  weddingTime,
} from "./dates";
import "./lake.css";

type Photo = NonNullable<MazhaProps["demoPhotos"]>[number];
type Chapter = "formal" | "venue" | "story" | "count" | "reply" | "end";

function Portrait({
  photo,
  priority = false,
}: {
  photo?: Photo;
  priority?: boolean;
}) {
  if (!photo) return null;
  return (
    <div className="lake-portrait" aria-hidden="true">
      <Photograph photo={photo} key={photo.src} priority={priority} />
    </div>
  );
}

function Scene({
  name,
  label,
  children,
}: {
  name: Chapter;
  label: string;
  children: ReactNode;
}) {
  return (
    <section className={"lake-scene lake-" + name} aria-label={label}>
      <div className="lake-copy" data-ink="">
        {children}
      </div>
    </section>
  );
}

function Directions({ venue }: { venue: WeddingVenue }) {
  const url =
    venue.coordinates || venue.placeId
      ? venueDirections(venue).link
      : supportedMapLink(venue.mapsUrl);
  return url ? (
    <a
      className="lake-action"
      aria-label={"Get directions to " + venue.name + ", " + venue.address}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      Get directions ↗
    </a>
  ) : null;
}
// Chromium and Node can place the comma differently in en-IN date strings.
function ceremonyDate(value: string, zone: string) {
  const { weekday, date } = formalWeddingDate(value, zone);
  return weekday + ", " + date;
}
function Ceremonies({
  events,
  zone,
  photo,
}: {
  photo?: Photo;
  events: WeddingEvent[];
  zone: string;
}) {
  if (!events.length) return null;
  return (
    <section className="lake-steps" aria-label="Celebrations">
      <Portrait photo={photo} />
      <div className="lake-program">
        <header data-ink="">
          <p lang="ml">കല്യാണ വിശേഷങ്ങൾ</p>
          <h2>The Celebrations</h2>
          <p className="lake-zone">
            All times in {zone === "Asia/Kolkata" ? "IST" : zone}
          </p>
        </header>
        <ol>
          {events.map((e) => {
            const motif =
              e.motif === "wedding-rings"
                ? "wedding"
                : e.motif === "haldi" ||
                    e.motif === "mehendi" ||
                    e.motif === "reception"
                  ? e.motif
                  : "custom-jasmine";
            const day = ceremonyDate(e.startsAt, zone);
            const endDay = e.endsAt && ceremonyDate(e.endsAt, zone);
            return (
              <li key={e.id} data-ink="">
                {e.motif !== "none" && (
                  <svg
                    viewBox="0 0 48 48"
                    width="44"
                    height="44"
                    data-art={motif}
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {motif === "wedding" ? (
                      <>
                        <circle cx="17" cy="26" r="12" />
                        <circle cx="31" cy="26" r="12" />
                        <path d="M24 4v6m-7-4 3 4m11-4-3 4" />
                      </>
                    ) : motif === "haldi" ? (
                      <path d="M4 24h40Q24 53 4 24Zm11 13h18M8 24q16-23 32 0M24 13Q25 4 36 4q-3 10-12 9Z" />
                    ) : motif === "mehendi" ? (
                      <path d="M8 42Q13 21 34 12M12 32Q6 7 41 5Q40 37 12 32ZM21 22l1-9m-1 9 11-1" />
                    ) : motif === "reception" ? (
                      <path d="M24 3v4L10 17h28L24 7M13 17l3 21h16l3-21M14 38h20m-10 0v6m0-22q-7 11 0 11t0-11Z" />
                    ) : (
                      <path d="M24 20C10 1 38 1 24 20C43 6 47 33 28 24C48 40 20 48 24 28C14 49 0 27 20 24C0 25 13 4 24 20Z" />
                    )}
                  </svg>
                )}
                <div>
                  <h3>{e.title}</h3>
                  <time dateTime={e.startsAt}>
                    {day}
                    <br />
                    <span>{weddingTime(e.startsAt, zone)}</span>
                  </time>
                  {e.endsAt && (
                    <time dateTime={e.endsAt}>
                      {" "}
                      – {endDay && day !== endDay && endDay + " "}
                      <span>{weddingTime(e.endsAt, zone)}</span>
                    </time>
                  )}
                  {e.venue && (
                    <details>
                      <summary>{e.venue.name}</summary>
                      <address>{e.venue.address}</address>
                      <p>{e.venue.arrivalNote}</p>
                      <Directions venue={e.venue} />
                    </details>
                  )}
                  {e.description && <p>{e.description}</p>}
                  {e.dressCode && <p>{e.dressCode}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function Photograph({ photo, priority }: { photo: Photo; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  const focal = photo.focalPosition;
  return failed ? (
    <span>{photo.alt} · Image unavailable</span>
  ) : (
    <img
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      src={photo.src}
      alt={photo.alt}
      style={
        focal && { objectPosition: focal.x * 100 + "% " + focal.y * 100 + "%" }
      }
      onError={() => setFailed(true)}
    />
  );
}
function Story({ photos }: { photos: Photo[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const swipe = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  if (!photos.length) return null;
  const start = photos.length > 4 ? 2 : 0;
  const current = photos[index] ?? photos[0];
  function show(i: number) {
    setIndex(i);
    dialog.current?.showModal();
  }
  function move(step: number) {
    setIndex((i) => (i + step + photos.length) % photos.length);
  }
  return (
    <Scene name="story" label="Our story in frames">
      <h2>Our Story</h2>
      <div className="lake-line">
        {photos.slice(start, start + 3).map((photo, i) => (
          <button
            className="lake-photo"
            key={photo.src + i}
            onClick={() => show(start + i)}
            type="button"
            aria-label={"Open photo " + (start + i + 1) + ": " + photo.alt}
          >
            <Photograph photo={photo} />
          </button>
        ))}
      </div>
      <button type="button" className="lake-action" onClick={() => show(0)}>
        View gallery
      </button>

      <dialog
        ref={dialog}
        aria-label="Wedding photographs"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
      >
        <button type="button" onClick={() => dialog.current?.close()}>
          Close
        </button>
        <figure
          aria-live="polite"
          onPointerDown={(e) => {
            swipe.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerCancel={() => {
            swipe.current = null;
          }}
          onPointerUp={(e) => {
            if (
              swipe.current !== null &&
              Math.abs(e.clientX - swipe.current) > 44
            )
              move(e.clientX < swipe.current ? 1 : -1);
            swipe.current = null;
          }}
        >
          <Photograph key={current.src} photo={current} />
          <figcaption>
            {current.caption && current.caption + " · "}
            {index + 1} / {photos.length}
          </figcaption>
        </figure>
        {photos.length > 1 && (
          <>
            <button type="button" onClick={() => move(-1)}>
              Previous
            </button>
            <button type="button" onClick={() => move(1)}>
              Next
            </button>
          </>
        )}
      </dialog>
    </Scene>
  );
}
function Clock({ event, names }: { event: WeddingEvent; names: string }) {
  const target = Date.parse(event.startsAt);
  const [now, setNow] = useState<number>();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let visible = false;
    function tick() {
      const time = Date.now();
      setNow(time);
      if (time >= target) clearInterval(timer);
    }
    function update() {
      clearInterval(timer);
      if (document.hidden) return;
      tick();
      if (visible && Date.now() < target) timer = setInterval(tick, 1000);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    if (ref.current) observer.observe(ref.current);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      clearInterval(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [target]);
  if (!Number.isFinite(target) || (now !== undefined && now >= target))
    return null;
  const values =
    now === undefined ? undefined : remainingWeddingTime(target, now);
  return (
    <Scene name="count" label="Until we say I do">
      <h2>
        Until we say <em>I do</em>
      </h2>
      <div ref={ref} role="timer">
        {["Days", "Hours", "Minutes", "Seconds"].map((unit, i) => (
          <div key={unit}>
            <strong>{values?.[i].toString().padStart(2, "0") ?? "–"}</strong>
            {unit}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="lake-action"
        onClick={() => downloadCalendar(event, names)}
      >
        Add to calendar
      </button>
    </Scene>
  );
}
const subscribe = () => () => {};
export function Backwaters({
  invitation,
  privateDraftId,
  publishedCover,
  publishedGallery,
  liveRsvpSlug,
  demoPhotos,
  heading,
  open,
}: MazhaProps & {
  heading: React.RefObject<HTMLHeadingElement | null>;
  open: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);

  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const { couple, events, timeZone, mazha, hosts, welcomeNote, closingNote } =
    invitation;
  const main = events.length ? mazhaEvents(invitation).mainEvent : undefined;
  const date = main && formalWeddingDate(main.startsAt, timeZone);
  const venue = main?.venue;
  const cover =
    publishedCover ?? privateSource(invitation.coverImage, privateDraftId);
  const photos =
    publishedGallery ??
    demoPhotos ??
    (invitation.gallery ?? []).flatMap(
      (p) => privateSource(p, privateDraftId) ?? [],
    );
  const first = cover ?? photos[0];
  const names = couple.partnerOne + " & " + couple.partnerTwo;
  useEffect(() => {
    const node = root.current;
    if (!node || !window.IntersectionObserver) return;
    function pause() {
      node?.toggleAttribute("data-paused", document.hidden);
    }
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        e.target.toggleAttribute("data-visible", e.isIntersecting);
        if (e.isIntersecting) e.target.setAttribute("data-seen", "");
      }
    });
    node
      .querySelectorAll("[data-ink],section")
      .forEach((el) => observer.observe(el));
    pause();
    document.addEventListener("visibilitychange", pause);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", pause);
    };
  }, [events.length, photos.length, invitation]);
  return (
    <div ref={root} className="lake" inert={hydrated && !open}>
      <section className="lake-hero" aria-label="Wedding invitation">
        <div className="lake-vista">
          <Portrait photo={first} priority />
          <div className="lake-weather" aria-hidden="true" />
        </div>
        <div data-ink="" className="lake-intro">
          <p className="lake-label">The wedding of</p>
          <h1 className="lake-script" tabIndex={-1} ref={heading}>
            {couple.partnerOne} <em>&amp;</em> {couple.partnerTwo}
          </h1>

          {date && <p className="lake-date">{date.date}</p>}
        </div>
      </section>
      <Scene name="formal" label="Formal invitation">
        <p className="lake-label">{mazha?.blessing}</p>
        <p>{mazha?.heading ?? "Please join us for the wedding of"}</p>
        <h2 className="lake-script">{names}</h2>
        {main && date && (
          <time dateTime={main.startsAt}>
            <span>{date.date}</span>
            <span>
              {date.weekday} · {weddingTime(main.startsAt, timeZone)}
            </span>
          </time>
        )}
        <p>{venue?.name}</p>
        <p>{hosts?.join(" · ")}</p>
        <p className="lake-note">{welcomeNote}</p>
      </Scene>
      <Ceremonies events={events} zone={timeZone} photo={photos[1]} />
      {venue && (
        <Scene name="venue" label="Venue">
          <p className="lake-label">The wedding venue</p>
          <h2>{venue.name}</h2>
          <address>{venue.address}</address>
          <p>{venue.arrivalNote}</p>
          <Directions venue={venue} />
        </Scene>
      )}
      <Story photos={photos} />
      {main && mazha?.countdown !== false && (
        <Clock key={main.startsAt} event={main} names={names} />
      )}
      {invitation.rsvp?.enabled &&
        (liveRsvpSlug || privateDraftId || demoPhotos) && (
          <Scene name="reply" label="Will you be there? RSVP">
            <p className="lake-label">RSVP</p>
            <h2>Will you join us?</h2>
            {hydrated ? (
              <MazhaRsvp liveSlug={liveRsvpSlug} />
            ) : (
              <noscript>Enable JavaScript to reply.</noscript>
            )}
          </Scene>
        )}
      <div className="lake-finale">
        <Portrait photo={photos.length > 2 ? photos.at(-1) : first} />
        <Scene
          name="end"
          label="ഇനി ഒരുമിച്ച് · Thank you for being a part of our story"
        >
          <h2 lang="ml">ഇനി ഒരുമിച്ച്</h2>
          <p className="lake-script">{names}</p>
          <p>{closingNote}</p>
          <Link prefetch={false} href="/">
            Made with YUGMA
          </Link>
        </Scene>
      </div>
    </div>
  );
}
