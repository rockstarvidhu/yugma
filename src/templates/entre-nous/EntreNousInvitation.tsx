"use client";

import { FamilyStory, GuestLinks, AddressCopy } from "../GuestDetails";
import { heroDetails } from "../ceremony";
import { photoScale } from "@/lib/photo-framing";
import { usePhoneSection } from "@/components/studio/phoneNavigation";
import Image from "next/image";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import { venueDirections } from "@/lib/venue-directions";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { BackgroundMusic } from "@/invitations/renderer/BackgroundMusic";
import { MazhaRsvp } from "@/templates/mazha/MazhaRsvp";
import type { InvitationTemplateProps } from "../types";
import {
  entreNousCouplePhoto,
  entreNousGallerySlots,
  entreNousSamplePhotos,
  type EntreNousPhotoSlot,
} from "./content";
import "./entre-nous.css";

type Photo = CoverPhotoSource & { caption?: string };

function firstInitial(name: string) {
  const trimmed = name.trim();
  return (
    trimmed.match(/\p{L}\p{M}*/u)?.[0] ??
    Array.from(trimmed)[0] ??
    ""
  ).toUpperCase();
}

function HeroAmpersand() {
  const maskId = useId();

  return (
    <svg
      className="entre-ampersand"
      width={2067}
      height={761}
      viewBox="0 0 2067 761"
      aria-hidden="true"
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" width={2067} height={761}>
          <g
            fill="none"
            stroke="white"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              className="entre-ampersand-stroke"
              pathLength={1}
              strokeWidth={62}
              d="M 24 593 C 141 440 393 326 598 332 C 701 337 748 369 813 370 C 873 369 939 344 1008 312"
            />
            <path
              className="entre-ampersand-stroke"
              pathLength={1}
              strokeWidth={80}
              d="M 1008 312 C 1085 265 1150 230 1189 157 C 1218 101 1194 75 1159 78 C 1090 84 1039 143 1012 207 C 980 278 1022 367 1094 429 C 1164 487 1230 522 1302 546 C 1380 566 1477 538 1527 484"
            />
            <path
              className="entre-ampersand-stroke"
              pathLength={1}
              strokeWidth={92}
              d="M 1008 312 C 949 342 894 393 868 438 C 831 501 837 533 872 550 C 942 575 1053 508 1128 447 C 1255 344 1366 273 1512 270 C 1666 260 1798 325 1889 334 C 1947 342 2006 314 2041 281"
            />
          </g>
          <rect
            className="entre-ampersand-complete"
            width={2067}
            height={761}
            fill="white"
          />
        </mask>
      </defs>
      <image
        href="/templates/entre-nous/decor/ornate-ivory-ampersand.png"
        width={2067}
        height={761}
        mask={`url(#${maskId})`}
      />
    </svg>
  );
}

function PortraitImage({
  photo,
  sizes,
  eager,
  full,
}: {
  photo?: Photo;
  sizes: string;
  eager?: boolean;
  full?: boolean;
}) {
  const [failed, setFailed] = useState("");
  if (!photo || photo.src === failed) {
    return <span className="entre-photo-placeholder" aria-hidden="true" />;
  }
  const { x, y } = photo.focalPosition ?? { x: 0.5, y: 0.5 };
  return (
    <Image
      src={photo.src}
      alt={photo.alt}
      fill
      sizes={sizes}
      unoptimized
      loading={eager ? "eager" : "lazy"}
      style={{
        ...photoScale(photo.focalPosition),
        objectPosition: full ? "center" : `${100 * x}% ${100 * y}%`,
      }}
      onError={() => setFailed(photo.src)}
    />
  );
}

function Album({ photos }: { photos: Photo[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<number | null>(null);
  const [selected, setSelected] = useState(0);

  function move(delta: number) {
    setSelected((index) => (index + delta + photos.length) % photos.length);
  }

  function handleKeys(event: KeyboardEvent<HTMLDialogElement>) {
    if (photos.length <= 1) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  }

  return (
    <>
      <div className="entre-album" data-count={photos.length}>
        {photos.map((photo, index) => (
          <button
            key={index}
            className="entre-paper"
            data-entre-reveal="photo"
            type="button"
            aria-label={`View photo: ${photo.alt}`}
            aria-haspopup="dialog"
            onClick={(event) => {
              opener.current = event.currentTarget;
              setSelected(index);
              dialog.current?.showModal();
            }}
          >
            <span className="entre-paper-image">
              <PortraitImage
                photo={photo}
                sizes="(max-width: 600px) 33vw, 260px"
              />
            </span>
          </button>
        ))}
      </div>
      <dialog
        className="entre-dialog entre-album-dialog"
        ref={dialog}
        aria-label="Photo gallery"
        onClose={() => opener.current?.focus()}
        onKeyDown={handleKeys}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="entre-dialog-content">
          <button
            className="entre-close"
            type="button"
            aria-label="Close gallery"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
          <figure aria-live="polite">
            <div
              className="entre-full-photo"
              onTouchStart={(event) => {
                touchStart.current = event.touches[0].clientX;
              }}
              onTouchEnd={(event) => {
                if (touchStart.current === null) return;
                const distance =
                  event.changedTouches[0].clientX - touchStart.current;
                touchStart.current = null;
                if (photos.length > 1 && Math.abs(distance) > 40)
                  move(distance < 0 ? 1 : -1);
              }}
              onTouchCancel={() => {
                touchStart.current = null;
              }}
            >
              <PortraitImage photo={photos[selected]} sizes="85vw" full />
            </div>
            {photos[selected]?.caption && (
              <figcaption>{photos[selected].caption}</figcaption>
            )}
          </figure>
          {photos.length > 1 && (
            <div className="entre-album-controls">
              <button type="button" onClick={() => move(-1)}>
                Previous
              </button>
              <span>
                {selected + 1} / {photos.length}
              </span>
              <button type="button" onClick={() => move(1)}>
                Next
              </button>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}

export function EntreNousInvitation({
  invitation,
  embedded,
  gestureSoundtrack,
  musicPosition,
  ...props
}: InvitationTemplateProps & { sample?: boolean }) {
  const inPhone = usePhoneSection() !== null;
  const [opened, setOpened] = useState(inPhone);
  const startMusic = useRef<(() => void) | null>(null);
  const { partnerOne, partnerTwo } = invitation.couple;

  function openInvitation() {
    startMusic.current?.();
    setOpened(true);
  }

  return (
    <>
      {gestureSoundtrack &&
        !embedded &&
        invitation.music?.enabled !== false && (
          <BackgroundMusic
            src={gestureSoundtrack}
            activationRef={startMusic}
            showControls={opened}
            positionRef={musicPosition}
            preload="auto"
          />
        )}
      {opened || embedded ? (
        <EntreNousDetails
          {...props}
          invitation={invitation}
          embedded={embedded}
          focusHeading={opened && !inPhone}
        />
      ) : (
        <article className="entre-invitation">
          <section
            className="entre-panel entre-hero entre-opening"
            aria-labelledby="entre-opening-names"
          >
            <div className="entre-opening-card">
              <h1 id="entre-opening-names" dir="auto">
                {partnerOne} &amp; {partnerTwo}
              </h1>
              <p className="entre-opening-subtitle">Marriage Invitation</p>
              <button
                id="entre-open-invitation"
                type="button"
                onClick={openInvitation}
              >
                Open Invitation
              </button>
            </div>
          </section>
        </article>
      )}
    </>
  );
}

function EntreNousDetails({
  invitation,
  privateDraftId,
  publishedPhotos,
  embedded,
  liveRsvpSlug,
  sample = false,
  focusHeading,
}: InvitationTemplateProps & {
  sample?: boolean;
  focusHeading: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  const heroHeading = useRef<HTMLHeadingElement>(null);
  const rsvp = useRef<HTMLDialogElement>(null);
  const rsvpTrigger = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState("home");
  const [lightNav, setLightNav] = useState(true);
  const { partnerOne, partnerTwo } = invitation.couple;
  const hero = heroDetails("nayanakavya", invitation);
  const details = invitation.entreNous;
  const monogram = [firstInitial(partnerOne), firstInitial(partnerTwo)].join(
    "/",
  );
  const rsvpEnabled =
    invitation.rsvp?.enabled && (sample || privateDraftId || liveRsvpSlug);
  const nav = [
    ["home", "Home"],
    ["story", "Our Story"],
    ["events", "Events"],
    ["gallery", "Gallery"],
    ...(rsvpEnabled ? [["rsvp", "RSVP"]] : []),
  ];

  function goToPanel(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    const panel = document.getElementById(id);
    if (!panel || !root.current?.contains(panel)) return;
    event.preventDefault();
    const hash = "#" + id;
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  useEffect(() => {
    const invitationRoot = root.current;
    if (!invitationRoot) return;
    const panels = Array.from(
      invitationRoot.querySelectorAll<HTMLElement>("[data-entre-panel]"),
    );
    let frame = 0;
    function syncNavigation() {
      frame = 0;
      const line = Math.max(60, window.innerHeight * 0.14);
      const panel = panels.find(
        (candidate) => candidate.getBoundingClientRect().bottom > line,
      );
      if (!panel) return;
      setActive(panel.dataset.nav ?? panel.id);
      setLightNav(panel.id === "home" || panel.id === "story");
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(syncNavigation);
    }

    function restoreAnchor() {
      const panel = panels.find(({ id }) => "#" + id === window.location.hash);
      panel?.scrollIntoView?.({ behavior: "instant" });
      onScroll();
      return panel;
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("popstate", restoreAnchor);
    const initialAnchor = requestAnimationFrame(() => {
      const panel = restoreAnchor();
      if (!focusHeading) return;
      if (!panel) panels[0]?.scrollIntoView?.({ behavior: "instant" });
      const heading =
        panel && panel.id !== "home" ? panel : heroHeading.current;
      heading?.focus({ preventScroll: true });
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("popstate", restoreAnchor);
      cancelAnimationFrame(initialAnchor);
      cancelAnimationFrame(frame);
    };
  }, [focusHeading, rsvpEnabled]);

  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") return;
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          target.setAttribute("data-entered", "");
          reveal.unobserve(target);
        }
      },
      { rootMargin: "0px 0px -16px 0px" },
    );
    for (const target of root.current.querySelectorAll(
      "[data-entre-reveal]:not([data-entered])",
    )) {
      reveal.observe(target);
    }
    return () => reveal.disconnect();
  }, [invitation, rsvpEnabled]);

  function resolvePhoto(slot: EntreNousPhotoSlot): Photo | undefined {
    const published = publishedPhotos?.[slot];
    if (published) return published;
    const photo = details?.photos?.[slot];
    const id = privatePhotoId(photo?.src);
    if (photo && id && privateDraftId)
      return { ...photo, src: draftMediaPath(privateDraftId, id) };
    return sample || privateDraftId ? entreNousSamplePhotos[slot] : undefined;
  }

  const firstEyes = resolvePhoto("partnerOneEyes");
  const secondEyes = resolvePhoto("partnerTwoEyes");
  const firstFamily = invitation.weddingStory?.partnerOne?.trim();
  const secondFamily = invitation.weddingStory?.partnerTwo?.trim();
  const firstPortrait = resolvePhoto("partnerOnePortrait");
  const secondPortrait = resolvePhoto("partnerTwoPortrait");
  const showSharedPortrait =
    firstPortrait?.src === entreNousCouplePhoto.src &&
    secondPortrait?.src === entreNousCouplePhoto.src;
  const gallery = entreNousGallerySlots.flatMap((slot) => {
    const photo = resolvePhoto(slot);
    return photo ? [photo] : [];
  });
  const eventDate = new Intl.DateTimeFormat("en-GB", {
    month: "short",
    day: "numeric",
    timeZone: invitation.timeZone,
  });
  const eventTime = new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: invitation.timeZone,
  });

  return (
    <article
      className="entre-invitation"
      ref={root}
      data-embedded={embedded || undefined}
      aria-label={`${partnerOne} and ${partnerTwo}’s wedding invitation`}
    >
      <header
        className="entre-header"
        data-light={lightNav || undefined}
        data-home={active === "home" || undefined}
      >
        <a
          className="entre-monogram"
          href="#home"
          onClick={(event) => goToPanel(event, "home")}
          aria-label={`Back to ${partnerOne} and ${partnerTwo}’s cover`}
        >
          {monogram}
        </a>
        <nav aria-label="Wedding invitation">
          {nav.map(([id, label]) => (
            <a
              key={id}
              href={"#" + id}
              onClick={(event) => goToPanel(event, id)}
              aria-current={active === id ? "location" : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
      </header>

      <section
        id="home"
        tabIndex={-1}
        className="entre-panel entre-hero"
        data-entre-panel
        aria-labelledby="entre-couple-names"
      >
        <div className="entre-hero-content">
          <div className="entre-eye-stack">
            <div
              className="entre-eye-strip"
              data-sample-eyes={
                firstEyes?.src === entreNousSamplePhotos.partnerOneEyes.src
                  ? "first"
                  : undefined
              }
            >
              <PortraitImage
                photo={firstEyes}
                sizes="(max-width: 700px) 79vw, 800px"
                eager
              />
            </div>
            <HeroAmpersand />
            <div
              className="entre-eye-strip"
              data-sample-eyes={
                secondEyes?.src === entreNousSamplePhotos.partnerTwoEyes.src
                  ? "second"
                  : undefined
              }
            >
              <PortraitImage
                photo={secondEyes}
                sizes="(max-width: 700px) 79vw, 800px"
                eager
              />
            </div>
          </div>
          <h1 id="entre-couple-names" ref={heroHeading} tabIndex={-1}>
            <span>{partnerOne}</span>
            <span>&amp;</span>
            <span>{partnerTwo}</span>
          </h1>
          {hero && (
            <div className="entre-facts">
              <time dateTime={hero.event.startsAt}>{hero.when}</time>
              <div>{hero.place}</div>
              <GuestLinks venue={hero.event.venue} target="events" />
            </div>
          )}
          <a
            className="entre-scroll-cue"
            href="#story"
            onClick={(event) => goToPanel(event, "story")}
            aria-label="Continue to Our Story"
          />
        </div>
      </section>

      <section
        id="story"
        tabIndex={-1}
        className="entre-panel entre-story"
        data-entre-panel
        aria-labelledby="entre-story-title"
      >
        <div className="entre-story-content" data-entre-reveal>
          <p className="entre-kicker" aria-hidden="true">
            Our
          </p>
          <h2 id="entre-story-title">
            <span className="sr-only">Our </span>Story
          </h2>
          <span className="entre-rule" />
          {details?.story && (
            <p className="entre-story-text" dir="auto">
              {details.story}
            </p>
          )}
          <FamilyStory invitation={invitation} inlineFamilies />
        </div>
      </section>

      <section
        id="couple"
        tabIndex={-1}
        className="entre-panel entre-couple"
        data-entre-panel
        data-nav="story"
        aria-labelledby="entre-meet-title"
      >
        <div className="entre-center">
          <p className="entre-kicker" aria-hidden="true">
            Meet
          </p>
          <h2 id="entre-meet-title" data-entre-reveal>
            <span className="sr-only">Meet the Couple</span>
            <Image
              className="entre-lettering entre-couple-lettering"
              src="/templates/entre-nous/decor/couple-lettering.svg"
              width={689}
              height={224}
              alt=""
              unoptimized
            />
          </h2>
          <div className="entre-portraits">
            {showSharedPortrait ? (
              <figure
                className="entre-paper entre-shared-portrait"
                data-entre-reveal="photo"
              >
                <span className="entre-paper-image">
                  <PortraitImage
                    photo={entreNousCouplePhoto}
                    sizes="(max-width: 650px) 82vw, 620px"
                  />
                </span>
              </figure>
            ) : (
              [firstPortrait, secondPortrait].map((photo, index) => (
                <figure
                  className="entre-paper entre-portrait"
                  data-entre-reveal="photo"
                  key={index}
                >
                  <span className="entre-paper-image">
                    <PortraitImage
                      photo={photo}
                      sizes="(max-width: 600px) 41vw, 310px"
                    />
                  </span>
                </figure>
              ))
            )}
          </div>
          <div className="entre-portrait-names" data-entre-reveal>
            <span>{partnerOne}</span>
            <span aria-hidden="true" />
            <span>{partnerTwo}</span>
            {(firstFamily || secondFamily) && (
              <>
                <span className="entre-family" dir="auto">
                  {firstFamily}
                </span>
                <span className="entre-family" dir="auto">
                  {secondFamily}
                </span>
              </>
            )}
          </div>
          {(details?.partnerOneBio || details?.partnerTwoBio) && (
            <div className="entre-bios">
              <p dir="auto">{details.partnerOneBio}</p>
              <p dir="auto">{details.partnerTwoBio}</p>
            </div>
          )}
        </div>
      </section>

      <section
        id="events"
        tabIndex={-1}
        className="entre-panel entre-events"
        data-entre-panel
        aria-labelledby="entre-events-title"
      >
        <div className="entre-center">
          <p className="entre-kicker" aria-hidden="true">
            The
          </p>
          <h2
            id="entre-events-title"
            className="entre-event-heading"
            data-entre-reveal
          >
            Wedding Events
          </h2>
          <span className="entre-rule" />
          <ol className="entre-timeline">
            {invitation.events.map((item) => {
              const dateParts = eventDate.formatToParts(
                new Date(item.startsAt),
              );
              const month = dateParts.find(
                (part) => part.type === "month",
              )?.value;
              const day = dateParts.find((part) => part.type === "day")?.value;
              const map = venueDirections(item.venue);
              return (
                <li
                  key={item.id}
                  data-yg-main={item.id === hero?.event.id || undefined}
                  data-entre-reveal="event"
                >
                  <time className="entre-event-when" dateTime={item.startsAt}>
                    <span className="entre-event-date">
                      {month} {day}
                    </span>{" "}
                    <span className="entre-event-time">
                      {eventTime.format(new Date(item.startsAt))}
                    </span>
                  </time>
                  <div className="entre-event-content">
                    <h3>{item.title}</h3>
                    <div className="entre-event-location" dir="auto">
                      <p className="entre-event-venue">{item.venue.name}</p>
                      {item.venue.address !== item.venue.name && (
                        <p className="entre-event-address">
                          {item.venue.address}
                        </p>
                      )}
                      {item.location && (
                        <p className="entre-event-address">{item.location}</p>
                      )}
                    </div>
                    {item.description && (
                      <p className="entre-event-description" dir="auto">
                        {item.description}
                      </p>
                    )}
                    {item.dressCode && (
                      <p className="entre-event-address" dir="auto">
                        Dress code: {item.dressCode}
                      </p>
                    )}
                    {item.venue.arrivalNote && <p>{item.venue.arrivalNote}</p>}
                    <a
                      className="entre-directions"
                      href={map.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={
                        map.addressSearch
                          ? `Find ${item.title} by address (opens in a new tab)`
                          : `Get directions to ${item.title} (opens in a new tab)`
                      }
                    >
                      {map.addressSearch ? "Find by address" : "Get directions"}
                    </a>
                    <AddressCopy venue={item.venue} />
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section
        id="gallery"
        tabIndex={-1}
        className="entre-panel entre-gallery"
        data-entre-panel
        aria-labelledby="entre-gallery-title"
      >
        <div className="entre-center">
          <p className="entre-kicker" aria-hidden="true">
            Our
          </p>
          <h2 id="entre-gallery-title" data-entre-reveal>
            <span className="sr-only">Our Gallery</span>
            <Image
              className="entre-lettering entre-gallery-lettering"
              src="/templates/entre-nous/decor/gallery-lettering.svg"
              width={589}
              height={291}
              alt=""
              unoptimized
            />
          </h2>
          {gallery.length > 0 && <Album photos={gallery} />}
        </div>
      </section>

      {rsvpEnabled && (
        <section
          id="rsvp"
          tabIndex={-1}
          className="entre-panel entre-rsvp"
          data-entre-panel
          aria-labelledby="entre-rsvp-title"
        >
          <div className="entre-center">
            <h2 id="entre-rsvp-title" data-entre-reveal>
              RSVP
            </h2>
            <span className="entre-rule" />
            <p data-entre-reveal>
              {invitation.closingNote ??
                "We would be delighted\nto have you with us\nas we begin this new chapter."}
            </p>
            <button
              type="button"
              ref={rsvpTrigger}
              className="entre-rsvp-trigger"
              data-entre-reveal
              onClick={() => rsvp.current?.showModal()}
            >
              Confirm Attendance <span aria-hidden="true">⟶</span>
            </button>
          </div>
          <dialog
            ref={rsvp}
            className="entre-dialog entre-rsvp-dialog"
            aria-labelledby="entre-rsvp-dialog-title"
            onClose={() => rsvpTrigger.current?.focus()}
            onClick={(event) => {
              if (event.target === event.currentTarget)
                event.currentTarget.close();
            }}
          >
            <div className="entre-dialog-content">
              <button
                className="entre-close"
                type="button"
                aria-label="Close RSVP"
                onClick={() => rsvp.current?.close()}
              >
                ×
              </button>
              <h3 id="entre-rsvp-dialog-title">Confirm attendance</h3>
              <MazhaRsvp liveSlug={liveRsvpSlug} />
            </div>
          </dialog>
        </section>
      )}
    </article>
  );
}
