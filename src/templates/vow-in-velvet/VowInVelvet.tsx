import { Family, hasPlace, venueAddress, WeddingPlace } from "../wedding-flow";
import { Cormorant_Garamond, Pinyon_Script } from "next/font/google";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { venueDirections } from "@/lib/venue-directions";
import type { WeddingVenue } from "@/lib/invitation-schema";
import type { InvitationTemplateProps } from "@/templates/types";
import { PhotoboothAlbum } from "./PhotoboothPhoto";
import { PhotoboothOpening } from "./PhotoboothOpening";
import { PHOTOBOOTH_SLOTS, photoboothPhotos } from "./content";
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
  heading,
  date,
  dateTime,
  time,
  venue,
  description,
}: {
  heading: string;
  date: string;
  dateTime: string;
  time?: string;
  venue: WeddingVenue;
  description?: string;
}) {
  return (
    <article className="bp-event" data-bp-reveal>
      <h2>{heading}</h2>
      <p className="bp-event-date">
        <time dateTime={dateTime}>{date}</time>
        {time && <span>{time}</span>}
      </p>
      <h3 dir="auto">{venue.name}</h3>
      <p dir="auto">{venueAddress(venue)}</p>
      <p>{description}</p>
      {hasPlace(venue) && (
        <a
          className="bp-action"
          href={venueDirections(venue).link}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${heading.toLowerCase()} location in Google Maps`}
        >
          Open Google Maps
        </a>
      )}
    </article>
  );
}

export function VowInVelvet({
  invitation,
  gestureSoundtrack,
  privateDraftId,
  publishedPhotos,
  embedded,
}: InvitationTemplateProps) {
  const {
    couple,
    events,
    timeZone,
    scribbled: details,
    welcomeNote,
    closingNote,
  } = invitation;
  const names = [couple.partnerOne, couple.partnerTwo] as const;
  const wedding =
    events.find((event) => event.motif !== "reception") ?? events[0];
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

  const photos = PHOTOBOOTH_SLOTS.map((slot) => {
    const image = details?.photos?.[slot];
    const id = privatePhotoId(image?.src);
    const photo =
      publishedPhotos?.[slot] ??
      (image && privateDraftId && id
        ? { ...image, src: draftMediaPath(privateDraftId, id) }
        : undefined);
    return { slot, photo, fallback: photoboothPhotos[slot] };
  });

  return (
    <PhotoboothOpening
      soundtrackSrc={gestureSoundtrack}
      className={`${script.variable} ${body.variable}`}
      names={names}
      venue={wedding.venue}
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
      <section
        className="bp-events"
        id="photobooth-events"
        aria-label="Celebration details"
      >
        <article className="bp-event" data-bp-reveal>
          <h2>Our Story</h2>
          <Family couple={couple} />
        </article>
        {events.map((event) => (
          <EventCard
            key={event.id}
            heading={event.title}
            date={dateFormat.format(new Date(event.startsAt))}
            dateTime={event.startsAt}
            time={timeFormat.format(new Date(event.startsAt))}
            venue={event.venue}
            description={event.description}
          />
        ))}
        <article className="bp-event" data-bp-reveal>
          <WeddingPlace venue={wedding.venue} />
        </article>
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
            {welcomeNote || "We look forward to celebrating with you."}
          </p>
          {closingNote && (
            <p className="bp-family-wishes" dir="auto">
              {closingNote}
            </p>
          )}
        </div>
      </section>
    </PhotoboothOpening>
  );
}
