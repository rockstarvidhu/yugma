"use client";

import { usePhoneSection } from "@/components/studio/phoneNavigation";
import { useEffect, useRef, useState } from "react";
import { BackgroundMusic } from "@/invitations/renderer/BackgroundMusic";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { venueDirections } from "@/lib/venue-directions";
import type { InvitationImage } from "@/lib/invitation-schema";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import type { InvitationTemplateProps } from "../types";
import {
  BAPTISM_ASSETS,
  baptismDemoAlbum,
  baptismDemoPortrait,
} from "./content";
import "./book.css";

const CLOSED = -2;
const SPREAD = -1;
const FIRST_PAGE = 0;
const LAST_PAGE = 4;
const PAGE_TURN_MS = 640;
const timeUnits = [
  { label: "Days", seconds: 86400, modulo: Infinity },
  { label: "Hours", seconds: 3600, modulo: 24 },
  { label: "Mins", seconds: 60, modulo: 60 },
  { label: "Secs", seconds: 1, modulo: 60 },
];

function Countdown({ date, complete }: { date: string; complete: string }) {
  const [now, setNow] = useState<number>();
  const target = Date.parse(date);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    if (target <= Date.now()) return;
    const timer = setInterval(() => {
      tick();
      if (target <= Date.now()) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [target]);
  const remaining =
    now === undefined
      ? undefined
      : Math.max(0, Math.ceil((target - now) / 1000));
  return (
    <>
      <div
        className="lb-time"
        role="group"
        aria-label="Time until the ceremony"
      >
        {timeUnits.map(({ label, seconds, modulo }) => (
          <span key={label}>
            {remaining === undefined
              ? "--"
              : String(Math.floor(remaining / seconds) % modulo).padStart(
                  2,
                  "0",
                )}
            <small>{label}</small>
          </span>
        ))}
      </div>
      {remaining === 0 && <p className="lb-end">{complete}</p>}
    </>
  );
}

function Portrait({ photo }: { photo: CoverPhotoSource }) {
  const position = photo.focalPosition;
  /* eslint-disable @next/next/no-img-element -- private and published photos use same-origin media routes */
  return (
    <img
      src={photo.src}
      alt={photo.alt}
      style={
        position
          ? { objectPosition: position.x * 100 + "% " + position.y * 100 + "%" }
          : undefined
      }
      decoding="async"
      draggable={false}
    />
  );
  /* eslint-enable @next/next/no-img-element */
}

type AlbumPhoto = CoverPhotoSource & Pick<InvitationImage, "caption">;

function PhotoPreview({
  photos,
  index,
  onSelect,
  onClose,
}: {
  photos: AlbumPhoto[];
  index: number;
  onSelect: (index: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const photo = photos[index];

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const trigger = document.activeElement;
    if (typeof element.showModal === "function") element.showModal();
    else element.setAttribute("open", "");

    return () => {
      if (typeof element.close === "function") element.close();
      else element.removeAttribute("open");
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
    };
  }, []);

  function step(delta: number) {
    onSelect((index + delta + photos.length) % photos.length);
  }

  return (
    <dialog
      className="lb-photo-preview"
      ref={dialog}
      aria-label="Photo preview"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (!["Escape", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.key === "Escape") onClose();
        else step(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <div className="lb-photo-panel">
        <button
          type="button"
          className="lb-photo-close"
          aria-label="Close photo preview"
          onClick={onClose}
        >
          &#215;
        </button>
        <figure>
          <Portrait photo={photo} />
          {photo.caption && <figcaption>{photo.caption}</figcaption>}
        </figure>
        {photos.length > 1 && (
          <div className="lb-photo-controls">
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => step(-1)}
            >
              &#8592;
            </button>
            <span aria-live="polite">
              {index + 1} / {photos.length}
            </span>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => step(1)}
            >
              &#8594;
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}

function GestureHint({ kind }: { kind: "scroll" | "swipe" }) {
  return (
    <div className="lb-gesture" data-kind={kind} aria-hidden="true">
      {kind === "scroll" ? (
        <>
          <span className="lb-gesture-desktop">
            <b>&#8595;</b> Scroll down to zoom
          </span>
          <span className="lb-gesture-touch">
            <b>&#8593;</b> Swipe up to zoom
          </span>
        </>
      ) : (
        <span>
          <b>&#8592;</b> Swipe left to turn
        </span>
      )}
    </div>
  );
}

function resolvePhoto<T extends CoverPhotoSource>(
  photo: T | undefined,
  draftId: string | undefined,
) {
  const id = privatePhotoId(photo?.src);
  return id && draftId && photo
    ? { ...photo, src: draftMediaPath(draftId, id) }
    : undefined;
}

export function Baptism({
  invitation,
  privateDraftId,
  publishedCover,
  publishedGallery,
  embedded,
  gestureSoundtrack,
  musicPosition,
  sample = false,
  previewSound = false,
}: InvitationTemplateProps & { sample?: boolean; previewSound?: boolean }) {
  const section = usePhoneSection();
  const [page, setPage] = useState(
    section === "photos"
      ? 2
      : section === "celebrations" || section === "venue"
        ? 3
        : section === "content"
          ? FIRST_PAGE
          : CLOSED,
  );
  const [turnFrom, setTurnFrom] = useState<number | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const sound = useRef<HTMLAudioElement>(null);
  const startMusic = useRef<(() => void) | null>(null);
  const [musicSession, setMusicSession] = useState(0);
  const viewer = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const ignoreDragClick = useRef(false);

  useEffect(() => {
    const element = viewer.current;
    if (page !== SPREAD || !element) return;

    function zoomOnScroll(event: WheelEvent) {
      if (event.deltaY <= 0 || event.ctrlKey) return;
      event.preventDefault();
      setPage((current) => (current === SPREAD ? FIRST_PAGE : current));
    }

    element.addEventListener("wheel", zoomOnScroll, { passive: false });
    return () => element.removeEventListener("wheel", zoomOnScroll);
  }, [page]);

  useEffect(() => {
    if (turnFrom === null) return;
    const endTurn = setTimeout(() => setTurnFrom(null), PAGE_TURN_MS);
    return () => clearTimeout(endTurn);
  }, [turnFrom]);

  function move(delta: number) {
    const next = Math.max(CLOSED, Math.min(LAST_PAGE, page + delta));
    if (next === page) return;
    if (page === CLOSED) startMusic.current?.();
    if (next === CLOSED) setMusicSession((session) => session + 1);
    const isPageTurn = page >= FIRST_PAGE && next >= FIRST_PAGE;
    const prefersReducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setTurnFrom(isPageTurn && !prefersReducedMotion ? page : null);
    setPage(next);
    if (isPageTurn && soundEnabled && sound.current) {
      sound.current.currentTime = 0;
      void sound.current.play()?.catch(() => {});
    }
  }

  function swipe(
    start: { x: number; y: number },
    x: number,
    y: number,
    canZoom: boolean,
  ) {
    if (page === CLOSED || previewIndex !== null) return false;
    const dx = x - start.x;
    const dy = y - start.y;
    if (page === SPREAD && canZoom && dy < -38 && Math.abs(dy) > Math.abs(dx)) {
      move(1);
      return true;
    }
    if (Math.abs(dx) <= 38 || Math.abs(dx) < Math.abs(dy) * 0.6) return false;
    move(dx < 0 ? 1 : -1);
    return true;
  }

  function focusViewer() {
    viewer.current?.focus({ preventScroll: true });
  }

  const cover =
    publishedCover ??
    resolvePhoto(invitation.coverImage, privateDraftId) ??
    (sample ? baptismDemoPortrait : undefined);
  const album: AlbumPhoto[] =
    publishedGallery ??
    invitation.gallery?.flatMap(
      (photo) => resolvePhoto(photo, privateDraftId) ?? [],
    ) ??
    (sample ? baptismDemoAlbum : []);
  const parents =
    invitation.couple.partnerOne + " & " + invitation.couple.partnerTwo;
  const child = invitation.babyName ?? "our little blessing";
  const son = invitation.baptismChild === "son";
  const copy = invitation.baptismCopy;
  const coverTitle = copy?.coverTitle ?? "Baptism invitation";
  const coverPrefix = copy?.coverPrefix ?? "of baby";
  const openLabel = copy?.openLabel ?? "Open invitation";
  const heroIntro = copy?.heroIntro ?? "Join us for the";
  const heroTitle = copy?.heroTitle ?? "Baptism";
  const heroLine = copy?.heroLine ?? (son ? "of our son" : "of our daughter");
  const dateFormat = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: invitation.timeZone,
  });
  const pages = [
    <div className="lb-hero" key="invite">
      <span className="lb-cross" aria-hidden="true" />
      <p
        className="lb-hero-intro"
        data-lettering={heroIntro === "Join us for the"}
      >
        <span>{heroIntro}</span>
      </p>
      <h2 data-lettering={heroTitle === "Baptism"}>
        <span>{heroTitle}</span>
      </h2>
      <p
        className="lb-hero-line"
        data-lettering={heroLine === "of our daughter"}
      >
        <span>{heroLine}</span>
      </p>
      <span className="lb-hero-divider" aria-hidden="true" />
      <Countdown
        date={invitation.events[0].startsAt}
        complete={copy?.countdownComplete ?? "God bless our little one"}
      />
    </div>,
    <div key="parents" className="lb-copy lb-parents">
      <small>{copy?.parentsKicker ?? "With love from"}</small>
      <h2 className="lb-parents-name">{parents}</h2>
      <p>
        {invitation.welcomeNote ??
          "We are overjoyed to introduce our little blessing! Join us as we celebrate " +
            (son ? "his" : "her") +
            " Baptism with love and happiness."}
      </p>
    </div>,
    <div key="album" className="lb-copy">
      <h2>{copy?.albumTitle ?? "Our Family"}</h2>
      <div className="lb-album">
        {album.map((photo, index) => (
          <figure key={index}>
            <button
              type="button"
              aria-label={"Preview photo " + (index + 1) + ": " + photo.alt}
              onClick={() => setPreviewIndex(index)}
            >
              <Portrait photo={photo} />
            </button>
            {photo.caption && <figcaption>{photo.caption}</figcaption>}
          </figure>
        ))}
      </div>
    </div>,
    <div key="venue" className="lb-copy">
      {invitation.events.map((event) => (
        <section key={event.id}>
          <small>{event.title}</small>
          <h2>{event.venue.name}</h2>
          <time dateTime={event.startsAt}>
            {dateFormat.format(new Date(event.startsAt))}
          </time>
          {event.endsAt && (
            <p>
              <time dateTime={event.endsAt}>
                {dateFormat.format(new Date(event.endsAt))}
              </time>
            </p>
          )}
          <p>{event.venue.address}</p>
          {event.venue.arrivalNote && <p>{event.venue.arrivalNote}</p>}
          <a
            href={venueDirections(event.venue).link}
            target="_blank"
            rel="noreferrer"
          >
            {copy?.directionsLabel ?? "Get directions"}{" "}
            <span aria-hidden="true">&#8599;</span>
          </a>
        </section>
      ))}
    </div>,
    <div key="thanks" className="lb-copy">
      <h2>{copy?.thanksTitle ?? "Thank you"}</h2>
      <p>
        {invitation.closingNote ??
          "It would mean so much to have you with us as we celebrate " +
            child +
            "\u2019s Baptism."}
      </p>
      <small>{copy?.signoff ?? "With love from"}</small>
      <p className="lb-parents-name lb-signature">{parents}</p>
    </div>,
  ];
  const focused = page >= FIRST_PAGE;
  const forward = turnFrom !== null && turnFrom < page;
  const backward = turnFrom !== null && turnFrom > page;
  return (
    <div
      className="lb"
      ref={viewer}
      data-embedded={embedded}
      style={{ "--turn-duration": PAGE_TURN_MS + "ms" } as React.CSSProperties}
      data-stage={page === CLOSED ? "closed" : focused ? "page" : "spread"}
      tabIndex={0}
      aria-label="Baptism invitation"
      role="region"
      onKeyDown={(event) => {
        if (
          previewIndex !== null ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey
        )
          return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowRight" ? 1 : -1);
        }
      }}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        touchStart.current =
          event.touches.length === 1
            ? { x: touch.clientX, y: touch.clientY }
            : null;
      }}
      onTouchCancel={() => {
        touchStart.current = null;
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start || page === CLOSED || event.touches.length) return;
        const touch = event.changedTouches[0];
        if (touch) swipe(start, touch.clientX, touch.clientY, true);
      }}
      onPointerDown={(event) => {
        ignoreDragClick.current = false;
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        dragStart.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        if (event.pointerType !== "mouse") return;
        const start = dragStart.current;
        dragStart.current = null;
        if (start)
          ignoreDragClick.current = swipe(
            start,
            event.clientX,
            event.clientY,
            false,
          );
      }}
      onPointerLeave={() => {
        dragStart.current = null;
      }}
      onPointerCancel={() => {
        dragStart.current = null;
      }}
      onClickCapture={(event) => {
        if (!ignoreDragClick.current || event.detail === 0) return;
        ignoreDragClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      {gestureSoundtrack &&
        (!embedded || previewSound) &&
        invitation.music?.enabled !== false && (
          <BackgroundMusic
            key={musicSession}
            src={gestureSoundtrack}
            activationRef={startMusic}
            showControls={page !== CLOSED}
            positionRef={musicPosition}
            preload="auto"
          />
        )}
      <audio
        ref={sound}
        src={BAPTISM_ASSETS + "/audio/page-turn.wav"}
        preload="auto"
        muted={!soundEnabled}
        aria-hidden="true"
      />
      <div className="lb-scene" aria-hidden="true" />
      {page === SPREAD && <GestureHint key="scroll" kind="scroll" />}
      {page === FIRST_PAGE && <GestureHint key="swipe" kind="swipe" />}
      {page === CLOSED ? (
        <button
          type="button"
          className="lb-cover"
          onClick={() => {
            focusViewer();
            move(1);
          }}
        >
          <span className="lb-cross" aria-hidden="true" />
          <small
            className="lb-cover-title"
            data-lettering={coverTitle === "Baptism invitation"}
          >
            <span>{coverTitle}</span>
          </small>
          <span
            className="lb-cover-prefix"
            data-lettering={coverPrefix === "of baby"}
          >
            <span>{coverPrefix}</span>
          </span>
          <strong
            className="lb-cover-name"
            data-lettering={child === "Grace Loraine"}
          >
            <span>{child}</span>
          </strong>
          <span className="lb-cover-divider" aria-hidden="true" />
          <span
            className="lb-open-label"
            data-lettering={openLabel === "Open invitation"}
          >
            <span>{openLabel}</span>
          </span>
        </button>
      ) : (
        <>
          <div className="lb-book" data-focus={focused}>
            <div className="lb-left" aria-hidden={focused}>
              {cover && <Portrait photo={cover} />}
            </div>
            <article
              className="lb-page"
              key={Math.max(page, FIRST_PAGE)}
              data-hero={page <= FIRST_PAGE}
              data-back={backward}
            >
              <div className="lb-page-content">
                {pages[Math.max(page, FIRST_PAGE)]}
              </div>
            </article>
            {turnFrom !== null && (
              <div
                key={turnFrom}
                className="lb-turn"
                data-forward={forward}
                aria-hidden="true"
                inert
              >
                <div
                  className="lb-turn-front"
                  data-hero={turnFrom === FIRST_PAGE}
                >
                  <div className="lb-page-content">{pages[turnFrom]}</div>
                </div>
                <div className="lb-turn-back" />
              </div>
            )}
            <div className="lb-fold" aria-hidden="true" />
          </div>
          <nav aria-label="Book pages">
            <button
              type="button"
              onClick={() => {
                if (page === SPREAD) focusViewer();
                move(-1);
              }}
            >
              Back
            </button>
            <button
              type="button"
              className="lb-continue"
              aria-label={
                page === SPREAD
                  ? "Read invitation"
                  : page === LAST_PAGE
                    ? "Read again"
                    : "Next page"
              }
              onClick={() => {
                if (page === LAST_PAGE) {
                  focusViewer();
                  setTurnFrom(null);
                  setMusicSession((session) => session + 1);
                  setPage(CLOSED);
                } else {
                  move(1);
                }
              }}
            >
              {page === SPREAD
                ? "Read"
                : page === LAST_PAGE
                  ? "Read again"
                  : "Next"}
            </button>
          </nav>
          <button
            type="button"
            className="lb-sound"
            aria-label="Page turn sound"
            aria-pressed={soundEnabled}
            title={soundEnabled ? "Mute page turns" : "Unmute page turns"}
            onClick={() => setSoundEnabled((enabled) => !enabled)}
          >
            <span>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2 6h3l3-2.5v9L5 10H2z" />
                {soundEnabled ? (
                  <path d="M10.5 6a3 3 0 0 1 0 4m2-6a5.5 5.5 0 0 1 0 8" />
                ) : (
                  <path d="m10.5 6 4 4m0-4-4 4" />
                )}
              </svg>
            </span>
          </button>
          {previewIndex !== null && album[previewIndex] && (
            <PhotoPreview
              photos={album}
              index={previewIndex}
              onSelect={setPreviewIndex}
              onClose={() => setPreviewIndex(null)}
            />
          )}
        </>
      )}
    </div>
  );
}
