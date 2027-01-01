"use client";
/* eslint-disable @next/next/no-img-element -- Authenticated photo paths must be served directly. */
import { FamilyStory, AddressCopy } from "../GuestDetails";
import { usePhonePhoto } from "@/components/studio/phoneNavigation";
import { photoScale } from "@/lib/photo-framing";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { WeddingEvent, WeddingVenue } from "@/lib/invitation-schema";
import {
  sameGuestVenue,
  supportedMapLink,
  venueDirections,
} from "@/lib/venue-directions";

import type { MazhaProps } from "./MazhaInvitation";
import { privateSource, downloadCalendar } from "./MazhaSections";
import { MazhaRsvp } from "./MazhaRsvp";
import {
  formalWeddingDate,
  mazhaEvents,
  remainingWeddingTime,
  weddingTime,
} from "./dates";
import { Monsoon } from "./Monsoon";
import { EventArt } from "./EventArt";
import "./lake.css";

type Photo = NonNullable<MazhaProps["demoPhotos"]>[number];
type Chapter = "formal" | "venue" | "story" | "count" | "reply" | "end";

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
  return weekday + ", " + date.replaceAll(" ", "\u00a0");
}
function Ceremonies({
  primary,
  events,
  zone,
  venue,
}: {
  primary?: string;
  events: WeddingEvent[];
  venue?: WeddingVenue;
  zone: string;
}) {
  if (!events.length) return null;
  return (
    <section
      className="lake-steps"
      id="lake-programme"
      aria-label="Celebrations"
    >
      <div className="lake-program">
        <header data-ink="">
          <h2>{events.length === 1 ? "The ceremony" : "Celebrations"}</h2>
          <p className="lake-zone">
            All times in {zone === "Asia/Kolkata" ? "IST" : zone}
          </p>
        </header>
        <ol>
          {events.map((e) => {
            const day = ceremonyDate(e.startsAt, zone);
            const endDay = e.endsAt && ceremonyDate(e.endsAt, zone);
            return (
              <li
                key={e.id}
                data-ink=""
                data-yg-main={e.id === primary || undefined}
              >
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
                  {e.venue && (!venue || !sameGuestVenue(e.venue, venue)) && (
                    <details>
                      <summary>{e.venue.name}</summary>
                      <address>{e.venue.address}</address>
                      <p>{e.venue.arrivalNote}</p>
                      <Directions venue={e.venue} />
                      <AddressCopy venue={e.venue} />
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
  const positioned = photos.some((p) => p.position !== undefined);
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
      <h2>Our moments</h2>
      <div className="lake-line" data-count={positioned ? 3 : visible.length}>
        {visible.map((photo, i) => (
          <button
            className="lake-photo"
            data-position={photo.position}
            style={
              positioned && photo.position !== undefined
                ? { gridColumn: (photo.position % 2) + 1 }
                : undefined
            }
            key={photo.src + i}
            onClick={() => show(photos.indexOf(photo))}
            type="button"
            aria-label={
              "Open photo " +
              (photo.position === undefined ? i + 1 : photo.position + 2) +
              ": " +
              photo.alt
            }
          >
            <Photograph photo={photo} />
          </button>
        ))}
      </div>
      {photos.length > 3 && (
        <button type="button" className="lake-action" onClick={() => show(0)}>
          View gallery
        </button>
      )}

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
            {index < photos.length ? index + 1 : 1} / {photos.length}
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
    <>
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
    </>
  );
}

function Calendar({
  event,
  zone,
  names,
  countdown,
}: {
  event: WeddingEvent;
  zone: string;
  names: string;
  countdown: boolean;
}) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date(event.startsAt));
  const number = (key: string) =>
    Number(parts.find((p) => p.type === key)?.value);
  const year = number("year"),
    month = number("month"),
    day = number("day");
  const first = new Date(Date.UTC(year, month - 1, 1));
  const start = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const date = formalWeddingDate(event.startsAt, zone);
  return (
    <Scene name="count" label="Wedding calendar">
      <p className="lake-label">Our wedding day</p>
      <h2>
        {first.toLocaleDateString("en-GB", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })}
      </h2>
      <div className="lake-month" aria-hidden="true">
        {Array.from("MTWTFSS", (letter, i) => (
          <b key={i}>{letter}</b>
        ))}
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            style={i === 0 ? { gridColumnStart: start + 1 } : undefined}
            data-circled={day === i + 1 || undefined}
          >
            {i + 1}
          </span>
        ))}
      </div>
      <time dateTime={event.startsAt}>
        {date.weekday}, {date.date} · {weddingTime(event.startsAt, zone)}
      </time>
      {countdown && <Clock key={event.startsAt} names={names} event={event} />}
    </Scene>
  );
}

function Reply({ slug, production }: { slug?: string; production?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className="lake-action"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        RSVP
      </button>
      <dialog ref={dialog} aria-label="Wedding RSVP">
        <button type="button" onClick={() => dialog.current?.close()}>
          Close
        </button>
        <MazhaRsvp liveSlug={slug} production={production} />
      </dialog>
    </>
  );
}
const subscribe = () => () => {};
export function Backwaters({
  invitation,
  privateDraftId,
  publishedCover,
  publishedGallery,
  liveRsvpSlug,
  productionRsvp,
  demoPhotos,
  heading,
  open,
}: MazhaProps & {
  heading: React.RefObject<HTMLHeadingElement | null>;
  open: boolean;
}) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const { couple, events, timeZone, mazha, hosts, welcomeNote, closingNote } =
    invitation;
  const ink = useId();
  const family = invitation.weddingStory;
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

  // Use the same scale for both partners and allow full names to wrap at spaces.
  const longestWord = Math.max(
    ...names.split(/\s+/).map((word) => Array.from(word).length),
  );
  const canReply =
    invitation.rsvp?.enabled &&
    Boolean(liveRsvpSlug || privateDraftId || demoPhotos);
  const longest = Math.max(
    couple.partnerOne.length,
    couple.partnerTwo.length + 1,
  );
  return (
    <div className="lake" inert={hydrated && !open}>
      <div className="lake-scroll">
        <Monsoon />
        <section className="lake-hero" aria-label="Wedding invitation">
          <div className="lake-intro">
            <svg width="0" height="0" aria-hidden="true" className="lake-ink">
              <defs>
                <filter id={ink} colorInterpolationFilters="sRGB">
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.58"
                    numOctaves="3"
                    result="grain"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="grain"
                    scale={longest > 14 ? 1 : 2.4}
                    xChannelSelector="R"
                    yChannelSelector="G"
                  />
                </filter>
              </defs>
            </svg>
            <h1
              tabIndex={-1}
              ref={heading}
              style={{
                fontSize: Math.min(26, Math.max(7, 146 / longest)) + "cqi",
                filter: `url(#${ink})`,
                lineHeight: longest > 12 ? 1.1 : 0.88,
              }}
            >
              <bdi>{couple.partnerOne}</bdi>{" "}
              <span>
                <i>&amp;</i>
                {"\u00a0"}
                <bdi>{couple.partnerTwo}</bdi>
              </span>
            </h1>
            {main && date && (
              <time className="lake-date" dateTime={main.startsAt}>
                {date.date}
              </time>
            )}
          </div>
          <div className="lake-vista" aria-hidden="true" />
        </section>
        <Scene name="formal" label="Formal invitation">
          <svg
            className="lake-lotus"
            viewBox="0 0 100 64"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            aria-hidden="true"
          >
            {[-62, -31, 0, 31, 62].map((a) => (
              <path
                key={a}
                transform={"rotate(" + a + " 50 54)"}
                d="M50 54 Q28 32 50 5 Q72 32 50 54Z"
              />
            ))}
            <path d="M15 58Q50 63 85 58" />
          </svg>
          <div className="lake-invitation">
            <p>{mazha?.blessing || "Together with our families,"}</p>
            {hosts?.length ? <p>{hosts.join(" · ")}</p> : null}
            <h2>
              {mazha?.heading || "we invite you to the wedding celebrations of"}
            </h2>
          </div>
          <div
            className="lake-couple"
            style={{
              fontSize: `clamp(1.6rem, ${Math.min(14, 142 / longestWord)}cqi, 5.25rem)`,
            }}
          >
            <p>
              <bdi>{couple.partnerOne}</bdi>{" "}
              {family?.partnerOne?.trim() && (
                <span dir="auto">{family.partnerOne}</span>
              )}
            </p>
            <i aria-hidden="true">&amp;</i>
            <p>
              <bdi>{couple.partnerTwo}</bdi>{" "}
              {family?.partnerTwo?.trim() && (
                <span dir="auto">{family.partnerTwo}</span>
              )}
            </p>
          </div>
          {welcomeNote && <p className="lake-note">{welcomeNote}</p>}
          <FamilyStory invitation={invitation} inlineFamilies />
        </Scene>
        <Ceremonies
          primary={main?.id}
          events={events}
          zone={timeZone}
          venue={venue}
        />
        {venue && (
          <Scene name="venue" label="Venue">
            <p className="lake-label">The venue</p>
            <h2>{venue.name}</h2>
            <address>{venue.address}</address>
            <p>{venue.arrivalNote}</p>
            <Directions venue={venue} />
            <AddressCopy venue={venue} />
          </Scene>
        )}
        <Story photos={photos} />
        {main && (
          <Calendar
            event={main}
            zone={timeZone}
            names={names}
            countdown={mazha?.countdown !== false}
          />
        )}
        <Scene
          name={canReply ? "reply" : "end"}
          label={canReply ? "Will you be there? RSVP" : "With love"}
        >
          <p className="lake-label">{names}</p>
          <h2>{canReply ? "Will you join us?" : "With love"}</h2>
          <p>{closingNote || "We’d love to have you with us."}</p>
          {canReply &&
            (hydrated ? (
              <Reply slug={liveRsvpSlug} production={productionRsvp} />
            ) : (
              <noscript>Enable JavaScript to reply.</noscript>
            ))}
          <footer>
            <span lang="ml">ഇനി ഒരുമിച്ച്</span>
          </footer>
        </Scene>
      </div>
    </div>
  );
}
