import {
  Family,
  heroLocation,
  hasPlace,
  venueAddress,
  WeddingPlace,
} from "../wedding-flow";
import { Cormorant_Garamond, Mrs_Saint_Delafield } from "next/font/google";
import type { ReactNode } from "react";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { venueDirections } from "@/lib/venue-directions";
import type { InvitationImage, WeddingEvent } from "@/lib/invitation-schema";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import type { InvitationTemplateProps } from "@/templates/types";
import { TerraceAlbum, TerracePhoto } from "./TerracePhoto";
import { TerraceOpening } from "./TerraceOpening";
import { WeddingCountdown } from "./WeddingCountdown";
import {
  TERRACE_GALLERY_SLOTS,
  defaultAttire,
  terraceGallery,
  terraceCover,
  terraceWideCover,
} from "./content";
import "./invitation.css";
import "./opening.css";

const script = Mrs_Saint_Delafield({
  subsets: ["latin"],
  weight: "400",
  variable: "--terrace-script",
  preload: false,
});
const body = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--terrace-body",
  preload: false,
});

function EventCard({
  event,
  date,
  time,
}: {
  event: WeddingEvent;
  date: string;
  time: string;
}) {
  const { venue } = event;
  const reception =
    event.motif === "reception" || /\breception\b/i.test(event.title);
  return (
    <article className="terrace-event" data-terrace-reveal>
      <svg
        width="37"
        height="28"
        viewBox="0 0 40 30"
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
      >
        {reception ? (
          <path d="M7 4h11l-2 10a4 4 0 0 1-8 0L7 4Zm21 18 4 5m-8 0h9M12 18v9m-5 0h10M7 9h10m9-5 10 4-5 9a4 4 0 0 1-7-3l2-10Zm-1 5 9 4" />
        ) : (
          <>
            <circle cx="15" cy="17" r="9" />
            <circle cx="25" cy="17" r="9" />
            <path d="m11 8 4-5 4 5" />
          </>
        )}
      </svg>
      <h3 dir="auto">{event.title}</h3>
      <time dateTime={event.startsAt}>
        {date} <span aria-hidden="true">·</span> {time}
      </time>
      <div>
        <p className="terrace-venue" dir="auto">
          {venue.name}
        </p>
        <p dir="auto">{venueAddress(venue)}</p>
      </div>
      {event.description && <p dir="auto">{event.description}</p>}
      {event.location && <p dir="auto">{event.location}</p>}
      {event.dressCode && <p dir="auto">{event.dressCode}</p>}
      {venue.arrivalNote && <p dir="auto">{venue.arrivalNote}</p>}
      {hasPlace(venue) && (
        <a
          className="terrace-map"
          href={venueDirections(venue).link}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${event.title.toLowerCase()} location in Google Maps`}
        >
          Open Google Maps
        </a>
      )}
    </article>
  );
}

function privatePhoto(
  image: InvitationImage | undefined,
  draftId: string | undefined,
): (CoverPhotoSource & { caption?: string }) | undefined {
  const id = privatePhotoId(image?.src);
  return image && draftId && id
    ? { ...image, src: draftMediaPath(draftId, id) }
    : undefined;
}

export function TerraceInvitation({
  invitation,
  gestureSoundtrack,
  privateDraftId,
  publishedCover,
  publishedPhotos,
  embedded,
  previewActions,
}: InvitationTemplateProps & { previewActions?: ReactNode }) {
  const {
    couple,
    events,
    timeZone,
    scribbled,
    terrace,
    welcomeNote,
    closingNote,
    hosts,
  } = invitation;
  const names = [couple.partnerOne, couple.partnerTwo] as const;
  const schedule = terrace?.customEventOrder
    ? events
    : [...events].sort(
        (first, second) =>
          Date.parse(first.startsAt) - Date.parse(second.startsAt),
      );
  const wedding =
    events.find(
      (event) =>
        event.motif === "wedding-rings" || event.motif === "ceremony-arch",
    ) ??
    events.find((event) =>
      /^(?:the )?wedding(?: ceremony)?$/i.test(event.title),
    ) ??
    events.find(
      (event) =>
        event.motif !== "reception" && !/\breception\b/i.test(event.title),
    ) ??
    events[0];
  const startsAt = new Date(wedding.startsAt);
  const dateFormat = new Intl.DateTimeFormat("en-IN", {
    timeZone,
    dateStyle: "full",
  });
  const coverDate = new Intl.DateTimeFormat("en-IN", {
    timeZone,
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(startsAt);
  const timeFormat = new Intl.DateTimeFormat("en-IN", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
  const cover =
    publishedCover ?? privatePhoto(invitation.coverImage, privateDraftId);
  const storyPhoto =
    publishedPhotos?.storyPortrait ??
    privatePhoto(scribbled?.photos?.storyPortrait, privateDraftId);
  const photos = TERRACE_GALLERY_SLOTS.map((slot) => ({
    slot,
    photo:
      publishedPhotos?.[slot] ??
      privatePhoto(scribbled?.photos?.[slot], privateDraftId),
    fallback: terraceGallery[slot],
  }));
  const attire = terrace?.attire ?? defaultAttire;
  const coupleNames = (
    <>
      <bdi>{names[0]}</bdi> <span>&amp;</span> <bdi>{names[1]}</bdi>
    </>
  );

  return (
    <article
      className={`terrace-letter ${script.variable} ${body.variable}`}
      data-display-font={terrace?.displayFont}
      data-body-font={terrace?.bodyFont}
      data-embedded={embedded || undefined}
    >
      <TerraceOpening
        soundtrackSrc={gestureSoundtrack}
        embedded={embedded}
        music={!embedded && invitation.music?.enabled !== false}
      >
        <section
          className="terrace-hero"
          id="terrace-cover"
          aria-labelledby="terrace-title"
        >
          <TerracePhoto
            photo={cover}
            fallback={terraceCover}
            landscapeFallback={terraceWideCover}
            eager
            sizes="100vw"
          />
          <header className="terrace-cover-heading">
            <h1 id="terrace-title" tabIndex={-1}>
              Save <em>the</em> Date
            </h1>
            <time className="terrace-cover-date" dateTime={wedding.startsAt}>
              {coverDate}
            </time>
            <p>{heroLocation(wedding.venue)}</p>
          </header>
          <div className="terrace-cover-footer">
            <p className="terrace-names">{coupleNames}</p>
            <WeddingCountdown
              key={wedding.startsAt}
              startsAt={wedding.startsAt}
            />
            <a className="terrace-cover-link" href="#terrace-story">
              Wedding details <span aria-hidden="true">↓</span>
            </a>
          </div>
        </section>

        <div className="terrace-details">
          <section
            className="terrace-story terrace-panel"
            id="terrace-story"
            aria-labelledby="terrace-story-title"
          >
            <div className="terrace-story-grid" data-terrace-reveal>
              <figure>
                <div className="terrace-story-photo">
                  <TerracePhoto
                    photo={storyPhoto}
                    fallback={terraceGallery.galleryPortrait}
                    sizes="(max-width: 690px) 86vw, 440px"
                  />
                </div>
                {storyPhoto?.caption && (
                  <figcaption dir="auto">{storyPhoto.caption}</figcaption>
                )}
              </figure>
              <div>
                <h2 id="terrace-story-title">
                  Our <em>Story</em>
                </h2>
                <Family couple={couple} />
                {terrace?.story && (
                  <p className="terrace-note" dir="auto">
                    {terrace.story}
                  </p>
                )}
              </div>
            </div>
          </section>

          <section
            className="terrace-celebration terrace-panel"
            id="terrace-celebration"
            aria-labelledby="terrace-events-title"
          >
            <h2 id="terrace-events-title" data-terrace-reveal>
              The <em>Celebration</em>
            </h2>
            <div className="terrace-events">
              {schedule.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  date={dateFormat.format(new Date(event.startsAt))}
                  time={timeFormat.format(new Date(event.startsAt))}
                />
              ))}
            </div>

            {attire.enabled && (
              <div className="terrace-attire" data-terrace-reveal>
                <h3>Dress to Celebrate</h3>
                {attire.note && (
                  <p className="terrace-note" dir="auto">
                    {attire.note}
                  </p>
                )}
                <ul className="terrace-swatches">
                  {(attire.palette ?? defaultAttire.palette).map(
                    ({ name, color }, index) => (
                      <li key={index}>
                        <span
                          className="terrace-swatch"
                          style={{ backgroundColor: color }}
                          aria-label={color}
                          role="img"
                        />
                        <span dir="auto">{name || color}</span>
                      </li>
                    ),
                  )}
                </ul>
              </div>
            )}
          </section>

          <section className="terrace-panel">
            <WeddingPlace venue={wedding.venue} />
          </section>
          <section
            className="terrace-album terrace-panel"
            id="terrace-album"
            aria-labelledby="terrace-album-title"
          >
            <div data-terrace-reveal>
              <h2 id="terrace-album-title">
                Our <em>Album</em>
              </h2>
              <TerraceAlbum photos={photos} />
            </div>
          </section>

          <section
            className="terrace-wishes terrace-panel"
            aria-labelledby="terrace-wishes-title"
          >
            <div className="terrace-wishes-note" data-terrace-reveal>
              <h2 id="terrace-wishes-title">
                With Love <em>&amp; Best Wishes</em>
              </h2>
              {welcomeNote && (
                <p className="terrace-note" dir="auto">
                  {welcomeNote}
                </p>
              )}
              {closingNote && (
                <p className="terrace-note terrace-family-note" dir="auto">
                  {closingNote}
                </p>
              )}
              <p className="terrace-signature">{coupleNames}</p>
              {Boolean(hosts?.length) && (
                <p className="terrace-hosts" dir="auto">
                  {hosts?.join(" · ")}
                </p>
              )}
            </div>
          </section>
          {previewActions && (
            <footer className="terrace-preview-footer">{previewActions}</footer>
          )}
        </div>
      </TerraceOpening>
    </article>
  );
}
