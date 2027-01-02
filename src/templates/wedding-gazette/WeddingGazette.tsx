"use client";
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
          background: "#fff",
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
  if (!hero) return null;
  const main = hero.event;
  const names = couple.partnerOne + " & " + couple.partnerTwo;
  const format = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone, ...opts }).format(
      Date.parse(iso),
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
  const family = invitation.weddingStory;
  const hasFamilies = family?.partnerOne?.trim() || family?.partnerTwo?.trim();
  const images = photos.map((p, i) => (p ? i : -1)).filter((i) => i >= 0);
  const lead = images[0];
  const inset = body ? images[1] : undefined;
  const album = images.filter((i) => i !== lead && i !== inset);
  return (
    <main>
      <section id="front">
        <div className="mast">The Wedding Gazette</div>
        <div className="lead">
          <h1>
            <span className={"names" + (names.length > 12 ? " long" : "")}>
              {names}
            </span>
            <em>are getting married!</em>
            <time dateTime={main.startsAt}>{hero.date}</time>
          </h1>
          {lead !== undefined && picture(lead)}
        </div>
      </section>
      <section id="couple">
        <h2 className="rubric">The invitation</h2>
        <p className="invite">
          {invitation.hosts?.length
            ? invitation.hosts.join(" · ")
            : "Together with our families,"}{" "}
          we invite you to celebrate our wedding.
        </p>
        {hasFamilies && (
          <dl className="families">
            {(["partnerOne", "partnerTwo"] as const).map((k) => (
              <div key={k}>
                <dt dir="auto">{couple[k]}</dt>
                {family?.[k]?.trim() && <dd dir="auto">{family[k].trim()}</dd>}
              </div>
            ))}
          </dl>
        )}
      </section>
      {(body || family?.text?.trim()) && (
        <section id="story">
          <h2 className="rubric">Our story</h2>
          <div className="feature">
            <div>
              {body && story.length > 1 && <h3>{heading}</h3>}
              {body && (
                <p className="drop" dir="auto">
                  {body}
                </p>
              )}
              {family?.text?.trim() && (
                <p className={body ? "" : "drop"} dir="auto">
                  {family.text}
                </p>
              )}
              {story.length > 2 && (
                <blockquote>{story.slice(2).join("\n")}</blockquote>
              )}
            </div>
            {inset !== undefined && picture(inset)}
          </div>
        </section>
      )}
      <section id="weekend">
        <h2 className="rubric">Wedding celebrations</h2>
        <div className="programme">
          {events.map((e) => (
            <article
              key={e.id}
              className="event"
              data-main={e === main || undefined}
            >
              <time dateTime={e.startsAt}>
                {format(e.startsAt, {
                  weekday: "short",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
                <b>
                  {format(e.startsAt, {
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true,
                  }).toUpperCase()}
                </b>
              </time>
              <h3>{e.title}</h3>
              {e.description && <p>{e.description}</p>}
              {e.dressCode && <p>{e.dressCode}</p>}
              <address>
                <strong>
                  {[e.location, e.venue.name]
                    .filter((v, i, a) => v && a.indexOf(v) === i)
                    .join(" · ")}
                </strong>
                {e.venue.address}
                {e.venue.city &&
                  !e.venue.address
                    .toLowerCase()
                    .includes(e.venue.city.toLowerCase()) &&
                  ", " + e.venue.city}
              </address>
              {e.venue.arrivalNote && <p>{e.venue.arrivalNote}</p>}
              <a
                className="cap directions"
                href={sheetDirections(e.venue)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={"Get directions to " + e.title}
              >
                Get directions <span aria-hidden="true">↗</span>
              </a>
            </article>
          ))}
        </div>
      </section>
      {album.length > 0 && (
        <section id="album">
          <h2 className="rubric">In pictures</h2>
          <div className="spread">
            {album.map((i) => (
              <figure key={i}>{picture(i)}</figure>
            ))}
          </div>
        </section>
      )}
      <section id="reply">
        {invitation.showCountdown !== false && (
          <>
            <h2 className="rubric">Until the wedding</h2>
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

        <div className="folio cap">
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
