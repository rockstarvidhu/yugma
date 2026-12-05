"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { venueDirections } from "@/lib/venue-directions";
import { weddingDate, weddingTime, mazhaCalendar } from "../mazha/dates";
import type { InvitationTemplateProps } from "../types";
import { mainCeremony } from "./content";
import "./temple.css";

const leaves = [
  "Invitation",
  "Meet the couple",
  "Our story",
  "Save the date",
  "Event flow",
  "Blessings",
] as const;
const papers = [
  "gateway",
  "garden",
  "shrine",
  "garden",
  "garden",
  "shrine",
] as const;

function Ornament() {
  return (
    <span className="tv-ornament" aria-hidden="true">
      ✥
    </span>
  );
}
function Sparkles() {
  return (
    <div className="tv-sparkles" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <i key={i} />
      ))}
    </div>
  );
}

export function TempleInvitation({
  invitation,
  embedded,
  privateDraftId,
  publishedCover,
  actions,
}: InvitationTemplateProps & { actions?: ReactNode }) {
  const [page, setPage] = useState(0);
  const [take, setTake] = useState(0);
  const [intro, setIntro] = useState(!embedded);
  useEffect(() => {
    if (!intro) return;
    // CSS can finish before hydration on a slow device.
    const delay = window.matchMedia?.("(prefers-reduced-motion: reduce)")
      .matches
      ? 0
      : 13200;
    const timer = window.setTimeout(() => setIntro(false), delay);
    return () => window.clearTimeout(timer);
  }, [intro, take]);
  const card = useRef<HTMLElement>(null);
  const { couple, temple, timeZone } = invitation;
  const ceremony = mainCeremony(invitation);
  const date = weddingDate(ceremony.startsAt, timeZone);
  const names = couple.partnerOne + " & " + couple.partnerTwo;
  const coverId = privatePhotoId(invitation.coverImage?.src);
  const portrait =
    publishedCover ??
    (coverId && privateDraftId && invitation.coverImage
      ? {
          ...invitation.coverImage,
          src: draftMediaPath(privateDraftId, coverId),
        }
      : undefined);
  function go(next: number) {
    setIntro(false);
    setPage(next);
    card.current?.focus({ preventScroll: true });
  }
  function replay() {
    setPage(0);
    setIntro(true);
    setTake((value) => value + 1);
    card.current?.focus({ preventScroll: true });
  }
  function saveDate() {
    const file = new Blob(
      [mazhaCalendar(ceremony, names, new Date(), "Temple Vows")],
      { type: "text/calendar;charset=utf-8" },
    );
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "wedding-date.ics";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const left = page === 0 ? 3 : (page + leaves.length - 1) % leaves.length;
  const right = page === 0 ? 5 : (page + 1) % leaves.length;
  const wing = (index: number, side: string) => (
    <button
      type="button"
      className={"tv-wing tv-" + side + " tv-" + papers[index]}
      onClick={() => go(index)}
      aria-label={"View " + leaves[index]}
    >
      <span>
        <small>{index === 3 ? "Wedding day" : "The invitation"}</small>
        <em>{leaves[index]}</em>
        <Ornament />
        {index === 3 ? <span>{date}</span> : <span>{names}</span>}
      </span>
    </button>
  );
  return (
    <section
      className={"tv-suite" + (embedded ? " tv-embedded" : "")}
      aria-label="Temple Vows wedding invitation"
    >
      <header className="tv-mast">
        <span className="tv-edition">Temple Vows</span>
        {actions ?? <span className="tv-mast-date">{date}</span>}
      </header>
      <div className="tv-stage">
        {wing(left, "left")}
        <article
          className="tv-card"
          aria-label={leaves[page]}
          tabIndex={-1}
          ref={card}
        >
          <div
            key={page + "-" + take}
            className={
              "tv-leaf tv-" + papers[page] + (intro ? " tv-intro" : "")
            }
            onAnimationEnd={(event) => {
              if (event.animationName === "tv-seal-in") setIntro(false);
            }}
          >
            <div className="tv-paint" aria-hidden="true" />
            {intro && <div className="tv-crown" aria-hidden="true" />}
            <Sparkles />
            {intro && (
              <div className="tv-seal" aria-hidden="true">
                <small>With our families’ blessings</small>
              </div>
            )}
            <div
              className={"tv-script tv-page-" + page}
              tabIndex={page === 0 ? -1 : 0}
              aria-label={leaves[page] + " text"}
            >
              {page === 0 ? (
                <>
                  <small>The wedding of</small>
                  <Ornament />
                  <h1>
                    <span>{couple.partnerOne}</span>
                    <i>&amp;</i>
                    <span>{couple.partnerTwo}</span>
                  </h1>
                  <p className="tv-cover-date">
                    {new Intl.DateTimeFormat("en-GB", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                      timeZone,
                    }).format(new Date(ceremony.startsAt))}
                  </p>
                </>
              ) : (
                <>
                  <h2>{leaves[page]}</h2>
                  <Ornament />
                  {page === 1 && (
                    <>
                      {portrait && (
                        <Image
                          className="tv-portrait"
                          width={140}
                          height={140}
                          src={portrait.src}
                          alt={portrait.alt}
                          unoptimized
                        />
                      )}
                      {(
                        [
                          ["partnerOne", "partnerOneBio"],
                          ["partnerTwo", "partnerTwoBio"],
                        ] as const
                      ).map(([name, bio]) => (
                        <div className="tv-person" key={name}>
                          <h3>{couple[name]}</h3>
                          {temple?.[bio] && <p>{temple[bio]}</p>}
                        </div>
                      ))}
                    </>
                  )}
                  {page === 2 && (
                    <p className="tv-prose">
                      {temple?.story || invitation.welcomeNote || names}
                    </p>
                  )}
                  {page === 3 && (
                    <>
                      <p>{invitation.welcomeNote}</p>
                      <h3 className="tv-formal-date">{date}</h3>
                      <p>
                        {ceremony.title} ·{" "}
                        {weddingTime(ceremony.startsAt, timeZone)}
                      </p>
                      <h4>{ceremony.venue.name}</h4>
                      <p>{ceremony.venue.address}</p>
                      <button
                        type="button"
                        className="tv-ink-button"
                        onClick={saveDate}
                      >
                        Add to calendar
                      </button>
                    </>
                  )}
                  {page === 4 && (
                    <ol className="tv-events">
                      {invitation.events.map((event) => (
                        <li key={event.id}>
                          <small>
                            {new Intl.DateTimeFormat("en-GB", {
                              day: "numeric",
                              month: "short",
                              timeZone,
                            }).format(new Date(event.startsAt))}{" "}
                            · {weddingTime(event.startsAt, timeZone)}
                          </small>
                          <h3>{event.title}</h3>
                          {event.description && <p>{event.description}</p>}
                          <a
                            href={venueDirections(event.venue).link}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {event.venue.name} ↗
                          </a>
                          <p>{event.venue.address}</p>
                          {event.location && <p>{event.location}</p>}
                          {event.dressCode && (
                            <p>Dress code · {event.dressCode}</p>
                          )}
                        </li>
                      ))}
                    </ol>
                  )}
                  {page === 5 && (
                    <>
                      <p>
                        {invitation.closingNote ||
                          "Your presence and blessings would mean the world to us."}
                      </p>
                      <h3 className="tv-signature">{names}</h3>
                      {invitation.hosts?.length ? (
                        <p>{invitation.hosts.join(" · ")}</p>
                      ) : null}
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </article>
        {wing(right, "right")}
      </div>
      <div className="tv-reader">
        <button
          type="button"
          aria-label="Previous page"
          onClick={() => go((page + leaves.length - 1) % leaves.length)}
        >
          ←
        </button>
        <span aria-live="polite">
          {leaves[page]} <b>·</b> {page + 1} / {leaves.length}
        </span>
        <button
          type="button"
          aria-label="Next page"
          onClick={() => go((page + 1) % leaves.length)}
        >
          →
        </button>
      </div>
      <nav className="tv-index" aria-label="Invitation pages">
        {leaves.map((title, index) => (
          <button
            key={title}
            type="button"
            aria-current={page === index ? "page" : undefined}
            onClick={() => go(index)}
          >
            {title}
          </button>
        ))}
      </nav>
      <button
        type="button"
        className="tv-replay"
        onClick={intro ? () => setIntro(false) : replay}
      >
        {intro ? "Skip opening" : "Replay opening"}
      </button>
    </section>
  );
}
