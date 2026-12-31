"use client";
import { sameGuestVenue } from "@/lib/venue-directions";
import { FamilyStory, GuestLinks, AddressCopy } from "../GuestDetails";
import { heroDetails } from "../ceremony";
import { InvitationOpening } from "@/invitations/renderer/InvitationOpening";
import { usePhoneSection } from "@/components/studio/phoneNavigation";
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
import { credits, initial } from "./content";
export function hoursPhotos({
  privateDraftId,
  invitation,
  publishedCover,
  publishedGallery,
  demo,
}: Props) {
  function resolve(image?: InvitationImage) {
    const id = privatePhotoId(image?.src);
    if (privateDraftId && id && image)
      return { ...image, src: draftMediaPath(privateDraftId, id) };
  }
  const stock = (key: string, alt = "") => ({
    src: "/after-hours/" + key + ".webp",
    alt,
  });
  const cover = publishedCover ?? resolve(invitation.coverImage);
  const gallery = publishedGallery ?? invitation.gallery?.map(resolve) ?? [];
  const photos: (InvitationImage | undefined)[] = [];
  gallery.forEach((image, i) => {
    photos[image?.position ?? i] = image;
  });
  const fallback = stock("glow");
  return {
    cover: demo
      ? stock("street", "Newlyweds under an arch of lights")
      : (cover ?? fallback),
    letter: demo ? stock("veil", "A bride smiling behind her veil") : photos[0],
    closing: demo
      ? stock("last", "Cutting the cake under a spotlight")
      : (photos[1] ?? fallback),
    evening: demo
      ? stock("toast", "Guests holding sparklers")
      : (photos[2] ?? fallback),
    attire: demo ? stock("tie", "Black tie") : (photos[3] ?? stock("tie")),
    events: invitation.events.map((_, i) =>
      demo
        ? stock(["light", "dinner", "party"][i] ?? "glow")
        : (photos[i + 4] ?? fallback),
    ),
  };
}
export function AfterHours(props: Props) {
  const editing = usePhoneSection() !== null;
  const music =
    props.embedded || editing || props.invitation.music?.enabled === false
      ? undefined
      : props.gestureSoundtrack;
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  function play() {
    const track = audio.current;
    if (!track) return;
    track.volume = 0.5;
    void track.play().catch(() => setPlaying(false));
  }
  function toggleMusic() {
    if (audio.current?.paused) play();
    else audio.current?.pause();
  }
  useEffect(() => {
    const track = audio.current;
    return () => {
      if (track && !track.paused) track.pause();
    };
  }, [music]);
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
        design="after-hours"
        embedded={props.embedded}
        couple={props.invitation.couple}
        onBegin={play}
      />
      {music && (
        <audio
          key={music}
          ref={audio}
          loop
          preload="none"
          src={music}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setPlaying(false)}
        />
      )}
      <iframe
        ref={frame}
        title="After Hours wedding invitation"
        style={{
          display: "block",
          background: "#0c0b0a",
          width: "100%",
          margin: "auto",
          height: "100dvh",
          border: 0,
        }}
        src="/after-hours/frame.html"
      />
      {mount &&
        createPortal(
          <Hours
            {...props}
            mount={mount}
            playing={playing}
            toggleMusic={music ? toggleMusic : undefined}
          />,
          mount,
        )}
    </>
  );
}

function Hours(
  props: Props & {
    mount: HTMLElement;
    playing: boolean;
    toggleMusic?: () => void;
  },
) {
  const { invitation, demo, mount, liveRsvpSlug } = props;
  const { events, couple, timeZone } = invitation;
  const main = mainCeremony(invitation);
  const hero = heroDetails("after-hours", invitation);
  const hasMain = Boolean(main);
  const photos = hoursPhotos(props);
  const reply =
    invitation.rsvp?.enabled &&
    !!(demo || props.rehearseRsvp || liveRsvpSlug || props.privateDraftId);
  const key = sceneKey([invitation, photos, reply]);
  useEffect(() => {
    if (!hasMain) return;
    const doc = mount.ownerDocument;
    doc.dispatchEvent(new Event("hours-ready"));
    return () => {
      doc.dispatchEvent(new Event("hours-stop"));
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
      className="line"
      target="_blank"
      rel="noopener noreferrer"
      href={sheetDirections(v)}
    >
      Google Maps <span>↗</span>
    </a>
  );
  function photo(image: InvitationImage, eager = false) {
    const f = image.focalPosition;
    return (
      <Image
        unoptimized
        loading={eager ? "eager" : "lazy"}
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
      encodeURIComponent(albumCalendar(invitation, Date.now(), "After Hours"));
    el.download = "After-Hours.ics";
    el.click();
  }

  const names = a + " & " + b;
  const monogram = (
    <>
      {initial(a)}
      <i>&amp;</i>
      {initial(b)}
    </>
  );
  const attire = events.filter((e) => e.dressCode);
  const dateParts = date(main.startsAt, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).split(/\D+/);
  const long = events.some(
    (e) =>
      [e.title, e.location, e.description, !single && e.venue.address].join("")
        .length > 125,
  );
  return (
    <>
      <header>
        <button id="menu" aria-label="Invitation menu" aria-haspopup="dialog">
          <span />
          <span />
        </button>
        <a className="mono" href="#start" aria-label="Back to the beginning">
          {monogram}
        </a>
        {props.toggleMusic ? (
          <button
            id="music"
            aria-label={props.playing ? "Pause music" : "Play music"}
            aria-pressed={props.playing}
            onClick={props.toggleMusic}
          >
            <span />
            <span />
            <span />
            <span />
            <span />
          </button>
        ) : (
          <span />
        )}
        <div id="progress" />
      </header>
      <main>
        <section id="start">
          <div className="poster">
            <div className="street">{photo(photos.cover, true)}</div>
            <div className="names">
              <p className="label">The wedding of</p>
              <h1>
                <span>{a}</span>{" "}
                <span>
                  <i className="ink">
                    &amp;
                    <svg aria-hidden="true" viewBox="0 0 80 92">
                      <path
                        pathLength="1"
                        d="M57 19C69 4 45 0 32 14C18 29 22 43 36 40C48 37 32 31 17 43C-5 61 4 88 30 84C49 81 66 61 54 50C43 40 20 55 24 64C29 73 40 51 58 48C72 45 79 37 74 30"
                      />
                    </svg>
                  </i>
                  {b}
                </span>
              </h1>
            </div>
            <div className="date">
              <p>{dateParts.join(" · ")}</p>
              <div className="night-facts">
                <time dateTime={main.startsAt}>{hero?.time}</time>
                <div>{hero?.place}</div>
                <GuestLinks venue={venue} target="programme" />
              </div>
            </div>
            <a
              href="#invitation"
              className="down"
              aria-label="Read the invitation"
            >
              <svg viewBox="0 0 20 44" fill="none" stroke="currentColor">
                <path d="M10 0v41m-7-8 7 8 7-8" />
              </svg>
            </a>
          </div>
        </section>
        <section
          id="invitation"
          className={!photos.letter ? "solo" : undefined}
        >
          {photos.letter && <div className="veil">{photo(photos.letter)}</div>}
          <div className="letter reveal">
            <div className="label">A note from us</div>
            <h2>
              {demo ? (
                <>
                  One more <em>song.</em>
                </>
              ) : (
                <>
                  Dear <em>ones,</em>
                </>
              )}
            </h2>
            {invitation.hosts?.length ? (
              <p>{invitation.hosts.join(" · ")}</p>
            ) : null}
            {(
              invitation.welcomeNote ||
              "We would love to celebrate our wedding with you."
            )
              .split("\n")
              .map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            <FamilyStory invitation={invitation} />
            <div className="signature">{names}</div>
          </div>
        </section>
        <section className="titlecard">
          <div className="reveal">
            <div className="label gold">
              {date(main.startsAt, { dateStyle: "full" })}
            </div>
            <h2>
              The <em>{demo ? "evening" : "celebrations"}</em>
            </h2>
            {invitation.showCountdown !== false && (
              <div
                id="timer"
                data-start={main.startsAt}
                role="timer"
                aria-label="Time until the wedding"
              >
                {["Days", "Hours", "Minutes", "Seconds"].map((unit) => (
                  <span key={unit}>
                    <strong>00</strong>
                    {unit}
                  </span>
                ))}
              </div>
            )}
            <button className="line" id="calendar" onClick={calendar}>
              Save the date <span>↓</span>
            </button>
          </div>
        </section>
        <section
          id="programme"
          className={long ? "expanded" : undefined}
          aria-label="Programme"
          style={
            {
              "--duration": 100 + 108 * (events.length - 1) + "svh",
            } as React.CSSProperties
          }
        >
          <div className="stage">
            <div className="scenes">
              {events.map((e, i) => (
                <article
                  key={e.id}
                  data-yg-main={e.id === main.id || undefined}
                  data-party={
                    /after[ -]?party/i.test(e.title) ? "yes" : undefined
                  }
                >
                  {photo(photos.events[i])}
                  <div className="credit">
                    <div className="label gold">
                      {clock(e.startsAt)}
                      {e.endsAt && !demo && " – " + clock(e.endsAt)} &nbsp; /
                      &nbsp; {day(e.startsAt)}
                    </div>
                    <h3>
                      {e.title.slice(0, e.title.lastIndexOf(" ") + 1)}
                      <em>{e.title.slice(e.title.lastIndexOf(" ") + 1)}</em>
                    </h3>
                    {e.location && <p>{e.location}</p>}
                    {e.description && <p className="detail">{e.description}</p>}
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
                    {e !== main && e.venue.arrivalNote && (
                      <p>{e.venue.arrivalNote}</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
            <div className="skip" hidden={events.length < 2}>
              <button aria-label="Previous event" id="prev">
                ←
              </button>
              <div className="markers">
                {events.map((e, i) => (
                  <button key={e.id} aria-label={e.title}>
                    {String(i + 1).padStart(2, "0")}
                  </button>
                ))}
              </div>
              <button aria-label="Next event" id="next">
                →
              </button>
            </div>
          </div>
        </section>
        <section id="venue">
          <Image
            className="glow"
            loading="lazy"
            src="/after-hours/glow.webp"
            alt=""
            width={680}
            height={907}
            unoptimized
          />
          <div className="location reveal">
            <div className="label gold">
              {single ? "All celebrations at" : "Wedding venue"}
            </div>
            <h2>
              {demo && venue.name === "The Taj Mahal Palace" ? (
                <>
                  The Taj Mahal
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
        </section>
        {attire.length > 0 && (
          <section id="attire">
            <div className="portrait">{photo(photos.attire)}</div>
            <div className="reveal">
              <div className="label">The dress code</div>
              <h2>
                {demo ? (
                  <>
                    Black <em>tie.</em>
                  </>
                ) : (
                  <>
                    What to <em>wear</em>
                  </>
                )}
              </h2>
              {attire.map((e) => (
                <div className="look" key={e.id}>
                  {!demo && <strong>{e.title}</strong>}
                  <p>
                    {demo
                      ? e.dressCode?.replace("Black tie. ", "")
                      : e.dressCode}
                  </p>
                </div>
              ))}
              <div className="swatches" aria-label="Invitation palette">
                {["#161515", "#51443e", "#c8a771", "#fdf8ed"].map((color) => (
                  <span key={color} style={{ background: color }} />
                ))}
              </div>
            </div>
          </section>
        )}
        <section className="encore" aria-label="After hours">
          <div className="strip">
            {photo(photos.evening)}
            <p>After Hours</p>
          </div>
        </section>
        <section id="reply">
          {photo(photos.closing)}
          <div className="answer reveal">
            {demo && <p className="label gold">Kindly reply by 20 October</p>}
            <h2>
              {invitation.closingNote || (
                <>
                  Stay <em>late</em>
                  <br />
                  with us.
                </>
              )}
            </h2>
            {reply && (
              <button id="respond" className="cta">
                RSVP <span>↗</span>
              </button>
            )}
            <div className="signature">{names}</div>
            <div className="seal gold">{monogram}</div>
          </div>
          <footer>
            {demo && <button id="credits">Credits</button>}
            <a href="#start">Back to top ↑</a>
          </footer>
        </section>
      </main>
      <dialog id="index" aria-label="Invitation menu">
        <button className="close" aria-label="Close menu">
          ×
        </button>
        <div className="label gold">{names}</div>
        <nav>
          <a href="#invitation">Our note</a>
          <a href="#programme">Programme</a>
          <a href="#venue">Venue</a>
          {attire.length > 0 && <a href="#attire">Dress code</a>}
          <a href="#reply">{reply ? "RSVP" : "Last dance"}</a>
        </nav>
        <button id="motion" className="line">
          Reduce motion
        </button>
      </dialog>
      {reply && (
        <dialog id="rsvp" aria-labelledby="replytitle">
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
        <dialog id="details" aria-label="Credits">
          <button className="close" aria-label="Close">
            ×
          </button>
          <h2>
            After <em>Hours</em>
          </h2>
          <p>
            Fictional invitation with photographs from several shoots under the{" "}
            <a
              href="https://unsplash.com/license"
              target="_blank"
              rel="noopener noreferrer"
            >
              Unsplash License
            </a>
            .
          </p>
          <ul>
            {credits.map(([name, url]) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  {name} ↗
                </a>
              </li>
            ))}
          </ul>
        </dialog>
      )}
    </>
  );
}
