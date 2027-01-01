"use client";
import { sameGuestVenue } from "@/lib/venue-directions";
import {
  MeetCouple,
  FamilyStory,
  GuestLinks,
  AddressCopy,
  hasStoryNote,
} from "../GuestDetails";
import { heroDetails } from "../ceremony";
import { guestTracks } from "../guest-tracks";
import { InvitationOpening } from "@/invitations/renderer/InvitationOpening";

import { photoScale, sceneKey } from "@/lib/photo-framing";
import Image from "next/image";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import type { InvitationImage } from "@/lib/invitation-schema";
import type { InvitationTemplateProps } from "../types";
import { MazhaRsvp } from "../mazha/MazhaRsvp";
import { mainCeremony } from "../all-of-us/content";
import { sheetDirections } from "../contact-sheet/ContactSheet";
import { gazettePhotos } from "./content";
type Props = InvitationTemplateProps & { demo?: boolean };
export function resolveGazettePhotos({
  demo,
  invitation,
  privateDraftId,
  publishedCover,
  publishedGallery,
}: Props) {
  if (demo) return publishedGallery?.length ? publishedGallery : gazettePhotos;
  function privateImage(image?: InvitationImage) {
    const id = privatePhotoId(image?.src);
    if (id && image && privateDraftId)
      return { ...image, src: draftMediaPath(privateDraftId, id) };
  }
  return [
    publishedCover ?? privateImage(invitation.coverImage),
    ...(publishedGallery ?? invitation.gallery?.map(privateImage) ?? []),
  ]
    .filter((p): p is InvitationImage => !!p)
    .slice(0, 7);
}
export function WeddingGazette(props: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [mount, setMount] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    function connect() {
      const doc = node?.contentDocument;
      if (doc?.readyState === "complete") setMount(doc.getElementById("root"));
    }
    node.addEventListener("load", connect);
    connect();
    return () => node.removeEventListener("load", connect);
  }, []);
  return (
    <>
      <InvitationOpening
        design="wedding-gazette"
        couple={props.invitation.couple}
        embedded={props.embedded}
        soundtrack={
          props.invitation.music?.enabled === false
            ? undefined
            : (props.gestureSoundtrack ?? guestTracks["wedding-gazette"])
        }
      />
      <iframe
        ref={frame}
        title="The Wedding Gazette wedding invitation"
        style={{
          display: "block",
          background: "#f5e9d6",
          width: "100%",
          margin: "auto",
          height: "100dvh",
          border: 0,
        }}
        src="/wedding-gazette/frame.html"
      />
      {mount && createPortal(<Gazette {...props} mount={mount} />, mount)}
    </>
  );
}

function Gazette(props: Props & { mount: HTMLElement }) {
  const { invitation, demo, mount, liveRsvpSlug } = props;
  const { events, couple, timeZone } = invitation;
  const main = mainCeremony(invitation);
  const hero = heroDetails("wedding-gazette", invitation);
  const resolved: InvitationImage[] = resolveGazettePhotos(props);
  const photos: InvitationImage[] = [];
  resolved.forEach((image, i) => {
    photos[image.position === undefined ? i : image.position + 1] = image;
  }); // Keep the animation running while framing.
  const key = sceneKey([invitation, photos, liveRsvpSlug]);
  useEffect(() => {
    const doc = mount.ownerDocument;
    doc.dispatchEvent(new Event("gazette-ready"));
    return () => {
      doc.dispatchEvent(new Event("gazette-stop"));
    };
  }, [mount, key]);
  if (!main) return null;
  const names = couple.partnerOne + " & " + couple.partnerTwo;
  const format = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone, ...opts }).format(
      Date.parse(iso),
    );
  const venue = main.venue;
  const same = events.every((e) => sameGuestVenue(e.venue, venue));
  const map = (v: typeof venue) => (
    <a
      className="cap"
      href={sheetDirections(v)}
      target="_blank"
      rel="noopener noreferrer"
    >
      Open Google Maps ↗
    </a>
  );
  const picture = (i: number) => {
    const p: InvitationImage | undefined = photos[i];
    if (!p) return null;
    const f = p.focalPosition;
    return (
      <button
        className="photo"
        type="button"
        aria-label={"Enlarge photograph " + (i + 1)}
      >
        <Image
          unoptimized
          loading={i ? "lazy" : "eager"}
          width={720}
          height={900}
          src={p.src}
          alt={p.alt}
          style={
            f
              ? {
                  ...photoScale(f),
                  objectPosition: f.x * 100 + "% " + f.y * 100 + "%",
                }
              : undefined
          }
        />
      </button>
    );
  };
  const story = invitation.welcomeNote?.trim().split(/\n+/) ?? [];
  const heading = story.length > 1 ? story[0] : "Our story";
  const body = story.length > 1 ? story[1] : story[0];
  const reply =
    invitation.rsvp?.enabled && (demo || liveRsvpSlug || props.privateDraftId);
  const doves = (
    <svg className="doves" aria-hidden="true">
      <use href="#birds" />
    </svg>
  );
  let page = 1;
  const header = () => (
    <header>
      The Wedding Gazette <span>{String(++page).padStart(2, "0")}</span>
    </header>
  );
  const albumStart = body ? 4 : 1;
  const album = photos.slice(albumStart).filter(Boolean);
  const imageCaption = (i: number) => (
    <figure key={i}>
      {picture(photos.indexOf(album[i]))}
      <figcaption>
        Fig. 0{i + 1}
        {demo && photos === gazettePhotos ? " · " + album[i].alt : ""}
      </figcaption>
    </figure>
  );
  return (
    <main>
      <section id="front">
        {doves}
        <div className="mast">The Wedding Gazette</div>
        <div className="line cap gazette-facts">
          <time dateTime={main.startsAt}>{hero?.when}</time>
          <span>{hero?.place}</span>
        </div>
        <h1>
          <span className={"names" + (names.length > 10 ? " long" : "")}>
            {names}
          </span>
          <em>
            are getting{" "}
            <span className="mark">
              married!
              <svg viewBox="0 0 165 18">
                <path d="M3 15Q84 -3 162 10" />
              </svg>
            </span>
          </em>
        </h1>
        {photos[0] && (
          <figure>
            {picture(0)}
            <figcaption>The happy couple, caught on film.</figcaption>
          </figure>
        )}
        <p className="invite">
          {invitation.hosts?.length
            ? invitation.hosts.join(" · ")
            : "Together with our families,"}
          <br />
          we invite you to celebrate our wedding.
        </p>
        <GuestLinks venue={venue} target="weekend" />
      </section>
      <MeetCouple design="gazette" invitation={invitation} />
      {(body || hasStoryNote(invitation)) && (
        <section id="story">
          {header()}
          <div className="cap red">The love story</div>
          {body && (
            <>
              <h2>{heading}</h2>
              <div className={"column" + (!photos[1] ? " solo" : "")}>
                {picture(1)}
                <p className="drop">{body}</p>
              </div>
            </>
          )}
          {story.length > 2 && (
            <blockquote className="storyText">
              {story.slice(2).join("\n")}
            </blockquote>
          )}
          <FamilyStory invitation={invitation} />
          {body && photos[2] && (
            <div className="pair">
              <div>
                {picture(2)}
                <div className="pen">just us ↗</div>
              </div>
              {picture(3)}
            </div>
          )}
        </section>
      )}
      {album.length > 0 && (
        <section id="album">
          {header()}
          <h2 className="italic">In Pictures</h2>
          <div className="rule cap">From the archives</div>
          {imageCaption(0)}
          <div className="two">
            {album.slice(1).map((_, i) => imageCaption(i + 1))}
          </div>
          <div className="cap hint">Tap a photograph to enlarge</div>
        </section>
      )}
      <section id="weekend">
        {header()}
        <h2 className="italic">
          {events.length === 1 ? "The Big Day" : "The Weekend"}
        </h2>
        <div className="rule cap">Special edition</div>
        {events.map((e) => (
          <article
            data-main={e === main || undefined}
            data-yg-main={e === main || undefined}
            key={e.id}
            className="event"
          >
            <div>
              <h3>{e.title}</h3>
              <div className="cap">
                {format(e.startsAt, { day: "numeric", month: "short" })} ·{" "}
                <b>
                  {format(e.startsAt, {
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true,
                  })}
                </b>
              </div>
              {e.location}
              {e.description && <p>{e.description}</p>}
              {e.dressCode && <p>{e.dressCode}</p>}
              {!same && (
                <>
                  {e === main && (
                    <span className="yg-venue-label">Wedding venue</span>
                  )}
                  <p>
                    {e.venue.name}
                    <br />
                    {e.venue.address}
                  </p>
                  {map(e.venue)}
                  {e.venue.arrivalNote && <p>{e.venue.arrivalNote}</p>}
                  <AddressCopy venue={e.venue} />
                </>
              )}
            </div>
            <svg aria-hidden="true">
              <use
                href={
                  e === main
                    ? "#lamp"
                    : e.motif === "sangeet" || /sangeet|party/i.test(e.title)
                      ? "#music"
                      : "#lotus"
                }
              />
            </svg>
          </article>
        ))}
        {same && (
          <>
            <div className="cut" />
            <div className="notice">
              <div className="cap red">Wedding venue</div>
              <h3>{venue.name}</h3>
              {venue.address}
              {map(venue)}
              {venue.arrivalNote && <p>{venue.arrivalNote}</p>}
              <AddressCopy venue={venue} />
            </div>
          </>
        )}
      </section>
      <section id="reply">
        {header()}
        {invitation.showCountdown !== false && (
          <>
            <h2 className="italic">Counting Down</h2>
            <div className="rule cap">Until the wedding</div>
            <div
              id="clock"
              key={main.startsAt}
              data-start={main.startsAt}
              role="timer"
            >
              {["Days", "Hours", "Mins", "Secs"].map((unit) => (
                <div className="cap" key={unit}>
                  <strong /> {unit}
                </div>
              ))}
            </div>
          </>
        )}
        {reply && (
          <>
            <div className="cut" />
            <div className="notice coupon">
              <h3>Will you join us?</h3>
              <button className="solid cap" id="rsvp">
                {liveRsvpSlug ? "Send your RSVP" : "Preview RSVP"} ↗
              </button>
            </div>
            <dialog id="card" aria-label="Your reply">
              <button className="close" aria-label="Close">
                ×
              </button>
              <h3>Your reply</h3>
              <MazhaRsvp
                liveSlug={liveRsvpSlug}
                production={props.productionRsvp}
              />
            </dialog>
          </>
        )}
        <div className="sign">
          {invitation.closingNote || "With love,"}
          <br />
          <span className="names">{names}</span>
        </div>
        {doves}
        <div className="line cap">
          <span>Final edition</span>
          <a href="#front">Back to top ↑</a>
        </div>
      </section>
      {demo && (
        <footer>
          YUGMA · Fictional invitation preview
          <br />
          <a
            href="/wedding-gazette/sources.txt"
            target="_blank"
            rel="noopener noreferrer"
          >
            Photography by Picnu · Unsplash
          </a>
        </footer>
      )}
      <dialog id="viewer" aria-label="Photo gallery">
        <button className="close" aria-label="Close gallery">
          ×
        </button>
        {/* Gallery navigation sets the full-size source on demand. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" />
        <div>
          <button id="prev" aria-label="Previous photo">
            ←
          </button>
          <span className="cap" />
          <button id="next" aria-label="Next photo">
            →
          </button>
        </div>
      </dialog>
    </main>
  );
}
