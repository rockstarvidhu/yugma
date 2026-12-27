"use client";
/* eslint-disable @next/next/no-img-element -- Authenticated photo paths must be served directly. */
import { usePhonePhoto } from "@/components/studio/phoneNavigation";
import { photoScale } from "@/lib/photo-framing";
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

// Each motif maps to a cell in one of two transparent illustration sheets.
const artwork = {
  haldi: 0,
  mehendi: 1,
  "wedding-rings": 2,
  reception: 3,
  sangeet: 4,
  celebration: 5,
  engagement: 6,
  "wedding-bells": 7,
  "ceremony-arch": 8,
  "welcome-dinner": 9,
};
function EventArt({ motif = "celebration" }: { motif: WeddingEvent["motif"] }) {
  if (motif === "none") return null;
  const id = artwork[motif];
  const index = id < 6 ? id : id - 6;
  const columns = id < 6 ? 3 : 2;
  return (
    <span
      className="river-art"
      data-art={motif}
      aria-hidden="true"
      style={{
        backgroundImage:
          "url(/invitations/mazha/river/" +
          (id < 6 ? "rites" : "feast") +
          ".webp)",
        backgroundSize: columns * 100 + "% 200%",
        backgroundPosition:
          ((index % columns) * 100) / (columns - 1) +
          "% " +
          Math.floor(index / columns) * 100 +
          "%",
      }}
    />
  );
}

function Ripples() {
  return (
    <svg className="river-ripples" viewBox="0 0 400 54" aria-hidden="true">
      <g fill="currentColor">
        <path d="M0 11Q33 7 67 12T120 10Q89 18 61 14T0 15M268 35q27-6 67-2t65-1v4q-35 4-67 0t-65-1M46 32q24-5 50 0-18 2-50 0M327 10q16-2 32 1-19 1-32-1" />
      </g>
      <path
        fill="#fc7742"
        d="M146 19c20-5 55 2 75-3 22-4-6 7-25 8 18 1 68-2 43 4l-41 6q28 1 16 4l-48 2 25-4q-52-2 8-7c34-3-63-2-23-6l16-2Z"
      />
    </svg>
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
}: {
  events: WeddingEvent[];
  zone: string;
}) {
  if (!events.length) return null;
  return (
    <section className="lake-steps" aria-label="Celebrations">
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
            const day = ceremonyDate(e.startsAt, zone);
            const endDay = e.endsAt && ceremonyDate(e.endsAt, zone);
            return (
              <li key={e.id} data-ink="">
                <EventArt motif={e.motif} />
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

function Photograph({ photo }: { photo: Photo }) {
  const [failed, setFailed] = useState(false);
  const focal = photo.focalPosition;
  return failed ? (
    <span>{photo.alt} · Image unavailable</span>
  ) : (
    <img
      loading="lazy"
      src={photo.src}
      alt={photo.alt}
      style={
        focal && {
          ...photoScale(focal),
          objectPosition: focal.x * 100 + "% " + focal.y * 100 + "%",
        }
      }
      onError={() => setFailed(true)}
    />
  );
}
function Story({ photos }: { photos: Photo[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const swipe = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  const editing = usePhonePhoto();
  const visible = photos.slice(0, 3);
  const selected = photos.findIndex((p) => p.src === editing);
  if (selected >= 3) visible[2] = photos[selected];
  if (!photos.length) return null;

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
      <h2>Our story</h2>
      <div className="lake-line">
        {visible.map((photo, i) => (
          <button
            className="lake-photo"
            key={photo.src + i}
            onClick={() => show(photos.indexOf(photo))}
            type="button"
            aria-label={"Open photo " + (i + 1) + ": " + photo.alt}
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

  // Measure against the sticky stage so the embedded editor and the full
  // invitation use the same coordinates, even after a guest expands an event.
  useEffect(() => {
    const lake = root.current;
    if (!lake || !open || !window.ResizeObserver) return;
    const stage = lake.querySelector<HTMLElement>(".river-world")!;
    const hero = lake.querySelector(".lake-hero")!;
    const venueScene = lake.querySelector(".lake-venue");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function ease(value: number) {
      const t = Math.max(0, Math.min(1, value));
      return t * t * (3 - 2 * t);
    }
    const paint = () => {
      frame = 0;
      const { top, height } = stage.getBoundingClientRect();
      if (!height) return;
      const opening = hero.getBoundingClientRect();
      const landing = venueScene?.getBoundingClientRect();
      const travel = (top - opening.top) / height;
      const arrival = landing ? (top - landing.top) / height : -1;
      const departure = landing ? (landing.bottom - top) / height : 0;
      const dusk = ease(1 + arrival * 2) * ease((departure - 0.58) * 2);

      const drift = reduce.matches
        ? 0
        : ease((top - opening.top) / Math.max(1, lake.offsetHeight - height));
      stage.style.setProperty(
        "--sail",
        Math.min(1, Math.max(0, travel)) * -height + "px",
      );
      stage.style.setProperty(
        "--horizon",
        String(Math.min(0.52, Math.max(0, arrival))),
      );
      stage.style.setProperty("--night", String(ease(arrival * 2)));
      stage.style.setProperty("--drift", String(drift));
      stage.style.setProperty("--dusk", String(dusk));
      stage.style.setProperty("--day", String(1 - ease(travel / 0.87)));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const size = new ResizeObserver(schedule);
    size.observe(lake);
    size.observe(stage);
    paint();
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    reduce.addEventListener("change", schedule);
    return () => {
      size.disconnect();
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      reduce.removeEventListener("change", schedule);
      cancelAnimationFrame(frame);
    };
  }, [open, invitation]);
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
  const gallery =
    publishedGallery ??
    demoPhotos ??
    (invitation.gallery ?? []).flatMap(
      (p) => privateSource(p, privateDraftId) ?? [],
    );
  const photos = cover
    ? [cover, ...gallery.filter((photo) => photo.src !== cover.src)]
    : gallery;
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
      <div className="river-world" aria-hidden="true">
        <div className="river-bank" />
        <div className="river-night" />
        {venue && <div className="river-sunset" />}
        <div className="lake-vista">
          <div className="lake-weather" />
        </div>
      </div>
      <section
        className="lake-hero"
        data-long={names.length > 18 || undefined}
        aria-label="Wedding invitation"
      >
        <div data-ink="" className="lake-intro">
          <h1 className="lake-script" tabIndex={-1} ref={heading}>
            {couple.partnerOne} <em>&amp;</em> <span>{couple.partnerTwo}</span>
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
      <Ceremonies events={events} zone={timeZone} />
      {photos.length > 0 && <Ripples />}
      <Story photos={photos} />
      {venue && (
        <Scene name="venue" label="Venue">
          <p className="lake-label">The wedding venue</p>
          <h2>{venue.name}</h2>
          <address>{venue.address}</address>
          <p>{venue.arrivalNote}</p>
          <Directions venue={venue} />
        </Scene>
      )}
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
      <Ripples />
      <div className="lake-finale">
        <Scene
          name="end"
          label="ഇനി ഒരുമിച്ച് · Thank you for being a part of our story"
        >
          <h2 lang="ml">ഇനി ഒരുമിച്ച്</h2>
          <p className="lake-script">{names}</p>
          <p>{closingNote}</p>
          <div className="river-moon" aria-hidden="true" />
          <Link prefetch={false} href="/">
            Made with YUGMA
          </Link>
        </Scene>
      </div>
    </div>
  );
}
