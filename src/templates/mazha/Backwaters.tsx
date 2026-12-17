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
import { BackgroundMusic } from "@/invitations/renderer/BackgroundMusic";
import type { MazhaProps } from "./MazhaInvitation";
import { privateSource, downloadCalendar } from "./MazhaSections";
import { MazhaRsvp } from "./MazhaRsvp";
import {
  mazhaEvents,
  remainingWeddingTime,
  weddingDate,
  weddingTime,
} from "./dates";
import "./lake.css";

const art = (id: string) => "/invitations/mazha/lake/" + id + ".webp";
type Photo = NonNullable<MazhaProps["demoPhotos"]>[number];
const wings = {
  formal: "02",
  venue: "04",
  story: "05",
  count: "06",
  reply: "07",
  end: "08",
};
function Scene({
  name,
  label,
  children,
}: {
  name: keyof typeof wings;
  label: string;
  children: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <section className={"lake-scene lake-" + name} aria-label={label}>
      {["left", "right"].map((side) => (
        <img
          key={side}
          loading="lazy"
          alt=""
          className={"lake-wing lake-" + side}
          src={art(wings[name] + "-" + side)}
        />
      ))}
      <div className="lake-panel">
        <img
          className="lake-plate"
          src={art(failed ? "fallback" : name)}
          loading="lazy"
          alt=""
        />
        {name === "end" && !failed && (
          <img
            alt="The couple drifting across the lake in a jasmine-decorated canoe"
            className="lake-boat"
            src={art("boat")}
            loading="lazy"
            onError={() => setFailed(true)}
          />
        )}
        <div className="lake-copy" data-ink="">
          {children}
        </div>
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
      <img
        src={art("header-band")}
        loading="lazy"
        alt="കല്യാണ വിശേഷങ്ങൾ · The Celebrations"
      />
      <p>All times in {zone}</p>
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
          const day = weddingDate(e.startsAt, zone);
          return (
            <li key={e.id} data-ink="">
              {e.motif !== "none" && (
                <img alt="" loading="lazy" src={art(motif)} data-art={motif} />
              )}
              <div>
                <h3>{e.title}</h3>
                <time dateTime={e.startsAt}>
                  {day}
                  <br />
                  {weddingTime(e.startsAt, zone)}
                </time>
                {e.endsAt && (
                  <time dateTime={e.endsAt}>
                    {" "}
                    –{" "}
                    {day !== weddingDate(e.endsAt, zone) &&
                      weddingDate(e.endsAt, zone) + " "}
                    {weddingTime(e.endsAt, zone)}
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
      <img loading="lazy" src={art("original-water-bank")} alt="" />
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
      <p className="lake-label">In frames</p>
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
            <img src={art("frame")} loading="lazy" alt="" />
          </button>
        ))}
      </div>
      <button type="button" className="lake-action" onClick={() => show(0)}>
        View gallery
      </button>
      {sample && <p>Fictional sample photographs</p>}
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
        <figure aria-live="polite">
          <Photograph key={current.src} photo={current} />
          <figcaption>
            {current.caption} · {index + 1} / {photos.length}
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
  gestureSoundtrack,
  musicPosition,
  embedded,
}: MazhaProps) {
  const root = useRef<HTMLElement>(null);
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const { couple, events, timeZone, mazha, hosts, welcomeNote, closingNote } =
    invitation;
  const main = events.length ? mazhaEvents(invitation).mainEvent : undefined;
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
        if (e.target.classList.contains("lake-end"))
          node?.toggleAttribute("data-evening", e.isIntersecting);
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
    <main ref={root} className="lake">
      {gestureSoundtrack && invitation.music?.enabled !== false && (
        <BackgroundMusic
          src={gestureSoundtrack}
          manual
          positionRef={musicPosition}
          preferenceKey={embedded || privateDraftId ? undefined : "mazha"}
        />
      )}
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
          <h1 className="lake-script">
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
        <p className="lake-label">{mazha?.blessing}</p>
        <p>
          {mazha?.heading ?? "We are delighted to invite you to the wedding of"}
        </p>
        <h2 className="lake-script">{names}</h2>
        {main && (
          <time dateTime={main.startsAt}>
            {weddingDate(main.startsAt, timeZone)} ·{" "}
            {weddingTime(main.startsAt, timeZone)}
          </time>
        )}
        <p>{venue?.name}</p>
        <p>{hosts?.join(" · ")}</p>
        <p>{welcomeNote}</p>
      </Scene>
      <Ceremonies events={events} zone={timeZone} />
      {venue && (
        <Scene name="venue" label="Venue">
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
        <p>{closingNote}</p>
        <Link prefetch={false} href="/">
          Made with YUGMA
        </Link>
      </Scene>
    </main>
  );
}
