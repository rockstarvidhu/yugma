"use client";
import { sameGuestVenue } from "@/lib/venue-directions";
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

import { sheetPhotos, sheetDirections } from "../contact-sheet/ContactSheet";
import { layoutFor } from "./content";
export const demoPhotos = [
  "cover",
  "portrait",
  "ride",
  "black",
  "embrace",
  "henna",
  "evening",
  "rings",
  "lake",
].map((name, i) => ({
  src: "/wedding-issue/" + name + ".webp",
  alt: [
    "A couple beside a vintage Mercedes",
    "A bride framed by the car window",
    "The couple in the back seat",
    "A monochrome portrait under trees",
    "A quiet embrace",
    "A mehendi design",
    "Garden lights at dusk",
    "Two wedding rings",
    "Jal Mahal at dusk",
  ][i],
}));
export function venueImage(
  { invitation, privateDraftId, publishedPhotos, demo }: Props,
  legacy?: InvitationImage,
): InvitationImage | undefined {
  if (invitation.showVenueImage === false) return;
  if (publishedPhotos?.issueVenue) return publishedPhotos.issueVenue;
  const source = invitation.issueVenue;
  if (source) {
    const id = privatePhotoId(source.src);
    return id && privateDraftId
      ? { ...source, src: draftMediaPath(privateDraftId, id) }
      : undefined;
  }
  if (demo || invitation.showVenueImage === undefined) return legacy;
}
export function WeddingIssue(props: Props) {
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
        design="wedding-issue"
        embedded={props.embedded}
        soundtrack={
          props.invitation.music?.enabled === false
            ? undefined
            : (props.gestureSoundtrack ?? guestTracks["wedding-issue"])
        }
      />
      <iframe
        ref={frame}
        title="The Wedding Issue wedding invitation"
        style={{
          display: "block",
          background: "#f6efdf",
          width: "100%",
          margin: "auto",
          height: "100dvh",
          border: 0,
        }}
        src="/wedding-issue/frame.html"
      />
      {mount &&
        createPortal(
          <Issue
            {...props}
            showCoverText={opened || editing || !!props.embedded}
            mount={mount}
          />,
          mount,
        )}
    </>
  );
}

function Issue(props: Props & { mount: HTMLElement; showCoverText: boolean }) {
  const { invitation, demo, mount, liveRsvpSlug } = props;
  const { events, couple, timeZone } = invitation;
  const main = mainCeremony(invitation);
  const hero = heroDetails("wedding-issue", invitation);
  const hasMain = Boolean(main);
  const images: InvitationImage[] = demo ? demoPhotos : sheetPhotos(props);
  const key = sceneKey([images, invitation]);
  useEffect(() => {
    if (!hasMain) return;
    const doc = mount.ownerDocument;
    doc.dispatchEvent(new Event("issue-ready"));
    return () => {
      doc.dispatchEvent(new Event("issue-stop"));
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
  function photo(i: number, hero = false) {
    return renderPhoto(frameAt(images, i), hero);
  }
  function renderPhoto(im: InvitationImage | undefined, hero = false) {
    const fp = im?.focalPosition;
    return im ? (
      <Image
        unoptimized
        className={hero ? "hero" : undefined}
        loading={hero ? "eager" : "lazy"}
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
    a.download = "The-Wedding-Issue.ics";
    a.href =
      "data:text/calendar;charset=utf-8," +
      encodeURIComponent(
        albumCalendar(invitation, Date.now(), "The Wedding Issue"),
      );
    a.click();
  }
  const { partnerOne: a, partnerTwo: b } = couple;
  const names = (
    <>
      {a} <i>&amp;</i> {b}
    </>
  );
  const month = format(main.startsAt, { month: "short", year: "numeric" });
  const date = format(main.startsAt, {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  }).replaceAll("/", ".");
  const day = (iso: string) => format(iso, { day: "2-digit", month: "short" });
  const sorted = events
    .map((e) => e.startsAt)
    .sort((a, b) => Date.parse(a) - Date.parse(b));
  const range = Array.from(
    new Set([day(sorted[0]), day(sorted[sorted.length - 1])]),
  ).join(" — ");
  const postcard = Math.min(5 + events.length, images.length - 1);
  const positioned = images.some((p) => p.position !== undefined);
  const addressPhoto = venueImage(
    props,
    positioned ? undefined : images[postcard],
  );
  const essayStart =
    demo || addressPhoto === images[postcard]
      ? postcard + 1
      : 5 + events.length;
  const extra = positioned
    ? images.filter((p) => (p.position ?? -1) >= 9)
    : images.slice(essayStart);
  const number = (i: number) => String(i).padStart(2, "0");
  const maps = (place: typeof venue) => (
    <a
      className="line map micro"
      href={sheetDirections(place)}
      target="_blank"
      rel="noopener noreferrer"
    >
      Google Maps <span>↗</span>
    </a>
  );
  return (
    <>
      <main>
        <section id="cover" className="opening">
          <div className="desk">
            <div className="print left">{photo(2)}</div>
            <div className="print right">{photo(1)}</div>
            <div className="cover">
              {photo(0, true)}
              <div className="coverType">
                <div className="flag micro">
                  <span>Vol. 01</span>
                  <span>Wedding edition</span>
                  <span>{month}</span>
                </div>
                <h1>
                  <span>{a.toUpperCase()}</span>{" "}
                  <span>
                    <i>&amp;</i>
                    {b.toUpperCase()}
                  </span>
                </h1>
              </div>
              <div className="coverfoot">
                <div className="issue-facts">
                  <time dateTime={main.startsAt}>{hero?.when}</time>
                  <div>{hero?.place}</div>
                  <GuestLinks venue={venue} target="events" />
                </div>
                <div className="edition">
                  The Wedding
                  <br />
                  <i>Issue</i>
                </div>
                <div className="code" aria-hidden="true">
                  <div></div>
                  {date}
                </div>
                {props.showCoverText && (
                  <a href="#letter" className="read micro">
                    Open issue <span>↓</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>
        <div className="book">
          <nav className="micro" aria-label="Issue navigation">
            <button id="contents" aria-haspopup="dialog">
              <span className="menuIcon" aria-hidden="true"></span> Index
            </button>
            <a href="#cover" className="mono">
              {Array.from(a)[0]}
              <i>&amp;</i>
              {Array.from(b)[0]}
            </a>
            {showRsvp ? (
              <button className="respond">RSVP ↗</button>
            ) : (
              <a href="#events">Events</a>
            )}
            <div className="progress"></div>
          </nav>
          <MeetCouple design="issue" invitation={invitation} />
          <section className="letter page" id="letter">
            <div className="folio micro">
              <span>01 &nbsp; / &nbsp; The invitation</span>
              <span>{month}</span>
            </div>
            <div className="letterGrid">
              <div className="copy">
                <h2>
                  Dear <i>ones,</i>
                </h2>
                {(
                  invitation.welcomeNote ||
                  "Together with our families, we invite you to celebrate our wedding."
                )
                  .split("\n")
                  .map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                <FamilyStory invitation={invitation} />
                <div className="signature">{names}</div>
                <button id="calendar" onClick={calendar} className="line micro">
                  Add to calendar <span>↓</span>
                </button>
              </div>
              {!!images.length && (
                <figure className="full">
                  <div className="crop">{photo(2)}</div>
                  <figcaption className="micro">
                    Fig. 01 &nbsp; / &nbsp;{" "}
                    {demo ? "The back seat" : "Our story"}
                  </figcaption>
                </figure>
              )}
            </div>
          </section>
          <section id="story" hidden={images.length < 2} className="story">
            <div className="storyStage">
              <div className="spread">
                <div className="storyCaption">
                  <div className="micro">02 &nbsp; / &nbsp; A photo essay</div>
                  <h2>
                    Just
                    <br />
                    <i>us.</i>
                  </h2>
                </div>
                <figure>
                  <div className="crop">{photo(3)}</div>
                  <figcaption>
                    01 &nbsp; / &nbsp; {demo ? "In black" : "Together"}
                  </figcaption>
                </figure>
              </div>
              <div className="spread">
                <figure>
                  <div className="crop">{photo(1)}</div>
                  <figcaption>
                    02 &nbsp; / &nbsp;{" "}
                    {demo ? "The passenger seat" : "A moment"}
                  </figcaption>
                </figure>
                <div className="quote">
                  {demo ? (
                    <>
                      “You were the only person I wanted to tell about my first
                      date <i>with you.</i>”
                    </>
                  ) : (
                    names
                  )}
                </div>
              </div>
              <div className="spread">
                <figure>
                  <div className="crop">{photo(4)}</div>
                  <figcaption>
                    03 &nbsp; / &nbsp; {demo ? "Somewhere quiet" : "Us"}
                  </figcaption>
                </figure>
                <div className="endnote micro">
                  {names} · {demo ? "Jaipur" : month}
                </div>
              </div>
              {extra.map((im, i) => (
                <div className="spread" key={im.src + i}>
                  <figure>
                    <div className="crop">{renderPhoto(extra[i])}</div>
                    <figcaption>
                      {number(i + 4)} / {month}
                    </figcaption>
                  </figure>
                </div>
              ))}
              <div className="storyNav micro">
                <button aria-label="Previous photograph" id="prev">
                  ←
                </button>
                <span id="count">01 / 03</span>
                <button aria-label="Next photograph" id="next">
                  →
                </button>
              </div>
            </div>
          </section>
          <section className="page events" id="events">
            <div className="folio micro">
              <span>03 &nbsp; / &nbsp; The celebrations</span>
              <span>{range}</span>
            </div>
            <h2>
              {demo ? (
                <>
                  The <i>weekend</i>
                </>
              ) : (
                <>
                  The <i>events</i>
                </>
              )}
            </h2>
            <div id="agenda">
              {events.map((event, i) => {
                const layout = layoutFor(event, main);
                const counter = (
                  <div className="counter micro">
                    Nº {number(i + 1)}
                    <span>
                      {format(event.startsAt, { weekday: "short" })} ·{" "}
                      {day(event.startsAt)} ·{" "}
                      {format(event.startsAt, {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                      })}
                    </span>
                  </div>
                );
                const image = (
                  <div className="crop">
                    {photo(
                      demo
                        ? layout === "lead"
                          ? 5
                          : layout === "night"
                            ? 6
                            : 7
                        : i + 5,
                    )}
                  </div>
                );
                return (
                  <article
                    key={event.id}
                    data-yg-main={event.id === main.id || undefined}
                    className={layout + (images.length ? "" : " without")}
                  >
                    {layout === "feature" ? (
                      <>
                        {counter}
                        {!!images.length && (
                          <div className="heroSpread">
                            <div className="crop">{photo(2)}</div>
                            {images.length > 1 && (
                              <div className="inset">{image}</div>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      !!images.length && image
                    )}
                    <div className="info">
                      {layout !== "feature" && counter}
                      <h3
                        className={
                          event.title.length > 8 ? "extended" : undefined
                        }
                      >
                        {event.title}
                      </h3>
                      <div className="details">
                        {event.endsAt && (
                          <p className="micro">
                            Until {format(event.endsAt, { timeStyle: "short" })}
                            {day(event.endsAt) !== day(event.startsAt)
                              ? " · " + day(event.endsAt)
                              : ""}
                          </p>
                        )}
                        {event.location && <p>{event.location}</p>}
                        {event.description && (
                          <p className="location">{event.description}</p>
                        )}
                        {(!demo || !sameGuestVenue(event.venue, venue)) && (
                          <>
                            <p className="location">
                              {event.venue.name}
                              <br />
                              {event.venue.address}
                            </p>
                            {event.venue.arrivalNote && (
                              <p className="location">
                                {event.venue.arrivalNote}
                              </p>
                            )}
                            {maps(event.venue)}
                            {event !== main && (
                              <AddressCopy venue={event.venue} />
                            )}
                          </>
                        )}
                        {event.dressCode && (
                          <p className="micro">{event.dressCode}</p>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
          <section id="venue" className="venue page">
            <div className="folio micro">
              <span>04 &nbsp; / &nbsp; Wedding venue</span>
              <span>{demo ? "Rajasthan" : day(main.startsAt)}</span>
            </div>
            <div className={addressPhoto ? "venueGrid" : "venueGrid textOnly"}>
              <div>
                <div className="micro">
                  {demo ? "Jaipur / India" : main.title}
                </div>
                <h2>
                  {demo && venue.name === "Rambagh Palace" ? (
                    <>
                      Rambagh
                      <br />
                      <i>Palace</i>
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
              {addressPhoto && (
                <figure>
                  <div className="crop">{renderPhoto(addressPhoto)}</div>
                  <figcaption className="micro">
                    {demo
                      ? "Postcard from Jaipur / Jal Mahal"
                      : addressPhoto.caption || venue.name}
                  </figcaption>
                </figure>
              )}
            </div>
          </section>
          <section className="back" id="reply">
            {photo(3)}
            <div>
              <div className="micro">05 &nbsp; / &nbsp; The last word</div>
              <h2>
                See you
                <br />
                <i>{demo ? "in Jaipur." : "there."}</i>
              </h2>
              {demo && <p>Kindly reply by 10 January 2027.</p>}
              {showRsvp && (
                <button className="respond micro">RSVP &nbsp; ↗</button>
              )}
            </div>
          </section>
          <footer className="micro">
            {demo && <button id="credits">Photo credits</button>}
            <a href="#cover">Back to cover ↑</a>
          </footer>
        </div>
      </main>
      <dialog id="index" aria-label="Issue index">
        <button className="close" aria-label="Close">
          ×
        </button>
        <div className="micro">The Wedding Issue</div>
        <h2>Index</h2>
        <div className="links">
          <a href="#letter">The invitation</a>
          {images.length >= 2 && <a href="#story">A photo essay</a>}
          <a href="#events">The celebrations</a>
          <a href="#venue">Wedding venue</a>
          <a href="#reply">{showRsvp ? "RSVP" : "The last word"}</a>
        </div>
        <button id="motion" className="line micro">
          Reduce motion
        </button>
      </dialog>
      {showRsvp && (
        <dialog id="rsvp" aria-label="RSVP">
          <button className="close" aria-label="Close">
            ×
          </button>
          <h2>RSVP</h2>
          <MazhaRsvp
            liveSlug={liveRsvpSlug}
            production={props.productionRsvp}
          />
        </dialog>
      )}
      {demo && (
        <dialog id="sources" aria-label="Image credits">
          <button className="close" aria-label="Close">
            ×
          </button>
          <div className="micro">The Wedding Issue</div>
          <h2>Credits</h2>
          <p>
            Real photographs from several shoots, used under the{" "}
            <a
              href="https://unsplash.com/license"
              rel="noopener noreferrer"
              target="_blank"
            >
              Unsplash License
            </a>
            . The couple’s names and wedding details are fictional.
          </p>
          <ul>
            <li>
              <a
                href="https://unsplash.com/photos/a-man-and-a-woman-standing-next-to-a-car-lj6_-FoCHng"
                target="_blank"
                rel="noopener noreferrer"
              >
                cover &nbsp; / &nbsp; @shades_by_43 ↗
              </a>
            </li>
            <li>
              <a
                href="https://unsplash.com/photos/a-woman-sitting-in-a-car-wearing-a-tiara-_4Nn_YSADxY"
                target="_blank"
                rel="noopener noreferrer"
              >
                portrait &nbsp; / &nbsp; @shades_by_43 ↗
              </a>
            </li>
            <li>
              <a
                href="https://unsplash.com/photos/a-couple-of-people-that-are-standing-in-the-dirt-xwiS7qkkji4"
                target="_blank"
                rel="noopener noreferrer"
              >
                black &nbsp; / &nbsp; @shades_by_43 ↗
              </a>
            </li>
            <li>
              <a
                href="https://unsplash.com/photos/a-man-and-woman-sitting-in-the-back-of-a-car-MDsZXdTp_Kw"
                target="_blank"
                rel="noopener noreferrer"
              >
                ride &nbsp; / &nbsp; @shades_by_43 ↗
              </a>
            </li>
            <li>
              <a
                href="https://unsplash.com/photos/a-man-holding-a-woman-in-his-arms-aodC5OimCvo"
                target="_blank"
                rel="noopener noreferrer"
              >
                embrace &nbsp; / &nbsp; @shades_by_43 ↗
              </a>
            </li>
            <li>
              <a
                href="https://unsplash.com/photos/a-close-up-of-a-person-holding-two-wedding-rings-uRWekN5S39g"
                target="_blank"
                rel="noopener noreferrer"
              >
                rings &nbsp; / &nbsp; @awesomesauce_creative ↗
              </a>
            </li>
            <li>
              <a
                href="https://unsplash.com/photos/black-mehndi-tatoo-2Kdh80yEF84"
                target="_blank"
                rel="noopener noreferrer"
              >
                henna &nbsp; / &nbsp; @pixel_talkies ↗
              </a>
            </li>
            <li>
              <a
                href="https://unsplash.com/photos/a-couple-of-people-that-are-standing-in-the-street-kxM1q6_b29c"
                target="_blank"
                rel="noopener noreferrer"
              >
                evening &nbsp; / &nbsp; @abhishekvats ↗
              </a>
            </li>
            <li>
              <a
                href="https://unsplash.com/photos/a-large-yellow-building-sitting-on-top-of-a-lake-IN39ErEadiQ"
                target="_blank"
                rel="noopener noreferrer"
              >
                lake &nbsp; / &nbsp; @vedant17 ↗
              </a>
            </li>
          </ul>
        </dialog>
      )}
    </>
  );
}
