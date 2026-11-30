"use client";

import { useContext, useId, useRef, type CSSProperties } from "react";
import { resolveCoverPhoto, type CoverPhotoSource } from "@/lib/cover-photo";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import type { InvitationImage } from "@/types/invitation";
import type { InvitationTemplateProps } from "../types";
import { Doodle, Polaroid, ScribbledPreviewContext, type Slot } from "./art";
import { RsvpRehearsal } from "./RsvpRehearsal";
import { useScribbledMotion } from "./motion";
import "./scribbled.css";

function trustedPhoto(photo: InvitationImage | undefined, origin?: string) {
  if (!photo || !origin) return;
  try {
    const url = new URL(photo.src);
    if (
      url.origin === new URL(origin).origin &&
      !url.search &&
      !url.hash &&
      !url.username &&
      !url.password &&
      /^\/media\/invitations\/[\w-]+\.(?:avif|jpe?g|png|webp)$/i.test(
        url.pathname,
      )
    ) {
      return { ...photo, src: url.pathname };
    }
  } catch {
    return undefined;
  }
}

const ornaments = [
  ["leaf", "sage"],
  ["music", "rose"],
  ["rings", "ochre"],
];

export function ScribbledWithLove({
  invitation,
  embedded,
  privateDraftId,
  publishedCover,
  trustedImageOrigin,
}: InvitationTemplateProps) {
  const preview = useContext(ScribbledPreviewContext);
  const root = useRef<HTMLElement>(null);
  const ink = useRef<SVGSVGElement>(null);
  useScribbledMotion(root, ink);
  const id = useId();
  const storyId = `${id}-story`;
  const eventsId = `${id}-events`;
  const details = invitation.scribbled;
  const events = [...invitation.events].sort(
    (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
  );
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: invitation.timeZone,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = new Intl.DateTimeFormat("en-IN", {
    timeZone: invitation.timeZone,
    hour: "numeric",
    minute: "2-digit",
  });
  const first = events.at(0)?.startsAt;
  const last = events.at(-1)?.startsAt;
  const coverDate =
    first && last
      ? date
          .formatRange(Date.parse(first), Date.parse(last))
          .replace(/\s+/g, " ")
      : null;
  const hasTimes = events.some(
    (event) => !details?.dateOnlyEventIds?.includes(event.id),
  );

  const image = invitation.coverImage;
  const privateId = privateDraftId && privatePhotoId(image?.src);
  const coverPhoto =
    publishedCover ??
    (privateId && image
      ? { ...image, src: draftMediaPath(privateDraftId, privateId) }
      : (resolveCoverPhoto(image) ?? trustedPhoto(image, trustedImageOrigin)));
  function photo(slot: Slot, canonical?: CoverPhotoSource) {
    return preview?.photos[slot] === undefined
      ? canonical
      : (preview.photos[slot] ?? undefined);
  }
  const storyPortrait = photo(
    "storyPortrait",
    trustedPhoto(details?.photos?.storyPortrait, trustedImageOrigin),
  );
  const storyDetail = photo(
    "storyDetail",
    trustedPhoto(details?.photos?.storyDetail, trustedImageOrigin),
  );
  const namedGallery = (
    ["galleryPortrait", "gallerySunset", "galleryHands"] as const
  ).map((slot, index) => {
    const source = details?.photos?.[slot] ?? invitation.gallery?.[index];
    return {
      slot,
      image: photo(slot, trustedPhoto(source, trustedImageOrigin)),
      caption: source?.caption,
    };
  });
  const remainingGallery = (invitation.gallery ?? [])
    .slice(3)
    .flatMap((entry, index) => {
      const image = trustedPhoto(entry, trustedImageOrigin);
      return image
        ? [{ slot: `extra-${index}`, image, caption: entry.caption }]
        : [];
    });
  const hasStory = Boolean(
    invitation.welcomeNote ||
    details?.storyEnding ||
    storyPortrait ||
    storyDetail ||
    preview,
  );
  const hasGallery = Boolean(
    details?.memoriesNote ||
    namedGallery.some(({ image }) => image) ||
    remainingGallery.length ||
    preview,
  );
  const nextId = hasStory ? storyId : events.length ? eventsId : undefined;
  const Page = embedded ? "article" : "main";

  return (
    <Page className="swl-invitation" ref={root}>
      <svg ref={ink} className="swl-ink" aria-hidden="true">
        <path />
        <g />
      </svg>
      <header className="swl-scene swl-hero" data-swl-scene="hero">
        <div className="swl-hero-inner">
          <Doodle name="heart-loop" className="swl-hero-heart" />
          {details?.annotation && (
            <p className="swl-script swl-annotation">{details.annotation}</p>
          )}
          <Polaroid
            photo={photo("cover", coverPhoto)}
            slot="hero"
            priority
            placeholder
            caption={image?.caption}
          />
          <div className="swl-hero-copy">
            <h1
              className="swl-names"
              aria-label={`${invitation.couple.partnerOne} & ${invitation.couple.partnerTwo}`}
            >
              {[
                invitation.couple.partnerOne + " &",
                invitation.couple.partnerTwo,
              ].map((name, row) => (
                <span className="swl-name-line" key={row}>
                  {name.split(/(\s+)/).map((word, index) =>
                    /^\s+$/.test(word) ? (
                      word
                    ) : (
                      <span
                        className="swl-name-word"
                        key={index}
                        style={
                          {
                            "--swl-word": Math.min(7, row * 3 + index / 2),
                          } as CSSProperties
                        }
                      >
                        {word}
                      </span>
                    ),
                  )}
                </span>
              ))}
            </h1>
            {details?.announcement && (
              <p className="swl-announcement">{details.announcement}</p>
            )}
            {coverDate && (
              <p className="swl-meta">
                <Doodle name="calendar" /> {coverDate}
              </p>
            )}
            {details?.city && (
              <p className="swl-meta">
                <Doodle name="pin" /> {details.city}
              </p>
            )}
            {nextId && (
              <a
                className="swl-down"
                href={`#${nextId}`}
                aria-label={
                  hasStory ? "Read our story" : "View the celebrations"
                }
              >
                <Doodle name="arrow-down" />
              </a>
            )}
          </div>
        </div>
      </header>
      {hasStory && (
        <section
          id={storyId}
          className="swl-scene swl-story"
          data-swl-scene="story"
          data-swl-reveal
          aria-labelledby={`${id}-story-title`}
        >
          <div className="swl-story-inner">
            <h2 id={`${id}-story-title`} className="swl-script swl-underlined">
              Our <span>Story</span>
            </h2>
            {invitation.welcomeNote && (
              <p className="swl-story-first">{invitation.welcomeNote}</p>
            )}
            <Polaroid
              photo={storyPortrait}
              slot="storyPortrait"
              placeholder={!!preview}
              caption={details?.photos?.storyPortrait?.caption}
            />
            {details?.storyEnding && (
              <p className="swl-story-last">{details.storyEnding}</p>
            )}
            <Polaroid
              photo={storyDetail}
              slot="storyDetail"
              placeholder={!!preview}
              caption={details?.photos?.storyDetail?.caption}
            />
            <Doodle name="camera" className="swl-camera" />
          </div>
        </section>
      )}
      {events.length > 0 && (
        <section
          id={eventsId}
          className="swl-scene swl-events"
          data-swl-scene="events"
          data-swl-reveal
          aria-labelledby={`${id}-events-title`}
        >
          <h2 id={`${id}-events-title`} className="swl-script swl-underlined">
            The Big Days
          </h2>
          {hasTimes && (
            <p className="swl-zone">All times shown in {invitation.timeZone}</p>
          )}
          <div className="swl-itinerary">
            <ol role="list">
              {events.map((event, index) => {
                const instant = Date.parse(event.startsAt);
                const [icon, wash] = ornaments[index % ornaments.length];
                return (
                  <li
                    key={event.id}
                    data-swl-reveal
                    style={{ "--swl-row": Math.min(index, 2) } as CSSProperties}
                  >
                    <div className="swl-event-art">
                      <Doodle name={`brush-${wash}`} />
                      <Doodle name={icon} />
                    </div>
                    <div>
                      <h3 className="swl-script">{event.title}</h3>
                      <p className="swl-meta">
                        <Doodle name="calendar" />
                        <time dateTime={event.startsAt}>
                          {date.format(instant)}
                          {!details?.dateOnlyEventIds?.includes(event.id) &&
                            ` · ${time.format(instant).replace(/\s+/g, " ")}`}
                        </time>
                      </p>
                      <p className="swl-meta">
                        <Doodle name="pin" /> {event.venue.name}
                      </p>
                      {event.venue.address !== event.venue.name && (
                        <p>{event.venue.address}</p>
                      )}
                      {event.location &&
                        event.location !== event.venue.name &&
                        event.location !== event.venue.address && (
                          <p>{event.location}</p>
                        )}
                      {event.description && <p>{event.description}</p>}
                      {event.dressCode && <p>Attire: {event.dressCode}</p>}
                      {event.venue.mapsUrl && (
                        <a
                          className="swl-directions"
                          target="_blank"
                          rel="noopener noreferrer"
                          href={event.venue.mapsUrl}
                          aria-label={`Get directions to ${event.venue.name}, ${event.venue.address}`}
                        >
                          Get Directions ↗
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      )}
      {hasGallery && (
        <section
          className="swl-scene swl-gallery"
          data-swl-scene="gallery"
          data-swl-reveal
          aria-labelledby={`${id}-memories`}
        >
          <h2 className="swl-visually-hidden" id={`${id}-memories`}>
            Memories
          </h2>
          <div className="swl-gallery-inner">
            {namedGallery.map(({ slot, image, caption }) => (
              <Polaroid
                key={slot}
                slot={slot}
                photo={image}
                caption={caption}
                placeholder={!!preview}
              />
            ))}
            <Doodle name="heart" className="swl-gallery-heart" />
            <Doodle name="burst" className="swl-gallery-burst" />
            {details?.memoriesNote && <p>{details.memoriesNote}</p>}
          </div>
          {remainingGallery.length > 0 && (
            <div className="swl-gallery-extra">
              {remainingGallery.map(({ slot, image, caption }) => (
                <Polaroid
                  key={slot}
                  slot={slot}
                  photo={image}
                  caption={caption}
                />
              ))}
            </div>
          )}
        </section>
      )}
      <RsvpRehearsal
        note={invitation.closingNote}
        hosts={invitation.hosts}
        preview={preview?.rehearseRsvp === true}
      />
    </Page>
  );
}
