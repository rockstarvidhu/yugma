"use client";
import {
  Family,
  heroLocation,
  hasPlace,
  venueAddress,
  mainCeremony,
} from "../wedding-flow";
import { guestTracks } from "../guest-tracks";
import { InvitationOpening } from "@/invitations/renderer/InvitationOpening";
import { usePhoneSection } from "@/components/studio/phoneNavigation";

import { useState, useContext, useId, useRef, type CSSProperties } from "react";
import { resolveCoverPhoto, type CoverPhotoSource } from "@/lib/cover-photo";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import type { InvitationImage } from "@/types/invitation";
import type { InvitationTemplateProps } from "../types";
import { Doodle, Polaroid, ScribbledPreviewContext, type Slot } from "./art";
import { IllustratedHero } from "./IllustratedHero";
import { VenueDirections } from "@/components/invitation/VenueDirections";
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

export function ScribbledWithLove({
  invitation,
  embedded,
  gestureSoundtrack,
  privateDraftId,
  publishedCover,
  publishedPhotos,
  trustedImageOrigin,
  liveRsvpSlug,
}: InvitationTemplateProps) {
  const preview = useContext(ScribbledPreviewContext);
  const root = useRef<HTMLElement>(null);
  const ink = useRef<SVGSVGElement>(null);
  const editing = usePhoneSection() !== null;
  const [opened, setOpened] = useState(false);
  useScribbledMotion(
    root,
    ink,
    preview?.skipOpening,
    !embedded && !editing && !opened,
  );
  const id = useId();
  const storyId = `${id}-story`;
  const eventsId = `${id}-events`;
  const details = invitation.scribbled;
  const chronological = [...invitation.events].sort(
    (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
  );
  const events = details?.customEventOrder ? invitation.events : chronological;
  const showSlots = !!preview?.showPhotoSlots;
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
  const wedding = mainCeremony(invitation);
  const coverDate = wedding ? date.format(Date.parse(wedding.startsAt)) : null;
  const city = wedding?.venue.city || details?.city;
  const place = heroLocation(wedding?.venue, city);
  const first = chronological.at(0)?.startsAt;
  const last = chronological.at(-1)?.startsAt;
  const celebrationDates =
    first &&
    last &&
    date.format(Date.parse(first)) !== date.format(Date.parse(last))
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
  function privateOrTrustedPhoto(entry?: InvitationImage) {
    const assetId = privateDraftId && privatePhotoId(entry?.src);
    return entry && assetId
      ? { ...entry, src: draftMediaPath(privateDraftId, assetId) }
      : trustedPhoto(entry, trustedImageOrigin);
  }
  function photo(slot: Slot, canonical?: CoverPhotoSource) {
    return preview?.photos[slot] === undefined
      ? canonical
      : (preview.photos[slot] ?? undefined);
  }
  const storyPortrait = photo(
    "storyPortrait",
    publishedPhotos?.storyPortrait ??
      privateOrTrustedPhoto(details?.photos?.storyPortrait),
  );
  const storyDetail = photo(
    "storyDetail",
    publishedPhotos?.storyDetail ??
      privateOrTrustedPhoto(details?.photos?.storyDetail),
  );
  const namedGallery = (
    ["galleryPortrait", "gallerySunset", "galleryHands"] as const
  ).map((slot, index) => {
    const source = details?.photos?.[slot] ?? invitation.gallery?.[index];
    return {
      slot,
      image: photo(
        slot,
        publishedPhotos?.[slot] ?? privateOrTrustedPhoto(source),
      ),
      caption:
        preview?.photos[slot]?.caption ??
        publishedPhotos?.[slot]?.caption ??
        source?.caption,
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
    invitation.couple.partnerOne ||
    invitation.welcomeNote ||
    details?.storyEnding ||
    storyPortrait ||
    storyDetail ||
    showSlots,
  );
  const hasGallery = Boolean(
    namedGallery.some(({ image }) => image) ||
    remainingGallery.length ||
    showSlots,
  );
  const nextId = hasStory ? storyId : events.length ? eventsId : undefined;
  const Page = embedded ? "article" : "main";

  return (
    <Page className="swl-invitation" ref={root}>
      <InvitationOpening
        design="scribbled-with-love"
        couple={invitation.couple}
        embedded={embedded}
        soundtrack={
          invitation.music?.enabled === false
            ? undefined
            : (gestureSoundtrack ?? guestTracks["scribbled-with-love"])
        }
        onBegin={() => setOpened(true)}
      />
      <svg ref={ink} className="swl-ink" aria-hidden="true">
        <path clipPath={`url(#${id}-ink-safe)`} />
        <g />
        <defs>
          <clipPath id={`${id}-ink-safe`}>
            <path clipRule="evenodd" />
          </clipPath>
        </defs>
      </svg>
      <header className="swl-scene swl-hero" data-swl-scene="hero">
        <div className="swl-hero-inner">
          <Doodle name="heart-loop" className="swl-hero-heart" />
          {details?.annotation && (
            <p className="swl-script swl-annotation">{details.annotation}</p>
          )}
          <IllustratedHero
            caption={preview?.photos.cover?.caption ?? image?.caption}
            photo={
              details?.heroMode === "photo"
                ? photo("cover", coverPhoto)
                : undefined
            }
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
            {celebrationDates && <p className="swl-meta">{celebrationDates}</p>}
            {coverDate && (
              <p className="swl-meta">
                <Doodle name="calendar" /> {celebrationDates && "Wedding · "}
                {coverDate}
              </p>
            )}
            {place && (
              <p className="swl-meta">
                <Doodle name="pin" /> {place}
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
          <div
            className="swl-story-inner"
            data-photo-count={
              showSlots ? 2 : Number(!!storyPortrait) + Number(!!storyDetail)
            }
          >
            <h2 id={`${id}-story-title`} className="swl-script swl-underlined">
              {details?.storyHeading || (
                <>
                  Our <span>Story</span>
                </>
              )}
            </h2>
            <Family couple={invitation.couple} />
            {invitation.welcomeNote && (
              <p className="swl-story-first">{invitation.welcomeNote}</p>
            )}
            <Polaroid
              photo={storyPortrait}
              slot="storyPortrait"
              placeholder={showSlots}
              caption={
                preview?.photos.storyPortrait?.caption ??
                publishedPhotos?.storyPortrait?.caption ??
                details?.photos?.storyPortrait?.caption
              }
            />
            {details?.storyEnding && (
              <p className="swl-story-last">{details.storyEnding}</p>
            )}
            <Polaroid
              photo={storyDetail}
              slot="storyDetail"
              placeholder={showSlots}
              caption={
                preview?.photos.storyDetail?.caption ??
                publishedPhotos?.storyDetail?.caption ??
                details?.photos?.storyDetail?.caption
              }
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
                return (
                  <li
                    key={event.id}
                    data-swl-reveal
                    style={{ "--swl-row": Math.min(index, 2) } as CSSProperties}
                  >
                    <div className="swl-event-art">
                      {event.motif !== "none" && (
                        <Doodle
                          name={`event-${event.motif ?? "celebration"}`}
                        />
                      )}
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
                        {event.endsAt && (
                          <time dateTime={event.endsAt}>
                            {" "}
                            – {date.format(Date.parse(event.endsAt))} ·{" "}
                            {time.format(Date.parse(event.endsAt))}
                          </time>
                        )}
                      </p>

                      {event.location &&
                        event.location !== event.venue.name &&
                        event.location !== event.venue.address && (
                          <p>{event.location}</p>
                        )}
                      {event.description && <p>{event.description}</p>}
                      {event.dressCode && <p>Attire: {event.dressCode}</p>}
                      {hasPlace(event.venue) && (
                        <VenueDirections
                          key={JSON.stringify(event.venue)}
                          venue={{
                            ...event.venue,
                            address: venueAddress(event.venue),
                          }}
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
            <h2 className="swl-script swl-underlined">Wedding Venue</h2>
            <VenueDirections
              venue={{
                ...wedding.venue,
                address: venueAddress({ ...wedding.venue, city }),
              }}
            />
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
          <div
            className="swl-gallery-inner"
            data-photo-count={
              showSlots ? 3 : namedGallery.filter((entry) => entry.image).length
            }
          >
            {namedGallery
              .filter((entry) => showSlots || entry.image)
              .map(({ slot, image, caption }, index) => (
                <Polaroid
                  key={slot}
                  slot={
                    ["galleryPortrait", "gallerySunset", "galleryHands"][index]
                  }
                  photo={image}
                  caption={caption}
                  placeholder={showSlots}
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
        liveSlug={liveRsvpSlug}
      />
    </Page>
  );
}
