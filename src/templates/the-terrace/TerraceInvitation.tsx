import { eventCity } from "../event-locality";
import { heroDetails } from "../ceremony";
import { Cormorant_Garamond, Mrs_Saint_Delafield } from "next/font/google";
import { WeddingCountdown } from "./WeddingCountdown";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { venueDirections } from "@/lib/venue-directions";
import type { InvitationImage, WeddingEvent } from "@/lib/invitation-schema";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import type { InvitationTemplateProps } from "@/templates/types";
import { TerraceAlbum, TerracePhoto } from "./TerracePhoto";
import { TerraceOpening } from "./TerraceOpening";

import {
  TERRACE_GALLERY_SLOTS,
  defaultAttire,
  terraceGallery,
  terraceCover,
  terraceStoryPhoto,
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
  primary,
  event,
  date,
  time,
}: {
  primary: boolean;
  event: WeddingEvent;
  date: string;
  time: string;
}) {
  const { venue } = event;
  const city = eventCity(venue);
  const reception =
    event.motif === "reception" || /\breception\b/i.test(event.title);
  return (
    <article
      className="terrace-event"
      data-yg-main={primary || undefined}
      data-terrace-reveal
    >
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
      <p className="terrace-venue" dir="auto">
        <bdi>{venue.name}</bdi>
        {city && city.toLowerCase() !== venue.name.toLowerCase() && (
          <>
            , <bdi>{city}</bdi>
          </>
        )}
      </p>
      {event.description && <p dir="auto">{event.description}</p>}
      {event.location && <p dir="auto">{event.location}</p>}
      {event.dressCode && <p dir="auto">{event.dressCode}</p>}
      {venue.arrivalNote && <p dir="auto">{venue.arrivalNote}</p>}
      <a
        className="terrace-map"
        href={venueDirections(venue).link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Get directions to ${event.title}`}
      >
        Get directions <span aria-hidden="true">↗</span>
      </a>
      <time dateTime={event.startsAt}>
        {date} <span>{time}</span>
      </time>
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
  demoPhotos = false,
}: InvitationTemplateProps & {
  demoPhotos?: boolean;
}) {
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
  const schedule = [...events].sort(
    (first, second) => Date.parse(first.startsAt) - Date.parse(second.startsAt),
  );
  const hero = heroDetails("the-terrace", invitation)!;
  const wedding = hero.event;
  const dateFormat = new Intl.DateTimeFormat("en-IN", {
    timeZone,
    dateStyle: "full",
  });
  const timeFormat = new Intl.DateTimeFormat("en-IN", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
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
    fallback: demoPhotos ? terraceGallery[slot] : undefined,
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
          data-seaside={(demoPhotos && !cover) || undefined}
          aria-labelledby="terrace-title"
        >
          <div className="terrace-cover-image">
            <TerracePhoto
              photo={cover}
              fallback={demoPhotos ? terraceCover : undefined}
              eager
              sizes="100vw"
            />
          </div>
          <header className="terrace-cover-heading">
            <h1 id="terrace-title" tabIndex={-1}>
              Save <em>the</em> Date
            </h1>
            <time className="terrace-cover-date" dateTime={wedding.startsAt}>
              {hero.date}
            </time>
          </header>
          <WeddingCountdown
            key={wedding.startsAt}
            startsAt={wedding.startsAt}
          />
        </section>

        <div className="terrace-details">
          <section
            className="terrace-couple terrace-panel"
            aria-label="The couple"
          >
            <div data-terrace-reveal>
              <div className="terrace-blessing" aria-hidden="true" />
              {welcomeNote && (
                <p className="terrace-note" dir="auto">
                  {welcomeNote}
                </p>
              )}
              {(["partnerOne", "partnerTwo"] as const).map((key, index) => {
                const line = invitation.weddingStory?.[key]?.trim();
                return (
                  <div key={key} className="terrace-partner">
                    {index === 1 && <span aria-hidden="true">&amp;</span>}
                    <h2>
                      <bdi>{couple[key]}</bdi>
                    </h2>
                    {line && <p dir="auto">{line}</p>}
                  </div>
                );
              })}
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
                  primary={wedding.id === event.id}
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
                    fallback={demoPhotos ? terraceStoryPhoto : undefined}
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
                {invitation.weddingStory?.text && (
                  <p className="terrace-note" dir="auto">
                    {invitation.weddingStory.text}
                  </p>
                )}
                {terrace?.story &&
                  terrace.story !== invitation.weddingStory?.text && (
                    <p className="terrace-note" dir="auto">
                      {terrace.story}
                    </p>
                  )}
              </div>
            </div>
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
        </div>
      </TerraceOpening>
    </article>
  );
}
