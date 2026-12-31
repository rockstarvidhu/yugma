"use client";
import { sameGuestVenue } from "@/lib/venue-directions";
import { FamilyStory, GuestLinks, AddressCopy } from "../GuestDetails";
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
import { albumCalendar, mainCeremony } from "../all-of-us/content";

type Props = InvitationTemplateProps & {
  demo?: boolean;
  rehearseRsvp?: boolean;
};

import { sheetDirections } from "../contact-sheet/ContactSheet";
import { constellation } from "./content";
function Initial({ name, right }: { name: string; right: boolean }) {
  const { initial, strokes } = constellation(name);
  return (
    <g transform={right ? "translate(200 19)" : "translate(87 19)"}>
      {strokes.length ? (
        strokes.map((points, i) => (
          <g key={i}>
            <path
              className="trace"
              pathLength="1"
              d={"M" + points.map((p) => p.join(" ")).join(" ")}
            />
            {points.map(([x, y], k) => (
              <use
                key={k}
                href="#spark"
                transform={
                  "translate(" +
                  x +
                  " " +
                  y +
                  ") scale(" +
                  (k % 2 ? 0.39 : 0.59) +
                  ")"
                }
              />
            ))}
          </g>
        ))
      ) : (
        <text
          x="24"
          y="50"
          textAnchor="middle"
          fontSize="54"
          fill="currentColor"
        >
          {initial}
        </text>
      )}
    </g>
  );
}
function Rays({ n, a, b }: { n: number; a: number; b: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <path
          key={i}
          transform={"rotate(" + (360 * i) / n + ")"}
          d={"M0 " + a + "V" + (i % 4 ? b : b + 6)}
        />
      ))}
    </>
  );
}
function Phase({ index, total }: { index: number; total: number }) {
  return (
    <svg
      className="phase"
      viewBox="-78 -78 156 156"
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth=".7"
      fill="none"
    >
      <circle r="58" strokeDasharray="1 4" />
      <ellipse rx="71" ry="51" transform="rotate(-32)" />
      <use href="#spark" x="-49" y="30" />
      <use href="#spark" x="49" y="-30" />
      {index === total - 1 ? (
        <>
          <circle r="32" fill="currentColor" />
          <Rays n={32} a={37} b={44} />
        </>
      ) : index === 0 ? (
        <use href="#crescent" transform="scale(1.36)" />
      ) : (
        <path
          fill="currentColor"
          d={
            "M0 -33A33 33 0 0 1 0 33 Q" +
            (48 - (index / total) * 124) +
            " 0 0 -33"
          }
        />
      )}
    </svg>
  );
}
export function skyPhotos({
  invitation,
  privateDraftId,
  publishedCover,
  publishedGallery,
  demo,
}: Props) {
  function privateImage(image?: InvitationImage) {
    const id = privatePhotoId(image?.src);
    if (id && image && privateDraftId)
      return { ...image, src: draftMediaPath(privateDraftId, id) };
  }
  return demo
    ? [
        {
          src: "/under-the-same-sky/portrait.webp",
          alt: "A couple embracing at golden hour",
        },
        {
          src: "/under-the-same-sky/dance.webp",
          alt: "A couple dancing beside the water at sunset",
        },
      ]
    : [
        publishedCover ?? privateImage(invitation.coverImage),
        publishedGallery?.[0] ?? privateImage(invitation.gallery?.[0]),
      ];
}
export function UnderTheSameSky(props: Props) {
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
        design="under-the-same-sky"
        couple={props.invitation.couple}
        embedded={props.embedded}
        soundtrack={
          props.invitation.music?.enabled === false
            ? undefined
            : (props.gestureSoundtrack ?? guestTracks["under-the-same-sky"])
        }
      />
      <iframe
        ref={frame}
        title="Under the Same Sky wedding invitation"
        style={{
          display: "block",
          background: "#091631",
          width: "100%",
          margin: "auto",
          height: "100dvh",
          border: 0,
        }}
        src="/under-the-same-sky/frame.html"
      />
      {mount && createPortal(<Sky {...props} mount={mount} />, mount)}
    </>
  );
}

function Sky(props: Props & { mount: HTMLElement }) {
  const { invitation, demo, mount, liveRsvpSlug } = props;
  const { events, couple, timeZone } = invitation;
  const main = mainCeremony(invitation);
  const hero = heroDetails("under-the-same-sky", invitation);
  const hasMain = Boolean(main);
  const [portrait, scene] = skyPhotos(props);
  const reply =
    invitation.rsvp?.enabled &&
    !!(demo || props.rehearseRsvp || liveRsvpSlug || props.privateDraftId);
  const key = sceneKey([invitation, portrait, scene, reply]);
  useEffect(() => {
    if (!hasMain) return;
    const doc = mount.ownerDocument;
    doc.dispatchEvent(new Event("sky-ready"));
    return () => {
      doc.dispatchEvent(new Event("sky-stop"));
    };
  }, [mount, key, hasMain]);
  if (!main) return <p>Add a ceremony to preview the invitation.</p>;
  const { partnerOne: a, partnerTwo: b } = couple;
  const date = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-IN", { timeZone, ...opts }).format(
      Date.parse(iso),
    );
  const day = (iso: string) => date(iso, { day: "numeric", month: "short" });
  const clock = (iso: string) =>
    date(iso, { timeStyle: "short", hour12: true });
  const venue = main.venue;
  const single = events.every((e) => sameGuestVenue(e.venue, venue));
  const maps = (v: typeof venue) => (
    <a
      className="link"
      target="_blank"
      rel="noopener noreferrer"
      href={sheetDirections(v)}
    >
      Google Maps <span>↗</span>
    </a>
  );
  function photo(image: InvitationImage) {
    const f = image.focalPosition;
    return (
      <Image
        unoptimized
        loading="lazy"
        src={image.src}
        alt={image.alt}
        width={720}
        height={900}
        style={
          f
            ? {
                ...photoScale(f),
                objectPosition: f.x * 100 + "% " + f.y * 100 + "%",
              }
            : undefined
        }
      />
    );
  }
  function calendar() {
    const el = mount.ownerDocument.createElement("a");
    el.href =
      "data:text/calendar;charset=utf-8," +
      encodeURIComponent(
        albumCalendar(invitation, Date.now(), "Under the Same Sky"),
      );
    el.download = "Under-the-Same-Sky.ics";
    el.click();
  }
  return (
    <>
      <div className="world" aria-hidden="true">
        <div className="haze"></div>
        <div className="paint"></div>
        <div className="night"></div>
        <div className="dawn"></div>
        <canvas></canvas>
      </div>
      <svg
        width="0"
        height="0"
        style={{ position: "absolute" }}
        aria-hidden="true"
      >
        <defs>
          <path
            id="spark"
            d="M0 -12 Q1 -1 8 0 Q1 1 0 12 Q-1 1 -8 0 Q-1 -1 0 -12"
            fill="currentColor"
          />
          <g id="crescent">
            <path
              d="M12 -27A30 30 0 1 0 29 8 A25 25 0 1 1 12 -27Z"
              fill="currentColor"
            />
            <use href="#spark" x="12" y="-8" />
            <use href="#spark" transform="translate(27 -21) scale(.42)" />
          </g>
        </defs>
      </svg>
      <button
        className="control"
        aria-label="Pause motion"
        title="Pause motion"
      >
        <svg viewBox="0 0 24 24">
          <path d="M9 6v12M15 6v12" />
        </svg>
      </button>
      <main>
        <section className="hero" id="top" aria-label="Wedding invitation">
          <div className="title">
            <svg className="stars" viewBox="0 0 340 100" aria-hidden="true">
              <path
                className="trace"
                pathLength="1"
                d="M6 29 41 57 87 79 M135 79 153 61 M187 37 200 19 M248 19 294 28 332 48"
              />
              {[
                [6, 29],
                [41, 57],
                [294, 28],
                [332, 48],
              ].map(([x, y]) => (
                <use
                  href="#spark"
                  key={x}
                  transform={"translate(" + x + " " + y + ") scale(.45)"}
                />
              ))}
              <Initial name={a} right={false} />
              <Initial name={b} right />
              <g transform="translate(170 52) scale(.59)">
                <use href="#crescent" />
              </g>
            </svg>
            <div className="tiny">The wedding of</div>
            <h1>
              <span>{a}</span> <i>&amp;</i> <span>{b}</span>
            </h1>
            <p className="when">
              {date(main.startsAt, {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
            <div className="sky-facts">
              <time dateTime={main.startsAt}>{hero?.time}</time>
              <p>{hero?.place}</p>
              <GuestLinks venue={venue} target="celebrations" />
            </div>
            <a
              className="enter"
              href="#letter"
              aria-label="Scroll to the invitation"
            >
              <svg viewBox="0 0 28 46">
                <path d="M14 4v35M7 31l7 8 7-8" />
                <use href="#spark" transform="translate(14 6) scale(.55)" />
              </svg>
            </a>
          </div>
        </section>
        <section id="letter">
          <div className="story rise">
            {portrait && (
              <div className="portrait orbit">
                {photo(portrait)}
                <span />
              </div>
            )}
            <div className="copy">
              <div className="tiny">Under the same sky</div>
              <h2>
                Dear <em>ones,</em>
              </h2>
              {(
                invitation.welcomeNote ||
                "We would love to share our wedding day with you."
              )
                .split("\n")
                .map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              <FamilyStory invitation={invitation} />
              <div className="sign">
                {a} &amp; {b}
              </div>
            </div>
          </div>
        </section>
        <section className="invite rise">
          <svg className="dial" viewBox="-100 -100 200 200" aria-hidden="true">
            <Rays n={88} a={75} b={80} />
            <circle r="70" />
            <ellipse rx="94" ry="42" transform="rotate(-29)" />
            <use href="#crescent" transform="scale(1.3)" />
            <use href="#spark" x="-62" y="32" />
            <use href="#spark" x="63" y="-32" />
          </svg>
          <p>
            {invitation.hosts?.length
              ? invitation.hosts.join(" · ")
              : "Together with our families,"}
            <br />
            we invite you to celebrate
          </p>
          <h2>
            Our <em>wedding</em>
          </h2>
          <p>
            {date(main.startsAt, { dateStyle: "full" })}
            <br />
            {demo ? "Udaipur, Rajasthan" : venue.name}
          </p>
          <div
            className="countdown"
            data-start={main.startsAt}
            role="timer"
            aria-label="Time until the wedding"
          >
            {["Days", "Hours", "Minutes", "Seconds"].map((unit) => (
              <span key={unit}>
                <b>00</b>
                {unit}
              </span>
            ))}
          </div>
          <button className="link" id="save" onClick={calendar}>
            Add to calendar <span>↓</span>
          </button>
        </section>
        <section id="celebrations">
          <header className="rise">
            <div className="tiny">
              {demo ? "13 – 14 February" : "Under the same sky"}
            </div>
            <h2>
              The <em>celebrations</em>
            </h2>
          </header>
          <div id="events">
            {events.map((e, i) => (
              <article
                className="rise"
                key={e.id}
                data-yg-main={e.id === main.id || undefined}
              >
                <div>
                  <Phase index={i} total={events.length} />
                </div>
                <div>
                  <div className="tiny">
                    {day(e.startsAt)} · {clock(e.startsAt)}
                    {e.endsAt && !demo && " – " + clock(e.endsAt)}
                  </div>
                  <h3>{e.title}</h3>
                  {e.location && <p>{e.location}</p>}
                  {e.description && <p>{e.description}</p>}
                  {e.dressCode && <small>{e.dressCode}</small>}
                  {!single && (
                    <>
                      <p>
                        {e.venue.name}
                        <br />
                        {e.venue.address}
                      </p>
                      {maps(e.venue)}
                      {e !== main && <AddressCopy venue={e.venue} />}
                    </>
                  )}
                  {e.venue.arrivalNote && e !== main && (
                    <p>{e.venue.arrivalNote}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
        <section id="place">
          <div className="story rise">
            {scene && (
              <div className="landscape orbit">
                {photo(scene)}
                <span />
              </div>
            )}
            <div className="copy">
              <div className="tiny">
                {single ? "All celebrations at" : "Wedding venue"}
              </div>
              <h2>
                {demo && venue.name === "The Leela Palace" ? (
                  <>
                    The Leela
                    <br />
                    <em>Palace</em>
                  </>
                ) : (
                  venue.name
                )}
              </h2>
              <p>{venue.address}</p>
              {venue.arrivalNote && <p>{venue.arrivalNote}</p>}
              {maps(venue)}
              <AddressCopy venue={venue} />
            </div>
          </div>
        </section>
        <section className="end" id="rsvp">
          <div className="rise">
            <div className="tiny">
              {a} &amp; {b}
            </div>
            <h2>
              See you <em>there{reply ? "?" : "."}</em>
            </h2>
            <p>
              {demo
                ? "Kindly reply by 15 January 2027"
                : date(main.startsAt, { dateStyle: "long" })}
            </p>
            {reply && (
              <button className="rsvp" id="open">
                RSVP <span>✧</span>
              </button>
            )}
          </div>
          <footer>
            {demo && <button id="credits">Credits</button>}
            <a href="#top">Back to the stars ↑</a>
          </footer>
        </section>
      </main>
      {reply && (
        <dialog id="reply" aria-labelledby="replytitle">
          <button className="close" aria-label="Close">
            ×
          </button>
          <h2 id="replytitle">
            Your <em>reply</em>
          </h2>
          <MazhaRsvp
            liveSlug={liveRsvpSlug}
            production={props.productionRsvp}
          />
        </dialog>
      )}
      {demo && (
        <dialog id="sources" aria-label="Credits">
          <button className="close" aria-label="Close">
            ×
          </button>
          <h2>
            Under the
            <br />
            <em>Same Sky</em>
          </h2>
          <p>
            A Yugma invitation with fictional wedding details and original
            AI-assisted lake illustrations.
          </p>
          <p>Photographs from two shoots on Unsplash.</p>
          <a
            href="https://unsplash.com/photos/a-couple-embracing-outdoors-during-golden-hour-BaZ-QDAuooM"
            target="_blank"
            rel="noopener"
          >
            Portrait · @royalfoto
          </a>
          <br />
          <a
            href="https://unsplash.com/photos/silhouette-of-two-people-dancing-p0vZplFhKYI"
            target="_blank"
            rel="noopener"
          >
            Dusk · @vowsonthemove
          </a>
          <br />
          <a href="https://unsplash.com/license" target="_blank" rel="noopener">
            Unsplash License
          </a>
        </dialog>
      )}
    </>
  );
}
