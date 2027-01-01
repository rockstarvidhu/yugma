"use client";
import { FamilyStory, GuestLinks, hasStoryNote } from "../GuestDetails";
import { heroDetails } from "../ceremony";
import { usePhoneSection } from "@/components/studio/phoneNavigation";
import { guestTracks } from "../guest-tracks";
import { InvitationOpening } from "@/invitations/renderer/InvitationOpening";

import { frameAt, photoScale, sceneKey } from "@/lib/photo-framing";
import Image from "next/image";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { supportedMapLink, venueDirections } from "@/lib/venue-directions";
import type { InvitationImage } from "@/lib/invitation-schema";
import type { InvitationTemplateProps } from "../types";
import { MazhaRsvp } from "../mazha/MazhaRsvp";
import { albumCalendar, mainCeremony } from "../all-of-us/content";

type Props = InvitationTemplateProps & {
  demo?: boolean;
  rehearseRsvp?: boolean;
};

export function sheetPhotos({
  demo,
  invitation,
  privateDraftId,
  publishedCover,
  publishedGallery,
}: Props) {
  if (demo)
    return Array.from({ length: 15 }, (_, i) => ({
      src: "/contact-sheet/" + i + ".webp",
      alt: "Invitation photograph " + (i + 1),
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
  return all.slice(0, 20);
}
export function ContactSheet(props: Props) {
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
        design="contact-sheet"
        onBegin={() => setOpened(true)}
        embedded={props.embedded}
        soundtrack={
          props.invitation.music?.enabled === false
            ? undefined
            : (props.gestureSoundtrack ?? guestTracks["contact-sheet"])
        }
      />
      <iframe
        ref={frame}
        title="In Every Frame wedding invitation"
        style={{
          display: "block",
          background: "#f6efdf",
          width: "100%",
          maxWidth: 480,
          margin: "auto",
          height: "100dvh",
          border: 0,
        }}
        src="/contact-sheet/frame.html"
      />
      {mount &&
        createPortal(
          <Sheet
            {...props}
            showControls={opened || editing || !!props.embedded}
            mount={mount}
          />,
          mount,
        )}
    </>
  );
}

function Sheet(props: Props & { mount: HTMLElement; showControls: boolean }) {
  const { invitation, demo, mount, liveRsvpSlug } = props;
  const { events, couple, timeZone } = invitation;
  const main = mainCeremony(invitation);
  const hero = heroDetails("contact-sheet", invitation);
  const hasMain = Boolean(main);
  const images: InvitationImage[] = sheetPhotos(props);
  const key = sceneKey([images, invitation]);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!hasMain) return;
    const doc = mount.ownerDocument;
    doc.dispatchEvent(new Event("sheet-ready"));
    return () => {
      doc.dispatchEvent(new Event("sheet-stop"));
    };
  }, [key, hasMain, mount]);
  if (!main) return <p>Add a ceremony to preview the invitation.</p>;
  const venue = main.venue;
  const showRsvp =
    invitation.rsvp?.enabled &&
    !!(demo || props.rehearseRsvp || liveRsvpSlug || props.privateDraftId);
  const format = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-IN", { ...opts, timeZone }).format(
      Date.parse(iso),
    );
  const days = new Set(
    events.map((e) => format(e.startsAt, { dateStyle: "short" })),
  ).size;
  const lines = [
    invitation.weddingStory?.partnerOne,
    invitation.weddingStory?.partnerTwo,
  ];
  const hasFamily = lines.some((line) => line?.trim());
  const hasIntro = invitation.welcomeNote || hasStoryNote(invitation);
  const section = hasIntro ? 2 : 1;
  const positioned =
    props.rehearseRsvp || images.some((p) => p.position !== undefined);
  function photo(i: number) {
    const im = frameAt(images, i),
      fp = im?.focalPosition;
    return im ? (
      <Image
        unoptimized
        width={720}
        height={960}
        src={im.src}
        alt={im.alt}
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
    a.download = "In-Every-Frame.ics";
    a.href =
      "data:text/calendar;charset=utf-8," +
      encodeURIComponent(
        albumCalendar(invitation, Date.now(), "In Every Frame"),
      );
    a.click();
  }
  return (
    <>
      <div hidden id="sources">
        {images.map((im, i) => (
          <span
            key={i}
            data-src={im.src}
            data-scale={photoScale(im.focalPosition).scale}
            data-crop={photoScale(im.focalPosition).objectViewBox}
            data-clip={photoScale(im.focalPosition).clipPath}
            data-focus={
              im.focalPosition
                ? im.focalPosition.x * 100 +
                  "% " +
                  im.focalPosition.y * 100 +
                  "%"
                : undefined
            }
          />
        ))}
      </div>
      <header id="start" className={images.length ? "" : "empty"}>
        <div className="stage" data-opening={!props.showControls || undefined}>
          <div className="mast">
            <span className="mark">◉ 35 MM</span>
            <span className="rule" />
            <span>The wedding of</span>
            <span className="rule" />
            <button id="pause" aria-label="Pause motion">
              Ⅱ
            </button>
          </div>
          <h1
            className={
              couple.partnerOne.length + couple.partnerTwo.length > 26
                ? "extended"
                : undefined
            }
          >
            <span id="first">{couple.partnerOne}</span> <i>&amp;</i>{" "}
            <span id="second">{couple.partnerTwo}</span>
          </h1>
          <div id="swipe" hidden={!props.showControls || images.length < 2}>
            ← SWIPE THE FILM →
          </div>
          <div className="date">
            <strong>
              {format(main.startsAt, {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </strong>
            <div className="film-facts">
              <time dateTime={main.startsAt}>{hero?.time}</time>
              <div>{hero?.place}</div>
              {props.showControls && (
                <GuestLinks venue={venue} target="events" />
              )}
            </div>
          </div>
          <button id="scroll">Scroll to develop ↓</button>
          <div
            tabIndex={0}
            role="group"
            className="strip"
            aria-label="Wedding portraits"
            id="roll"
            data-cover={demo ? 4 : 0}
          />
          <div className="reveal">
            <small>
              {invitation.hosts?.join(" · ") || "Together with our families"}
            </small>
            <h2>
              We’d love to have you
              <br />
              <i>by our side.</i>
            </h2>
          </div>
        </div>
      </header>
      <main>
        {hasIntro && (
          <section className="intro">
            <div className="over">
              <b>01</b> The two of us
            </div>
            <h2>
              {demo ? (
                <>
                  It started with
                  <br />
                  <i>one photograph.</i>
                </>
              ) : (
                <>
                  Our <i>story</i>
                </>
              )}
            </h2>
            {invitation.welcomeNote && <p>{invitation.welcomeNote}</p>}
            <FamilyStory invitation={invitation} inlineFamilies />
            {(hasFamily ||
              (positioned
                ? frameAt(images, 1) || frameAt(images, 2)
                : images.length >= 2)) && (
              <div className="prints" data-family={hasFamily || undefined}>
                {[couple.partnerOne, couple.partnerTwo].map((name, i) => (
                  <figure key={i}>
                    {photo(
                      i +
                        (demo || (!positioned && images.length === 2) ? 0 : 1),
                    )}
                    <figcaption>
                      {name}
                      {lines[i]?.trim() && <span dir="auto">{lines[i]}</span>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
            {demo && (
              <p>
                Seven years later, we’re getting married. Come stand in the next
                one with us.
              </p>
            )}
          </section>
        )}
        <section id="events">
          <div className="over">
            <b>0{section}</b> The celebrations
          </div>
          <h2>
            {demo ? "Two days" : days === 1 ? "One day" : days + " days"}{" "}
            <i>{demo ? "in Jaipur" : "together"}</i>
          </h2>
          <div id="list">
            {events.map((event, i) => (
              <article
                key={event.id}
                data-yg-main={event.id === main.id || undefined}
              >
                {!!images.length && (
                  <div className="little">
                    {photo(demo ? [9, 6, 13][i] : i + (positioned ? 3 : 1))}
                  </div>
                )}
                <div>
                  <time className="event-time" dateTime={event.startsAt}>
                    {format(event.startsAt, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                    <span>
                      {format(event.startsAt, { timeStyle: "short" })}
                      {event.endsAt &&
                        " – " + format(event.endsAt, { timeStyle: "short" })}
                    </span>
                  </time>
                  <h3>{event.title}</h3>
                  {event.location &&
                    event.location !== event.venue.name &&
                    event.location !== event.venue.address && (
                      <p>{event.location}</p>
                    )}
                  <p className="event-venue">{event.venue.name}</p>
                  <p>{event.venue.address}</p>
                  {event.venue.city &&
                    !event.venue.address
                      .toLowerCase()
                      .includes(
                        event.venue.city.split(",")[0].trim().toLowerCase(),
                      ) && <p>{event.venue.city}</p>}
                  {event.venue.arrivalNote && <p>{event.venue.arrivalNote}</p>}
                  {event.description && <p>{event.description}</p>}
                  <a
                    href={sheetDirections(event.venue)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={"Get directions to " + event.title}
                  >
                    Get directions <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
          <button id="calendar" onClick={calendar}>
            Add to calendar ↓
          </button>
        </section>
        <section className="place">
          <div>
            <div className="over">
              <b>0{section + 1}</b> The Wedding Venue
            </div>
            <h2>{venue.name}</h2>
            <p>{venue.address}</p>
            {venue.arrivalNote && <p>{venue.arrivalNote}</p>}
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={sheetDirections(venue)}
            >
              Get directions ↗
            </a>
          </div>
        </section>
        <section className="close">
          <div aria-hidden="true" className="keyline" />
          <div className="over">
            <b>0{section + 2}</b> Our last frame
          </div>
          <div id="initials" hidden={!images.length}>
            <span id="film" role="img" aria-label="Photo initials">
              <canvas width="1200" height="600" />
            </span>
          </div>
          <h2>
            Save us <i>a dance.</i>
          </h2>
          {demo && <p>Kindly reply by 1 March 2027.</p>}
          {showRsvp && (
            <button
              className="solid"
              onClick={() => dialog.current?.showModal()}
            >
              RSVP
            </button>
          )}
        </section>
      </main>
      <footer>
        <a href="#start">Back to frame 01 ↑</a>
        {demo && <a href="photo-credits.txt">Photo credits</a>}
      </footer>
      {showRsvp && (
        <dialog aria-label="RSVP" ref={dialog}>
          <button
            id="exit"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
          <h2>
            Your <i>reply</i>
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
export function sheetDirections(
  venue: InvitationTemplateProps["invitation"]["events"][number]["venue"],
) {
  const link = supportedMapLink(venue.mapsUrl);
  return venueDirections({
    ...venue,
    mapsUrl:
      link &&
      /(^|\.)(google\.(com|co\.in|co\.uk)|goo\.gl)$/.test(
        new URL(link).hostname,
      )
        ? link
        : undefined,
  }).link;
}
