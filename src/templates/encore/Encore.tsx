"use client";

import { eventVenueLabel } from "../event-locality";
import { useCelebrationTrail } from "./useCelebrationTrail";
import { heroDetails } from "../ceremony";
import { kalyaniPhotoSlots } from "@/lib/invitation-schema";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import type { InvitationTemplateProps } from "../types";
import { useEffect, useMemo, useRef, useState } from "react";
import type { WeddingEvent } from "@/lib/invitation-schema";
import { venueDirections } from "@/lib/venue-directions";
import { BackgroundMusic } from "@/invitations/renderer/BackgroundMusic";
import { MazhaRsvp } from "../mazha/MazhaRsvp";
import {
  mazhaCalendar,
  remainingWeddingTime,
  weddingDate,
  weddingTime,
} from "../mazha/dates";
import type { Slot } from "../scribbled-with-love/art";
import {
  photoFraming,
  type ScribbledPhoto,
} from "../scribbled-with-love/photo-framing";
import { guestTracks } from "../guest-tracks";
import { encoreIllustrations } from "./sample";
import "./encore.css";

export type EncorePhotos = Partial<
  Record<Slot | "childhoodOne" | "childhoodTwo", ScribbledPhoto | null>
>;

function Countdown({ event, names }: { event: WeddingEvent; names: string }) {
  const [now, setNow] = useState<number>();
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const target = Date.parse(event.startsAt);
  const values = now ? remainingWeddingTime(target, now) : [];
  function saveDate() {
    const file = new Blob(
      [mazhaCalendar(event, names, new Date(), "Kalyani")],
      {
        type: "text/calendar;charset=utf-8",
      },
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "wedding.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <div className="encore-count">
      {(!now || target > now) && (
        <dl>
          {["Days", "Hours", "Minutes", "Seconds"].map((label, i) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{values[i]?.toString().padStart(2, "0") ?? "–"}</dd>
            </div>
          ))}
        </dl>
      )}
      <button className="encore-link" onClick={saveDate}>
        Add to calendar
      </button>
    </div>
  );
}

export function Encore({
  invitation,
  photos: previewPhotos,
  privateDraftId,
  publishedCover,
  publishedPhotos,
  liveRsvpSlug,
  productionRsvp,
  gestureSoundtrack,
  embedded = false,
  showPhotoSlots = false,
}: InvitationTemplateProps & {
  photos?: EncorePhotos;
  embedded?: boolean;
  showPhotoSlots?: boolean;
}) {
  const { couple, events, timeZone, scribbled: copy } = invitation;
  const photos = useMemo<EncorePhotos>(() => {
    if (previewPhotos) return previewPhotos;
    const resolved: EncorePhotos = {
      ...publishedPhotos,
      cover: publishedCover,
    };
    if (privateDraftId) {
      for (const slot of ["cover", ...kalyaniPhotoSlots] as const) {
        const photo =
          slot === "cover" ? invitation.coverImage : copy?.photos?.[slot];
        const id = privatePhotoId(photo?.src);
        if (photo && id)
          resolved[slot] = {
            ...photo,
            src: draftMediaPath(privateDraftId, id),
          };
      }
    }
    return resolved;
  }, [
    previewPhotos,
    publishedPhotos,
    publishedCover,
    privateDraftId,
    invitation.coverImage,
    copy?.photos,
  ]);
  const hero = heroDetails("kalyani", invitation)!;
  const wedding = hero.event;
  const date = hero.date;
  const portrait =
    photos.cover ?? photos.galleryPortrait ?? photos.storyPortrait;
  const hasAlbum =
    showPhotoSlots ||
    photos.galleryPortrait ||
    photos.gallerySunset ||
    photos.galleryHands;
  const hasLockets = portrait || photos.childhoodOne || photos.childhoodTwo;
  const names = couple.partnerOne + " & " + couple.partnerTwo;
  const [stage, setStage] = useState(embedded ? "open" : "closed");
  const [completedOpening, setCompletedOpening] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const startMusic = useRef<(() => void) | null>(null);
  const album = useRef<HTMLDialogElement>(null);
  const pages = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<Slot>();
  const opened = stage === "open";
  const trail = useCelebrationTrail(opened, events);
  useEffect(() => {
    if (
      !opened ||
      !pages.current ||
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.encoreReveal = "shown";
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    const targets = pages.current.querySelectorAll<HTMLElement>(
      ".encore-paper > p, h2, .encore-print, .encore-partner, .encore-count, .encore-lockets, .mazha-rsvp",
    );
    for (const target of targets) {
      if (target.dataset.encoreReveal === "shown") continue;
      target.dataset.encoreReveal = "waiting";
      observer.observe(target);
    }
    return () => observer.disconnect();
  }, [opened, events, photos, invitation.rsvp?.enabled]);

  function open() {
    if (stage === "closed") startMusic.current?.();
    if (
      stage === "playing" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !video.current
    ) {
      if (stage === "playing") video.current?.pause();
      setStage("open");
      return;
    }
    setStage("playing");
    video.current.play().catch(() => setStage("open"));
  }
  function photo(slot: Slot) {
    const item = photos[slot];
    if (!item && !showPhotoSlots) return null;
    return (
      <figure className={"encore-print swl-photo-" + slot}>
        {item ? (
          <button
            type="button"
            aria-label={"Enlarge " + item.alt}
            onClick={() => {
              setSelected(slot);
              album.current?.showModal();
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.src} alt={item.alt} style={photoFraming(item)} />
          </button>
        ) : (
          <span>Add a photo</span>
        )}
        {item?.caption && <figcaption>{item.caption}</figcaption>}
      </figure>
    );
  }
  const chosen = selected && photos[selected];
  return (
    <article className="encore">
      {!embedded && invitation.music?.enabled !== false && (
        <BackgroundMusic
          src={gestureSoundtrack ?? guestTracks.kalyani}
          activationRef={startMusic}
          preload={
            gestureSoundtrack?.startsWith("/media/") || !gestureSoundtrack
              ? "auto"
              : "none"
          }
          showControls={stage !== "closed"}
        />
      )}
      <header
        data-swl-scene="hero"
        className="encore-stage"
        data-intro={!embedded}
        data-opened={opened}
        data-intro-complete={completedOpening}
      >
        <div className="encore-arch">
          {!embedded && (
            <button
              data-playing={stage !== "closed"}
              data-opened={opened}
              className="encore-curtain"
              onClick={open}
              disabled={opened}
              aria-hidden={opened}
            >
              <video
                muted
                playsInline
                preload="none"
                ref={video}
                poster="/invitations/encore/sealed.webp"
                src="/invitations/encore/open.mp4"
                onEnded={() => {
                  setCompletedOpening(true);
                  setStage("open");
                }}
                onError={() => setStage("open")}
              />
              <span>{stage === "closed" ? "Open invitation" : "Skip"}</span>
            </button>
          )}
          {opened && (
            <div className="encore-type">
              <h1
                aria-label={names}
                style={{
                  fontSize:
                    Math.min(
                      16,
                      124 /
                        Math.max(
                          couple.partnerOne.length,
                          couple.partnerTwo.length,
                        ),
                    ) + "cqw",
                }}
              >
                <span>{couple.partnerOne}</span>
                <i>&amp;</i>
                <span>{couple.partnerTwo}</span>
              </h1>
            </div>
          )}
          {opened && <time dateTime={wedding.startsAt}>{date}</time>}
        </div>
        {opened && (
          <a className="encore-scroll" href="#encore-story">
            Scroll to explore ↓
          </a>
        )}
      </header>
      {opened && (
        <div className="encore-pages" ref={pages}>
          <section
            id="encore-story"
            data-swl-scene="story"
            className="encore-paper"
          >
            {(invitation.welcomeNote ||
              invitation.weddingStory?.text ||
              copy?.storyEnding ||
              photos.storyPortrait ||
              photos.storyDetail ||
              showPhotoSlots) && <h2>{copy?.storyHeading || "Our Story"}</h2>}
            {invitation.welcomeNote && <p>{invitation.welcomeNote}</p>}
            {invitation.weddingStory?.text && (
              <p>{invitation.weddingStory.text}</p>
            )}
            <div className="encore-pair">
              {photo("storyPortrait")}
              {photo("storyDetail")}
            </div>
            {copy?.storyEnding && <p>{copy.storyEnding}</p>}
            <div className="encore-family">
              <small>{copy?.announcement || "The wedding of"}</small>
              {(["partnerOne", "partnerTwo"] as const).map((key, i) => {
                const family = invitation.weddingStory?.[key]?.trim();
                return (
                  <div className="encore-partner" key={key}>
                    {i === 1 && <i aria-hidden="true">&amp;</i>}
                    <h3>
                      <bdi>{couple[key]}</bdi>
                    </h3>
                    {family && <p dir="auto">{family}</p>}
                  </div>
                );
              })}
            </div>
          </section>
          <section
            id="encore-events"
            className="encore-events"
            data-swl-scene="events"
          >
            <h2>The Celebrations</h2>
            <ol ref={trail}>
              {events.map((e) => (
                <li
                  key={e.id}
                  data-motif={e.motif}
                  data-yg-main={e.id === wedding.id || undefined}
                >
                  {e.motif !== "none" && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      className="encore-event-illustration"
                      src={encoreIllustrations[e.motif ?? "celebration"]}
                      alt=""
                    />
                  )}
                  <h3>{e.title}</h3>
                  <address>{eventVenueLabel(e.venue)}</address>
                  {e.description && <p>{e.description}</p>}
                  {e.dressCode && <p>{e.dressCode}</p>}
                  {e.venue.arrivalNote && <p>{e.venue.arrivalNote}</p>}
                  <a
                    className="encore-link"
                    href={venueDirections(e.venue).link}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Get directions <span aria-hidden="true">↗</span>
                  </a>
                  <time dateTime={e.startsAt}>
                    {weddingDate(e.startsAt, timeZone)}
                    {!copy?.dateOnlyEventIds?.includes(e.id) && (
                      <span>
                        {weddingTime(e.startsAt, timeZone)}
                        {e.endsAt && " – " + weddingTime(e.endsAt, timeZone)}
                      </span>
                    )}
                  </time>
                </li>
              ))}
            </ol>
            {!copy?.dateOnlyEventIds?.includes(wedding.id) && (
              <div className="encore-calendar">
                {copy?.annotation && <small>{copy.annotation}</small>}
                <h2>{date}</h2>
                <Countdown event={wedding} names={names} />
              </div>
            )}
          </section>
          {(hasAlbum || hasLockets) && (
            <section className="encore-gallery" data-swl-scene="gallery">
              {hasLockets && (
                <div className="encore-lockets">
                  {[portrait, photos.childhoodOne, photos.childhoodTwo].map(
                    (item, index) =>
                      item ? (
                        <div
                          key={index}
                          className={"encore-inset inset-" + index}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.src}
                            alt={item.alt}
                            style={photoFraming(item)}
                          />
                        </div>
                      ) : null,
                  )}
                </div>
              )}
              {hasAlbum && (
                <div className="encore-paper">
                  <h2>Our Album</h2>
                  {copy?.memoriesNote && <p>{copy.memoriesNote}</p>}
                  <div className="encore-pair">
                    {photo("galleryPortrait")}
                    {photo("gallerySunset")}
                    {photo("galleryHands")}
                  </div>
                </div>
              )}
            </section>
          )}
          <section className="encore-finale">
            {invitation.closingNote && <p>{invitation.closingNote}</p>}
            {invitation.rsvp?.enabled && (
              <>
                <small>RSVP</small>
                <h2>Will you join us?</h2>
                <MazhaRsvp
                  liveSlug={liveRsvpSlug}
                  production={productionRsvp}
                />
              </>
            )}
            <p>With love</p>
            <h2>{names}</h2>
            <a className="encore-link" href="#encore-story">
              Back to our story ↑
            </a>
          </section>
        </div>
      )}
      <dialog
        ref={album}
        aria-label="Wedding photograph"
        onClick={() => album.current?.close()}
      >
        {chosen && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={chosen.src} alt={chosen.alt} />
          </>
        )}
        <button type="button" aria-label="Close photograph">
          ×
        </button>
      </dialog>
    </article>
  );
}
