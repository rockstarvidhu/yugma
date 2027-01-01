"use client";

import {
  FamilyStory,
  GuestLinks,
  AddressCopy,
  hasStoryNote,
} from "../GuestDetails";
import { heroDetails } from "../ceremony";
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
import { mainCeremony, TEMPLE_NAME } from "./content";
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
  featured,
  heading = "Event flow",
  timeZone,
  actions,
}: {
  events: WeddingEvent[];
  featured?: WeddingEvent;
  heading?: string;
  timeZone: string;
  actions?: ReactNode;
}) {
  const ceremony = featured ?? events[0];
  if (!ceremony) return actions;
  const date = weddingDate(ceremony.startsAt, timeZone);
  const directions = venueDirections(ceremony.venue).link;
  return (
    <>
      <div className="tv-wedding-details" data-tv-reveal>
        <p className="tv-formal-date">
          <time dateTime={ceremony.startsAt}>{date}</time>
        </p>
        <p className="tv-venue">
          <a href={directions} target="_blank" rel="noreferrer">
            {ceremony.venue.name}
          </a>
          <br />
          {ceremony.venue.address}
        </p>
        {ceremony.venue.arrivalNote && <p>{ceremony.venue.arrivalNote}</p>}
        <AddressCopy venue={ceremony.venue} />
      </div>
      <div className="tv-programme">
        <h3 data-tv-reveal>{heading}</h3>
        <ol className="tv-events" role="list">
          {events.map((event) => {
            const eventDate = weddingDate(event.startsAt, timeZone);
            const eventDirections = venueDirections(event.venue).link;
            const differentVenue =
              event.venue.name !== ceremony.venue.name ||
              event.venue.address !== ceremony.venue.address ||
              eventDirections !== directions;
            return (
              <li
                key={event.id}
                data-tv-reveal
                data-yg-main={event.id === featured?.id || undefined}
              >
                <h4>{event.title}</h4>
                <p className="tv-event-time">
                  <time dateTime={event.startsAt}>
                    {eventDate !== date && eventDate + " · "}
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
                {event.description && <p>{event.description}</p>}
                {differentVenue && (
                  <p>
                    <a href={eventDirections} target="_blank" rel="noreferrer">
                      {event.venue.name}
                    </a>
                    {event.venue.address !== ceremony.venue.address && (
                      <>
                        <br />
                        {event.venue.address}
                      </>
                    )}
                  </p>
                )}
                {differentVenue && (
                  <>
                    {event.venue.arrivalNote && (
                      <p>{event.venue.arrivalNote}</p>
                    )}
                    <AddressCopy venue={event.venue} />
                  </>
                )}
                {event.location && <p>{event.location}</p>}
                {event.dressCode && <p>Dress code · {event.dressCode}</p>}
              </li>
            );
          })}
        </ol>
        {actions}
      </div>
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
  eventFlowAction,
  eventPageAction,
  albumAction,
  playIntro: withIntro = true,
}: InvitationTemplateProps & {
  album?: readonly InvitationImage[];
  eventFlowAction?: (pageId?: string) => ReactNode;
  eventPageAction?: ReactNode;
  albumAction?: ReactNode;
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
  const hero = heroDetails("temple-vows", invitation)!;
  const names = couple.partnerOne + " & " + couple.partnerTwo;
  const cover = (
    <TempleOpening
      couple={couple}
      startsAt={ceremony.startsAt}
      ceremonyTime={hero.time}
      place={hero.place}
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

  const photos = portrait ? [portrait, ...gallery] : gallery;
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
      <div className="tv-shortcuts">
        <GuestLinks target={detailsId} venue={ceremony.venue} />
      </div>

      <Scene id={detailsId} art="garden" title="Wedding celebrations">
        {invitation.welcomeNote && (
          <p className="tv-prose" data-tv-reveal>
            {invitation.welcomeNote}
          </p>
        )}
        <EventProgramme
          events={invitation.events.filter((event) => !event.templePageId)}
          featured={ceremony}
          heading="Ceremony details"
          timeZone={timeZone}
          actions={
            (eventFlowAction || eventPageAction) && (
              <div className="tv-event-actions">
                {eventFlowAction?.()}
                {eventPageAction}
              </div>
            )
          }
        />
      </Scene>

      {temple?.eventPages?.map((page) => {
        const events = invitation.events.filter(
          (event) => event.templePageId === page.id,
        );
        const title = page.title || events[0]?.title;
        if (!title) return null;
        return (
          <Scene key={page.id} art="garden" title={title}>
            <EventProgramme
              events={events}
              timeZone={timeZone}
              actions={eventFlowAction?.(page.id)}
            />
          </Scene>
        );
      })}

      {(temple?.story ||
        temple?.partnerOneBio ||
        temple?.partnerTwoBio ||
        hasStoryNote(invitation)) && (
        <Scene art="garden" title="Our story">
          {temple?.story && (
            <p className="tv-story tv-prose" data-tv-reveal>
              {temple.story}
            </p>
          )}
          <FamilyStory invitation={invitation} inlineFamilies />
          {(hasFamily || temple?.partnerOneBio || temple?.partnerTwoBio) && (
            <dl
              className="tv-partners"
              data-tv-reveal
              data-family={hasFamily || undefined}
            >
              {partners.map(
                ({ name, family, bio }, index) =>
                  (hasFamily || bio) && (
                    <div key={index}>
                      <dt>{name}</dt>
                      {family && (
                        <dd className="tv-family" dir="auto">
                          {family}
                        </dd>
                      )}
                      {bio && <dd>{bio}</dd>}
                    </div>
                  ),
              )}
            </dl>
          )}
        </Scene>
      )}

      {photos.length > 0 && (
        <Scene art="album" title="Our moments">
          <div className="tv-album">
            {photos.map(({ src, alt, focalPosition }, index) => (
              <figure key={`${src}-${index}`} data-tv-reveal>
                <a
                  href={src}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open photo: ${alt}`}
                >
                  {/* Private and local preview images bypass the remote image optimizer. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={alt}
                    loading="lazy"
                    decoding="async"
                    style={
                      focalPosition && {
                        ...photoScale(focalPosition),
                        objectPosition: `${focalPosition.x * 100}% ${focalPosition.y * 100}%`,
                      }
                    }
                  />
                </a>
              </figure>
            ))}
          </div>
          {albumAction}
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
