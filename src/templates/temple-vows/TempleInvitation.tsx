"use client";

import { hasStoryNote } from "../GuestDetails";
import { photoScale } from "@/lib/photo-framing";
import { usePhoneSection } from "@/components/studio/phoneNavigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { preload } from "react-dom";
import { BackgroundMusic } from "@/invitations/renderer/BackgroundMusic";
import type { InvitationImage, WeddingEvent } from "@/types/invitation";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { venueDirections } from "@/lib/venue-directions";
import { weddingDate, weddingTime } from "../mazha/dates";
import type { InvitationTemplateProps } from "../types";
import {
  mainCeremony,
  TEMPLE_NAME,
  TEMPLE_PORTRAITS,
  templeSampleAlbum,
} from "./content";
import { TempleCoverCard, TempleOpening } from "./TempleOpening";
import "./temple.css";

function Scene({
  id,
  art,
  title,
  children,
}: {
  id?: string;
  art: "garden" | "album" | "shrine";
  title: string;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section
      id={id}
      className="tv-scene tv-chapter"
      data-art={art}
      aria-labelledby={titleId}
    >
      <div className="tv-scene-art" aria-hidden="true" />
      <div className="tv-chapter-copy">
        <header data-tv-reveal>
          <h2 id={titleId}>{title}</h2>
          <Ornament />
        </header>
        {children}
      </div>
    </section>
  );
}

function Ornament() {
  return (
    <span className="tv-ornament" aria-hidden="true">
      ✥
    </span>
  );
}
function EventProgramme({
  events,
  timeZone,
}: {
  events: WeddingEvent[];
  timeZone: string;
}) {
  return (
    <ol className="tv-events" role="list">
      {events.map((event) => (
        <li key={event.id} data-tv-reveal>
          <h3>{event.title}</h3>
          <p className="tv-event-time">
            <time dateTime={event.startsAt}>
              {weddingDate(event.startsAt, timeZone)}
              <br />
              {weddingTime(event.startsAt, timeZone)}
            </time>
            {event.endsAt && (
              <>
                {" "}
                –{" "}
                <time dateTime={event.endsAt}>
                  {weddingTime(event.endsAt, timeZone)}
                </time>
              </>
            )}
          </p>
          <p className="tv-venue">
            <strong>{event.venue.name}</strong>
            <br />
            {event.venue.address}
          </p>
          {[event.location, event.venue.arrivalNote, event.description].map(
            (text, i) => text && <p key={i}>{text}</p>,
          )}
          {event.dressCode && <p>Dress code · {event.dressCode}</p>}
          <a
            className="tv-directions"
            href={venueDirections(event.venue).link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={"Get directions to " + event.title}
          >
            Get directions ↗
          </a>
        </li>
      ))}
    </ol>
  );
}

function Moments({ photos }: { photos: readonly InvitationImage[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const start = useRef<number | null>(null);
  const selected = index === null ? undefined : photos[index];
  function move(step: number) {
    setIndex((i) => ((i ?? 0) + step + photos.length) % photos.length);
  }
  return (
    <>
      <div className="tv-album">
        {photos.map(({ src, alt, focalPosition }, i) => (
          <figure key={src + i} data-tv-reveal>
            <button
              type="button"
              aria-label={"View photo: " + alt}
              aria-haspopup="dialog"
              onClick={() => {
                setIndex(i);
                dialog.current?.showModal();
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- Private media and local previews. */}
              <img
                src={src}
                alt={alt}
                loading="lazy"
                decoding="async"
                style={
                  focalPosition && {
                    ...photoScale(focalPosition),
                    objectPosition:
                      focalPosition.x * 100 +
                      "% " +
                      focalPosition.y * 100 +
                      "%",
                  }
                }
              />
            </button>
          </figure>
        ))}
      </div>
      <dialog
        className="tv-viewer"
        aria-label="Our moments"
        ref={dialog}
        onClose={() => setIndex(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            move(e.key === "ArrowRight" ? 1 : -1);
          }
        }}
        onTouchStart={(e) => {
          start.current = e.touches.length === 1 ? e.touches[0].clientX : null;
        }}
        onTouchEnd={(e) => {
          if (start.current !== null) {
            const delta = e.changedTouches[0].clientX - start.current;
            if (Math.abs(delta) > 50) move(delta < 0 ? 1 : -1);
          }
          start.current = null;
        }}
      >
        <button
          type="button"
          aria-label="Close photo"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element -- Display original uploaded photo. */}
        {selected && <img src={selected.src} alt={selected.alt} />}
        {photos.length > 1 && (
          <div>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => move(-1)}
            >
              ←
            </button>
            <span aria-live="polite">
              {(index ?? 0) + 1} / {photos.length}
            </span>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => move(1)}
            >
              →
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}

export function TempleInvitation({
  invitation,
  embedded: isEmbedded,
  privateDraftId,
  publishedGallery,
  publishedCover,
  gestureSoundtrack,
  musicPosition,
  album,
  playIntro: withIntro = true,
}: InvitationTemplateProps & {
  album?: readonly InvitationImage[];
  playIntro?: boolean;
}) {
  const inPhone = usePhoneSection() !== null;
  const embedded = !inPhone && isEmbedded;
  const playIntro = !inPhone && withIntro;
  const [entered, setEntered] = useState(!playIntro);
  const openedByGuest = useRef(false);
  const startMusic = useRef<(() => void) | null>(null);
  const suite = useRef<HTMLElement>(null);
  const detailsId = useId();
  if (!embedded && playIntro) {
    preload("/templates/temple-vows/gateway.png", {
      as: "image",
      fetchPriority: "high",
    });
    preload("/templates/temple-vows/opening.png", {
      as: "image",
      media: "(prefers-reduced-motion: no-preference)",
    });
  }
  useEffect(() => {
    const content = suite.current;
    if (!entered || !content) return;
    if (openedByGuest.current) {
      openedByGuest.current = false;
      content.focus({ preventScroll: true });
    }
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          target.setAttribute("data-tv-visible", "");
          observer.unobserve(target);
        }
      },
      { rootMargin: "0px 0px 24px 0px" },
    );

    content.querySelectorAll("[data-tv-reveal]").forEach((item) => {
      // Leave content already on screen alone when the browser restores scroll.
      if (item.getBoundingClientRect().top >= window.innerHeight)
        observer.observe(item);
    });
    return () => observer.disconnect();
  }, [embedded, entered]);

  const { couple, temple, timeZone, weddingStory } = invitation;
  const partners = [
    {
      name: couple.partnerOne,
      family: weddingStory?.partnerOne?.trim(),
      bio: temple?.partnerOneBio,
    },
    {
      name: couple.partnerTwo,
      family: weddingStory?.partnerTwo?.trim(),
      bio: temple?.partnerTwoBio,
    },
  ];
  const hasFamily = partners.some((p) => p.family);
  const ceremony = mainCeremony(invitation);
  const names = couple.partnerOne + " & " + couple.partnerTwo;
  const cover = (
    <TempleOpening
      couple={couple}
      startsAt={ceremony.startsAt}
      timeZone={timeZone}
      detailsId={embedded ? undefined : detailsId}
      playIntro={playIntro && entered}
    />
  );

  if (embedded) return <div className="tv-suite tv-embedded">{cover}</div>;

  const coverId = privatePhotoId(invitation.coverImage?.src);
  const portrait =
    publishedCover ??
    (privateDraftId && coverId && invitation.coverImage
      ? {
          ...invitation.coverImage,
          src: draftMediaPath(privateDraftId, coverId),
        }
      : undefined);
  const gallery =
    publishedGallery ??
    album ??
    (invitation.gallery ?? []).flatMap((photo) => {
      const asset = privatePhotoId(photo.src);
      return privateDraftId && asset
        ? [{ ...photo, src: draftMediaPath(privateDraftId, asset) }]
        : [];
    });

  const moments = gallery.filter(
    (photo) => !TEMPLE_PORTRAITS.some((pos) => pos === photo.position),
  );
  const photos = portrait ? [portrait, ...moments] : moments;
  const portraits = TEMPLE_PORTRAITS.map((pos) =>
    gallery.find((photo) => photo.position === pos),
  );
  const demo = gallery === templeSampleAlbum && !portrait;
  const programme = (
    <section
      ref={suite}
      className="tv-suite tv-invitation"
      data-awaiting-entry={!entered || undefined}
      aria-label={`${TEMPLE_NAME} wedding invitation`}
      tabIndex={-1}
    >
      <section className="tv-scene tv-opening" aria-label="Invitation">
        {cover}
      </section>
      <Scene id={detailsId} art="garden" title="Wedding celebrations">
        <p className="tv-prose" data-tv-reveal>
          {invitation.welcomeNote ||
            "With the blessings of our families, we invite you to our wedding."}
        </p>
        <EventProgramme events={invitation.events} timeZone={timeZone} />
      </Scene>
      {(temple?.story ||
        temple?.partnerOneBio ||
        temple?.partnerTwoBio ||
        hasStoryNote(invitation) ||
        portraits.some(Boolean) ||
        demo) && (
        <Scene art="garden" title="Our story">
          <dl className="tv-partners" data-family={hasFamily || undefined}>
            {partners.map(({ name, family, bio }, i) => {
              const photo =
                portraits[i] ?? (demo ? templeSampleAlbum[2] : undefined);
              return (
                <div key={i} data-tv-reveal>
                  <dt>
                    {photo && (
                      <span
                        className="tv-portrait"
                        data-sample={demo || undefined}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- Private portraits. */}
                        <img
                          src={photo.src}
                          alt=""
                          loading="lazy"
                          style={
                            !demo && photo.focalPosition
                              ? {
                                  ...photoScale(photo.focalPosition),
                                  objectPosition:
                                    photo.focalPosition.x * 100 +
                                    "% " +
                                    photo.focalPosition.y * 100 +
                                    "%",
                                }
                              : undefined
                          }
                        />
                      </span>
                    )}
                    {name}
                  </dt>
                  {family && (
                    <dd className="tv-family" dir="auto">
                      {family}
                    </dd>
                  )}
                  {bio && <dd>{bio}</dd>}
                </div>
              );
            })}
          </dl>
          {[temple?.story, weddingStory?.text].map(
            (text, i) =>
              text && (
                <p className="tv-story tv-prose" data-tv-reveal key={i}>
                  {text}
                </p>
              ),
          )}
        </Scene>
      )}
      {photos.length > 0 && (
        <Scene art="album" title="Our moments">
          <Moments photos={photos} />
        </Scene>
      )}
      <Scene art="shrine" title="Blessings">
        <p className="tv-prose" data-tv-reveal>
          {invitation.closingNote ||
            "Your presence and blessings would mean the world to us."}
        </p>
        <div data-tv-reveal>
          <p className="tv-signature">{names}</p>
          {invitation.hosts?.length ? (
            <p>{invitation.hosts.join(" · ")}</p>
          ) : null}
        </div>
      </Scene>
    </section>
  );

  return (
    <div className="tv-experience">
      {gestureSoundtrack && invitation.music?.enabled !== false && (
        <BackgroundMusic
          src={gestureSoundtrack}
          activationRef={playIntro ? startMusic : undefined}
          positionRef={musicPosition}
          showControls={entered}
          preload="auto"
        />
      )}
      {!entered && (
        <>
          <section
            className="tv-suite tv-entry-screen"
            aria-label="Invitation cover"
          >
            <div className="tv-scene tv-entry-art">
              <TempleCoverCard names={names}>
                <button
                  className="tv-preview-action"
                  type="button"
                  onClick={() => {
                    startMusic.current?.();
                    openedByGuest.current = true;
                    setEntered(true);
                  }}
                >
                  Open invitation <span aria-hidden="true">→</span>
                </button>
              </TempleCoverCard>
            </div>
          </section>
          <noscript>
            <style>
              {
                ".tv-entry-screen{display:none}.tv-invitation[data-awaiting-entry]{display:grid}"
              }
            </style>
          </noscript>
        </>
      )}
      {programme}
    </div>
  );
}
