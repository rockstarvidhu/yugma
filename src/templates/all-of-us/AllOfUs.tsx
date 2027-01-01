"use client";
import {
  MeetCouple,
  FamilyStory,
  GuestLinks,
  AddressCopy,
} from "../GuestDetails";
import { heroDetails } from "../ceremony";
import { usePhoneSection } from "@/components/studio/phoneNavigation";
import { guestTracks } from "../guest-tracks";
import { InvitationOpening } from "@/invitations/renderer/InvitationOpening";

import { frameAt, photoScale, sceneKey } from "@/lib/photo-framing";
import Image from "next/image";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import {
  sameGuestVenue,
  supportedMapLink,
  venueDirections,
} from "@/lib/venue-directions";
import type { InvitationImage } from "@/lib/invitation-schema";
import type { InvitationTemplateProps } from "../types";
import { MazhaRsvp } from "../mazha/MazhaRsvp";
import { albumCalendar, mainCeremony } from "./content";

type Props = InvitationTemplateProps & {
  demo?: boolean;
  rehearseRsvp?: boolean;
};

export function albumPhotos({
  demo,
  invitation,
  privateDraftId,
  publishedCover,
  publishedGallery,
}: Props): (InvitationImage | undefined)[] {
  if (demo)
    return Array.from({ length: 18 }, (_, i) => ({
      src: "/all-of-us/" + i + ".webp",
      alt: "Kerala wedding album photograph " + (i + 1),
    }));
  function resolve(photo?: InvitationImage) {
    const id = privatePhotoId(photo?.src);
    return photo && id && privateDraftId
      ? [{ ...photo, src: draftMediaPath(privateDraftId, id) }]
      : [];
  }
  const all = [
    ...(publishedCover ? [publishedCover] : resolve(invitation.coverImage)),
    ...(publishedGallery ?? (invitation.gallery ?? []).flatMap(resolve)),
  ];
  if (!all.length) return [];
  // Slot four is the central portrait in the moving wall.
  return Array.from({ length: 18 }, (_, i) =>
    frameAt(all, i === 4 ? 0 : i === 0 ? 4 : i),
  );
}

export function AllOfUs(props: Props) {
  const editing = usePhoneSection() !== null;
  const [opened, setOpened] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const [mount, setMount] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    function connect() {
      const doc = node?.contentDocument;
      if (doc?.readyState === "complete")
        setMount(doc.getElementById("invitation"));
    }
    node.addEventListener("load", connect);
    connect();
    return () => node.removeEventListener("load", connect);
  }, []);
  return (
    <>
      <InvitationOpening
        onBegin={() => setOpened(true)}
        design="all-of-us"
        couple={props.invitation.couple}
        embedded={props.embedded}
        soundtrack={
          props.invitation.music?.enabled === false
            ? undefined
            : (props.gestureSoundtrack ?? guestTracks["all-of-us"])
        }
      />
      <iframe
        ref={frame}
        title="All of Us wedding invitation"
        style={{
          display: "block",
          background: "#380e16",
          width: "100%",
          height: "100dvh",
          border: 0,
        }}
        src="/all-of-us/frame.html"
      />
      {mount &&
        createPortal(
          <Album
            {...props}
            showCoverText={opened || editing || !!props.embedded}
            mount={mount}
          />,
          mount,
        )}
    </>
  );
}

function Album(props: Props & { mount: HTMLElement; showCoverText: boolean }) {
  const { invitation, demo, liveRsvpSlug, mount } = props;
  const { couple, events, timeZone } = invitation;
  const main = mainCeremony(invitation);
  const hero = heroDetails("all-of-us", invitation);
  const hasMain = Boolean(main);
  const editingPhotos = usePhoneSection() === "photos";
  const images = albumPhotos(props);
  const sourceKey = sceneKey(images);
  const dialog = useRef<HTMLDialogElement>(null);
  const names = couple.partnerOne + " & " + couple.partnerTwo;
  const fmt = (opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-IN", { ...opts, timeZone });
  const day = fmt({ day: "numeric", month: "long", year: "numeric" });
  const time = fmt({ hour: "numeric", minute: "2-digit", hour12: true });
  const ordered = events
    .map((e) => Date.parse(e.startsAt))
    .sort((a, b) => a - b);
  useEffect(() => {
    if (!hasMain || !images.length) return;
    const doc = mount.ownerDocument;
    doc.dispatchEvent(new Event("album-ready"));
    return () => {
      doc.dispatchEvent(new Event("album-stop"));
    };
  }, [mount, sourceKey, images.length, hasMain]);
  if (!main)
    return <p role="status">Add a ceremony to preview this invitation.</p>;
  function photo(i: number, alt?: string) {
    const im = images[i],
      fp = im?.focalPosition;
    return im ? (
      <Image
        unoptimized
        loading="eager"
        width={720}
        height={1080}
        src={im.src}
        alt={alt ?? im.alt}
        style={
          fp
            ? {
                ...photoScale(fp),
                objectPosition: fp.x * 100 + "% " + fp.y * 100 + "%",
              }
            : undefined
        }
      />
    ) : null;
  }
  function calendar() {
    const a = mount.ownerDocument.createElement("a");
    a.href =
      "data:text/calendar;charset=utf-8," +
      encodeURIComponent(albumCalendar(invitation, Date.now()));
    a.download = "All-of-Us.ics";
    a.click();
  }
  const venue = main.venue;
  const directions = (v: typeof venue) =>
    venueDirections({ ...v, mapsUrl: supportedMapLink(v.mapsUrl) }).link;
  const showRsvp =
    invitation.rsvp?.enabled &&
    !!(demo || props.rehearseRsvp || liveRsvpSlug || props.privateDraftId);
  return (
    <>
      <div hidden id="sources">
        {images.map((im, i) => (
          <span key={i}>{photo(i, "")}</span>
        ))}
      </div>
      <button
        hidden={!images.length}
        id="pause"
        aria-label="Pause photo motion"
      />
      <header id="start">
        <div className="screen">
          <div id="wall" data-editing={editingPhotos || undefined} />
          <div
            id="cover"
            style={{ visibility: props.showCoverText ? undefined : "hidden" }}
          >
            <small>We’re getting married</small>
            <h1
              className={
                names.length > 32 ? "extra" : names.length > 13 ? "long" : ""
              }
            >
              {couple.partnerOne} <i>&amp;</i> {couple.partnerTwo}
            </h1>
            <div className="album-facts">
              <time dateTime={main.startsAt}>
                {hero?.date} <span>{hero?.time}</span>
              </time>
              <div>{hero?.place}</div>
              <GuestLinks venue={venue} target="album-events" />
            </div>
            <span className="cue">Scroll down ↓</span>
          </div>
          <div id="letter">
            <small>
              {invitation.hosts?.join(" · ") || "Together with our families"}
            </small>
            <p>
              We’d love to have you
              <br />
              at our wedding.
            </p>
            <small>{names}</small>
          </div>
        </div>
      </header>
      <div id="album">
        <main className="paper">
          <MeetCouple design="album" invitation={invitation} />
          <small>
            {venue.city && venue.city + " / "}
            {day.formatRange(ordered[0], ordered[ordered.length - 1])}
          </small>
          <h2>
            {demo ? (
              <>
                Two days
                <br />
                <i>by the lake</i>
              </>
            ) : (
              <>
                Our <i>wedding</i>
              </>
            )}
          </h2>
          {invitation.welcomeNote && <p>{invitation.welcomeNote}</p>}
          <FamilyStory invitation={invitation} />
          {!!images.length && (
            <div className="pair">
              {photo(14)}
              {photo(10)}
              {photo(12)}
            </div>
          )}
          <small>{demo ? "The wedding weekend" : "Join us for"}</small>
          <h2 id="album-events">Celebrations</h2>
          <div className="events">
            {events.map((event, i) => {
              const date = Date.parse(event.startsAt);
              return (
                <article
                  key={event.id}
                  data-yg-main={event.id === main.id || undefined}
                >
                  {photo([3, 6, 7, 8, 9][i % 5])}
                  <div>
                    <time dateTime={event.startsAt}>
                      {fmt({ day: "numeric", month: "short" }).format(date)} ·{" "}
                      {time.format(date)}
                      {event.endsAt &&
                        " – " + time.format(Date.parse(event.endsAt))}
                    </time>
                    <h3 className={event.title.length > 12 ? "long" : ""}>
                      {event.title}
                    </h3>
                    {event.location && <p>{event.location}</p>}
                    {(!demo || !sameGuestVenue(event.venue, venue)) && (
                      <>
                        <p>{event.venue.name}</p>
                        <p>{event.venue.address}</p>
                        {event.venue.arrivalNote && (
                          <p>{event.venue.arrivalNote}</p>
                        )}
                        <a
                          href={directions(event.venue)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Directions ↗
                        </a>
                        {event !== main && <AddressCopy venue={event.venue} />}
                      </>
                    )}
                    {event.description && <p>{event.description}</p>}
                    {event.dressCode && <small>{event.dressCode}</small>}
                  </div>
                </article>
              );
            })}
          </div>
        </main>
        <section id="place">
          {photo(5)}
          <small>Wedding venue</small>
          <h2 className={demo ? "" : "long"}>
            {demo && venue.name === "Kumarakom Lake Resort" ? (
              <>
                Kumarakom
                <br />
                <i>Lake Resort</i>
              </>
            ) : (
              venue.name
            )}
          </h2>
          <p>{venue.address}</p>
          {venue.arrivalNote && <p>{venue.arrivalNote}</p>}
          <a href={directions(venue)} target="_blank" rel="noopener noreferrer">
            Directions ↗
          </a>
          <AddressCopy venue={venue} />
          <button id="calendar" onClick={calendar}>
            Add to calendar ↓
          </button>
        </section>
      </div>
      <section id="finish">
        <div className="screen">
          <div id="heart" />
          <div id="reply">
            <h2>
              See you <i>there?</i>
            </h2>
            {demo && <small>Kindly reply by 20 January</small>}
            {invitation.closingNote && <p>{invitation.closingNote}</p>}
            {showRsvp && (
              <button id="open" onClick={() => dialog.current?.showModal()}>
                RSVP
              </button>
            )}
          </div>
        </div>
      </section>
      <footer>
        <a href="#start">Back to the beginning ↑</a>
      </footer>
      {showRsvp && (
        <dialog aria-label="RSVP" ref={dialog}>
          <button
            id="close"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
          <h2>
            <i>RSVP</i>
          </h2>
          <MazhaRsvp
            liveSlug={liveRsvpSlug}
            production={props.productionRsvp}
          />
        </dialog>
      )}
    </>
  );
}
