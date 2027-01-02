import Image from "next/image";
import { photoScale } from "@/lib/photo-framing";
import { heroDetails } from "../ceremony";
import { Cormorant_Garamond, Pinyon_Script } from "next/font/google";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { venueDirections } from "@/lib/venue-directions";
import type { WeddingVenue } from "@/lib/invitation-schema";
import type { InvitationTemplateProps } from "@/templates/types";
import { PhotoboothAlbum } from "./PhotoboothPhoto";
import { PhotoboothOpening } from "./PhotoboothOpening";
import {
  PHOTOBOOTH_SLOTS,
  VELVET_PORTRAITS,
  VELVET_SLOTS,
  photoboothPhotos,
} from "./content";
import "./photobooth.css";

const script = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  variable: "--bp-script",
  preload: false,
});
const body = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--bp-body",
  preload: false,
});

function EventCard({
  event,
  primary,
  heading,
  date,
  dateTime,
  time,
  venue,
}: {
  event: import("@/lib/invitation-schema").WeddingEvent;
  primary: boolean;
  heading: string;
  date: string;
  dateTime: string;
  time?: string;
  venue: WeddingVenue;
}) {
  return (
    <article
      className="bp-event"
      data-yg-main={primary || undefined}
      data-bp-reveal
    >
      <h2>{heading}</h2>
      <p className="bp-event-date">
        <time dateTime={dateTime}>{date}</time>
        {time && <span>{time}</span>}
      </p>
      <h3 dir="auto">{venue.name}</h3>
      <p dir="auto">{venue.address}</p>
      {event.location && <p>{event.location}</p>}
      {venue.arrivalNote && <p>{venue.arrivalNote}</p>}
      {event.description && <p>{event.description}</p>}
      {event.dressCode && <p>Dress code · {event.dressCode}</p>}
      <a
        className="bp-action"
        href={venueDirections(venue).link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${heading.toLowerCase()} location in Google Maps`}
      >
        Get directions ↗
      </a>
    </article>
  );
}

export function VowInVelvet({
  invitation,
  gestureSoundtrack,
  privateDraftId,
  publishedPhotos,
  embedded,
  demoPhotos = false,
}: InvitationTemplateProps & { demoPhotos?: boolean }) {
  const {
    couple,
    events,
    timeZone,
    scribbled: details,
    weddingStory,
  } = invitation;
  const names = [couple.partnerOne, couple.partnerTwo] as const;
  const hero = heroDetails("vow-in-velvet", invitation)!;
  const wedding = hero.event;
  const dateFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    dateStyle: "full",
  });
  const dayFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const timeFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    timeStyle: "short",
    hour12: true,
  });
  const weddingDate = dateFormat.format(new Date(wedding.startsAt));

  function resolvePhoto(slot: (typeof VELVET_SLOTS)[number]) {
    const image = details?.photos?.[slot];
    const id = privatePhotoId(image?.src);
    const photo =
      publishedPhotos?.[slot] ??
      (image && privateDraftId && id
        ? { ...image, src: draftMediaPath(privateDraftId, id) }
        : undefined);
    return photo;
  }
  const portraits = VELVET_PORTRAITS.map(resolvePhoto);
  const strip = PHOTOBOOTH_SLOTS.map((slot) => ({
    slot,
    photo: resolvePhoto(slot),
  }));
  const useSamples =
    demoPhotos && !strip.some((item) => item.photo) && !portraits.some(Boolean);
  const photos = strip.map((item) => ({
    ...item,
    fallback: useSamples
      ? photoboothPhotos[item.slot]
      : { src: "/studio-photo-placeholder.svg", alt: "Photo unavailable" },
  }));

  return (
    <PhotoboothOpening
      soundtrackSrc={gestureSoundtrack}
      className={`${script.variable} ${body.variable}`}
      names={names}
      connector="&"
      announcement={details?.announcement || "We’re getting married"}
      date={weddingDate}
      stripDate={dayFormat
        .format(new Date(wedding.startsAt))
        .replaceAll("/", ".")}
      dateTime={wedding.startsAt}
      photos={photos}
      embedded={embedded}
      music={invitation.music?.enabled !== false}
    >
      <section className="bp-story" aria-labelledby="bp-story-title">
        <h2 id="bp-story-title">Our Story</h2>
        <div className="bp-pair">
          {(["partnerOne", "partnerTwo"] as const).map((key, i) => {
            const photo =
              portraits[i] ??
              (useSamples ? photoboothPhotos.gallerySunset : undefined);
            const focal = portraits[i]?.focalPosition;
            return (
              <div key={key} data-bp-reveal>
                {photo && (
                  <div
                    className="bp-portrait"
                    data-sample={useSamples || undefined}
                  >
                    <Image
                      src={photo.src}
                      alt=""
                      fill
                      sizes={useSamples ? "768px" : "220px"}
                      unoptimized={!useSamples}
                      style={
                        focal
                          ? {
                              ...photoScale(focal),
                              objectPosition:
                                focal.x * 100 + "% " + focal.y * 100 + "%",
                            }
                          : undefined
                      }
                    />
                  </div>
                )}
                <h3 dir="auto">{couple[key]}</h3>
                {weddingStory?.[key] && <p dir="auto">{weddingStory[key]}</p>}
              </div>
            );
          })}
        </div>
        {weddingStory?.text && <p dir="auto">{weddingStory.text}</p>}
      </section>
      <section
        className="bp-events"
        id="photobooth-events"
        aria-label="Celebration details"
      >
        {events.map((event) => (
          <EventCard
            primary={event.id === wedding.id}
            event={event}
            key={event.id}
            heading={event.title}
            date={dateFormat.format(new Date(event.startsAt))}
            dateTime={event.startsAt}
            time={
              timeFormat.format(new Date(event.startsAt)) +
              (event.endsAt
                ? " – " + timeFormat.format(new Date(event.endsAt))
                : "")
            }
            venue={event.venue}
          />
        ))}
      </section>
      <section className="bp-album" aria-labelledby="bp-album-title">
        <div data-bp-reveal>
          <h2 id="bp-album-title" dir="auto">
            Our Photo Album
          </h2>
          <PhotoboothAlbum photos={photos} />
        </div>
      </section>
      <section className="bp-wishes" aria-labelledby="bp-wishes-title">
        <div className="bp-notes" data-bp-reveal>
          <h2 id="bp-wishes-title" dir="auto">
            With Love
          </h2>
          <p dir="auto">
            <bdi>{names[0]}</bdi> &amp; <bdi>{names[1]}</bdi>
          </p>
        </div>
      </section>
    </PhotoboothOpening>
  );
}
