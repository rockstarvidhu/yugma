"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { V4Icon } from "@/components/storefront/V4Icon";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import { supportedMapLink } from "@/lib/venue-directions";
import { MazhaRsvp } from "../mazha/MazhaRsvp";
import type { VaathilTemplateProps } from "../types";
import { vaathilTitle } from "./content";
import "./vaathil.css";

function HousePhoto({
  photo,
  crop,
}: {
  photo?: CoverPhotoSource;
  crop: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const focal = photo?.focalPosition;
  return (
    <div className="vaathil-photo">
      {photo && !failed ? (
        // Private and public derivatives are served by the existing authenticated or entitlement-bound routes.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo.src}
          alt={photo.alt}
          fetchPriority="high"
          onError={() => setFailed(true)}
          ref={(image) => {
            // A small or failed response can finish before React hydrates.
            if (image?.complete && !image.naturalWidth) setFailed(true);
          }}
          style={{
            objectFit: crop ? "cover" : "contain",
            objectPosition:
              crop && focal ? `${focal.x * 100}% ${focal.y * 100}%` : "50% 50%",
          }}
        />
      ) : (
        <div className="vaathil-photo-placeholder">
          <span aria-hidden="true" />
          {photo
            ? "House photograph unavailable"
            : "Space for your house photograph"}
        </div>
      )}
    </div>
  );
}

const subscribeToHydration = () => () => {};

export function Vaathil({
  invitation,
  privateDraftId,
  publishedCover,
  liveRsvpSlug,
  embedded,
}: VaathilTemplateProps) {
  const id = useId();
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const [event] = invitation.events;
  const venue = event.venue;
  const asset = privatePhotoId(invitation.coverImage?.src);
  const photo =
    publishedCover ??
    (asset && privateDraftId && invitation.coverImage
      ? { ...invitation.coverImage, src: draftMediaPath(privateDraftId, asset) }
      : undefined);
  const directions =
    supportedMapLink(venue?.mapsUrl) ||
    (venue?.address
      ? "https://www.google.com/maps/search/?" +
        new URLSearchParams({ api: "1", query: venue.address })
      : undefined);
  const date = new Date(event.startsAt);
  const dateText = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "full",
    timeZone: invitation.timeZone,
  }).format(date);
  const timeText = new Intl.DateTimeFormat("en-IN", {
    timeStyle: "short",
    timeZone: invitation.timeZone,
  }).format(date);
  const showRsvp = invitation.rsvp?.enabled && !embedded;

  return (
    <article className="vaathil" data-embedded={embedded || undefined}>
      <section
        className="vaathil-scene vaathil-hero"
        aria-labelledby={id + "-title"}
      >
        <div className="vaathil-intro">
          <p className="vaathil-kicker">You’re invited to our</p>
          <h1 id={id + "-title"}>{invitation.vaathil.title ?? vaathilTitle}</h1>
          <span className="vaathil-rule" aria-hidden="true" />
        </div>
        <HousePhoto
          key={photo?.src}
          photo={photo}
          crop={invitation.vaathil.photoFit === "cover"}
        />
      </section>

      <section
        className="vaathil-scene vaathil-details"
        aria-labelledby={id + "-details"}
      >
        <div className="vaathil-copy">
          <p className="vaathil-kicker">The invitation</p>
          <h2 id={id + "-details"}>A New Place to Call Home</h2>
          {invitation.welcomeNote && (
            <p className="vaathil-note">{invitation.welcomeNote}</p>
          )}
          <span className="vaathil-rule" aria-hidden="true" />
          <dl>
            <div>
              <dt>
                <V4Icon name="calendar" size={19} />
                <span className="sr-only">Date</span>
              </dt>
              <dd>
                <time dateTime={event.startsAt}>{dateText}</time>
              </dd>
            </div>
            <div>
              <dt>
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.55"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                <span className="sr-only">Time</span>
              </dt>
              <dd>
                <time dateTime={event.startsAt}>{timeText}</time>
                <small>{invitation.timeZone}</small>
              </dd>
            </div>
            <div>
              <dt>
                <V4Icon name="users" size={19} />
                <span className="sr-only">Hosted by</span>
              </dt>
              <dd>{invitation.hosts.join(" · ")}</dd>
            </div>
          </dl>
        </div>
      </section>

      {Boolean(venue?.name || venue?.address || directions) && (
        <section
          className="vaathil-scene vaathil-venue"
          aria-labelledby={id + "-venue"}
        >
          <div className="vaathil-copy">
            <p className="vaathil-kicker">The venue</p>
            <h2 id={id + "-venue"}>Find Your Way to Us</h2>
            <svg
              className="vaathil-pin"
              width="26"
              height="33"
              viewBox="0 0 26 33"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden="true"
            >
              <path d="M13 31S2 20 2 13a11 11 0 0 1 22 0c0 7-11 18-11 18Z" />
              <circle cx="13" cy="13" r="3.5" />
            </svg>
            {venue?.name && <p className="vaathil-house-name">{venue.name}</p>}
            {venue?.address && <address>{venue.address}</address>}
            {directions && (
              <a
                className="vaathil-action"
                href={directions}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in Maps <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        </section>
      )}

      <footer className="vaathil-scene vaathil-closing">
        <div className="vaathil-copy">
          <p className="vaathil-kicker">With warm wishes</p>
          <h2>We’d Love to Have You With Us</h2>
          {invitation.closingNote && (
            <p className="vaathil-note">{invitation.closingNote}</p>
          )}
          <span className="vaathil-rule" aria-hidden="true" />
          {showRsvp && (
            <details className="vaathil-response">
              <summary className="vaathil-action">RSVP</summary>
              {hydrated && (
                <MazhaRsvp
                  liveSlug={liveRsvpSlug}
                  livePrivacy="The hosts can read your reply."
                />
              )}
              <noscript>Enable JavaScript to use this RSVP form.</noscript>
            </details>
          )}
        </div>
      </footer>
    </article>
  );
}
