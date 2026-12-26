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

const art = (id: string) => "/invitations/mazha/lake/" + id + ".webp";
type Photo = NonNullable<MazhaProps["demoPhotos"]>[number];
const layer = (id: string) => "/invitations/mazha/" + id + ".webp";
type Chapter = "formal" | "venue" | "story" | "count" | "reply" | "end";

// One stationary lake behind the entire invitation, including expanded form fields.
// Measure relative to its own scrollport so studio and phone previews also work.
function useJourney(
  root: React.RefObject<HTMLDivElement | null>,
  open: boolean,
) {
  useEffect(() => {
    const node = root.current;
    if (!open || !node || typeof window.matchMedia !== "function") return;
    const vista = node.querySelector<HTMLElement>(".lake-vista");
    if (!vista) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function paint() {
      frame = 0;
      if (!node || !vista) return;
      const { top, height } = vista.getBoundingClientRect();
      if (!height) return;
      function progress(selector: string, start: number, distance: number) {
        const rect = node?.querySelector(selector)?.getBoundingClientRect();
        if (!rect) return 0;
        const x = Math.max(
          0,
          Math.min(1, (start - (rect.top - top) / height) / distance),
        );
        return x * x * (3 - 2 * x);
      }
      const arrival = progress(
        ".lake-venue, .lake-story, .lake-count, .lake-reply, .lake-end",
        1.25,
        1.1,
      );
      const evening = progress(
        ".lake-count, .lake-reply, .lake-end",
        1.84,
        1.55,
      );
      const night = progress(".lake-reply, .lake-end", 1, 1.1);
      const journey = progress(".lake-formal", 1, 3);
      const set = (key: string, value: number) =>
        vista.style.setProperty("--" + key, value.toFixed(3));
      set("shore", arrival);
      set("evening", evening);
      set("night", night);
      set("drift", reduced.matches ? 0 : journey);
      set("pan", reduced.matches ? 0.4 : evening);
    }
    function request() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    const ro =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(request);
    ro?.observe(node);
    ro?.observe(vista);
    window.addEventListener("scroll", request, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", request);
    reduced.addEventListener("change", request);
    paint();
    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      window.removeEventListener("scroll", request, true);
      window.removeEventListener("resize", request);
      reduced.removeEventListener("change", request);
    };
  }, [root, open]);
}

function Vista() {
  return (
    <div className="lake-vista" aria-hidden="true">
      <div className="lake-water" />
      <div className="lake-shore">
        <img src={art("shore")} alt="" decoding="async" fetchPriority="low" />
        <svg className="lake-flock" viewBox="0 0 150 54">
          <path d="M0 20q9 -1 14 5q6 -8 17 -9q-13 5 -17 13q-5 -7 -14 -9M57 5q7 0 11 4q4 -7 13 -9q-8 4 -13 13q-4 -6 -11 -8M98 38q6 -1 11 4q5 -6 14 -6q-10 3 -14 9q-4 -5 -11 -7M131 18q5 0 9 3q4 -5 10 -5q-7 3 -10 8q-3 -4 -9 -6" />
        </svg>
      </div>
      <div className="lake-dusk" />
      <div className="lake-weather" />
      <div className="lake-rings">
        <i />
        <i />
        <i />
        <i />
      </div>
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
}: {
  events: WeddingEvent[];
  zone: string;
}) {
  if (!events.length) return null;
  return (
    <section className="lake-steps" aria-label="Celebrations">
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
                <div
                  className="lake-vessel"
                  data-art={motif}
                  aria-hidden="true"
                >
                  <img
                    alt=""
                    loading="lazy"
                    src={layer(
                      motif === "wedding"
                        ? "wedding-nilavilakku-kasavu"
                        : motif === "custom-jasmine"
                          ? "jasmine-branch"
                          : motif === "reception"
                            ? "reception-lanterns"
                            : motif,
                    )}
                  />
                  <img alt="" loading="lazy" src={layer("canoe-jasmine")} />
                </div>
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
        focal && { objectPosition: focal.x * 100 + "% " + focal.y * 100 + "%" }
      }
      onError={() => setFailed(true)}
    />
  );
}
function Story({ photos, sample }: { photos: Photo[]; sample: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const swipe = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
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
      <h2>Our Story</h2>
      <div className="lake-line">
        {photos.slice(0, 3).map((photo, i) => (
          <button
            className="lake-photo"
            key={photo.src + i}
            onClick={() => show(i)}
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
      {sample && <small>Fictional sample photographs</small>}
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
  useJourney(root, open);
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
      <Vista />
      <section className="lake-hero" aria-label="Wedding invitation">
        <picture>
          <source media="(min-aspect-ratio: 6/5)" srcSet={art("hero-right")} />
          <img
            fetchPriority="high"
            className="lake-couple"
            src={art("hero")}
            alt="A couple sheltering under an umbrella on the Kerala backwaters"
          />
        </picture>
        <div data-ink="" className="lake-intro">
          <p className="lake-label">Together with our families</p>
          <div className="lake-title">
            <img src={art("title")} lang="ml" alt="ഒരു കുടക്കീഴിൽ" />
            {["left", "right", "small"].map((s) => (
              <img key={s} alt="" src={art(s)} />
            ))}
          </div>
          <h1 className="lake-script" tabIndex={-1} ref={heading}>
            {names.split(" ").map((word, i) => (
              <span
                key={i}
                style={{ animationDelay: Math.min(i, 8) * 75 + "ms" }}
              >
                {word}{" "}
              </span>
            ))}
          </h1>
          <p className="lake-label">Are getting married</p>
        </div>
      </section>
      <Scene name="formal" label="Formal invitation">
        <img className="lake-jasmine" alt="" src={layer("jasmine-branch")} />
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
      {venue && (
        <Scene name="venue" label="Venue">
          <p className="lake-label">The wedding venue</p>
          <h2>{venue.name}</h2>
          <address>{venue.address}</address>
          <p>{venue.arrivalNote}</p>
          <Directions venue={venue} />
          {cover && (
            <div className="lake-cover">
              <Photograph photo={cover} key={cover.src} />
            </div>
          )}
        </Scene>
      )}
      <Story photos={photos} sample={!!demoPhotos} />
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
      <Scene
        name="end"
        label="ഇനി ഒരുമിച്ച് · Thank you for being a part of our story"
      >
        <h2 lang="ml">ഇനി ഒരുമിച്ച്</h2>
        <p className="lake-script">{names}</p>
        <div className="lake-crossing">
          <img
            className="lake-boat"
            alt="The couple drifting across the lake in a jasmine-decorated canoe"
            src={art("boat")}
            loading="lazy"
          />
          <img
            className="lake-folded"
            alt=""
            src={layer("closed-umbrella")}
            loading="lazy"
          />
        </div>
        <p>{closingNote}</p>
        <Link prefetch={false} href="/">
          Made with YUGMA
        </Link>
      </Scene>
    </div>
  );
}
