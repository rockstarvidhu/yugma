"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { venueDirections } from "@/lib/venue-directions";
import { weddingDate, weddingTime, mazhaCalendar } from "../mazha/dates";
import type { InvitationTemplateProps } from "../types";
import { mainCeremony } from "./content";
import "./temple.css";

const chapters = [
  ["invitation", "Invitation"],
  ["meet-the-couple", "Meet the couple"],
  ["our-story", "Our story"],
  ["save-the-date", "Save the date"],
  ["event-flow", "Event flow"],
  ["blessings", "Blessings"],
] as const;

function Chapter({
  index,
  art,
  children,
}: {
  index: 1 | 2 | 3 | 4 | 5;
  art: "garden" | "shrine";
  children: ReactNode;
}) {
  const [id, title] = chapters[index];
  return (
    <section className="tv-chapter" id={id} aria-labelledby={id + "-title"}>
      <div className="tv-chapter-copy">
        <h2 id={id + "-title"}>{title}</h2>
        <Ornament />
        {children}
      </div>
      <Image
        className="tv-chapter-art"
        src={`/templates/temple-vows/${art}.png`}
        alt=""
        width={art === "garden" ? 508 : 512}
        height={1024}
        unoptimized
      />
    </section>
  );
}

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
  const cover = (
    <div className="tv-cover">
      <div
        key={take}
        className={"tv-leaf" + (intro ? " tv-intro" : "")}
        onAnimationEnd={(event) => {
          if (event.animationName === "tv-seal-in") setIntro(false);
        }}
      >
        <div className="tv-paint" aria-hidden="true" />
        {intro && (
          <>
            <div className="tv-crown" aria-hidden="true" />
            <Sparkles />
            <div className="tv-seal" aria-hidden="true">
              <small>With our families’ blessings</small>
            </div>
          </>
        )}
        <div className="tv-cover-copy">
          <small>The wedding of</small>
          <Ornament />
          <h1>
            <span>{couple.partnerOne}</span>
            <i>&amp;</i>
            <span>{couple.partnerTwo}</span>
          </h1>
          <time className="tv-cover-date" dateTime={ceremony.startsAt}>
            {new Intl.DateTimeFormat("en-GB", {
              day: "2-digit",
              month: "long",
              year: "numeric",
              timeZone,
            }).format(new Date(ceremony.startsAt))}
          </time>
        </div>
      </div>
    </div>
  );

  if (embedded) return <div className="tv-suite tv-embedded">{cover}</div>;

  return (
    <section className="tv-suite" aria-label="Temple Vows wedding invitation">
      <header className="tv-mast">
        <span className="tv-edition">Temple Vows</span>
        {actions ?? <span className="tv-mast-date">{date}</span>}
      </header>
      <nav className="tv-index" aria-label="Invitation pages">
        {chapters.map(([id, title]) => (
          <a key={id} href={"#" + id}>
            {title}
          </a>
        ))}
      </nav>
      <div className="tv-chapters">
        <section className="tv-opening" id="invitation" aria-label="Invitation">
          {cover}
          <div className="tv-opening-note">
            <Ornament />
            <p>
              {invitation.welcomeNote || "Join us to celebrate our wedding."}
            </p>
            <a className="tv-continue" href="#meet-the-couple">
              Meet the couple <span aria-hidden="true">↓</span>
            </a>
            <button
              type="button"
              className="tv-replay"
              onClick={() => {
                if (!intro) setTake((value) => value + 1);
                setIntro(!intro);
              }}
            >
              {intro ? "Skip opening" : "Replay opening"}
            </button>
          </div>
        </section>

        <Chapter index={1} art="garden">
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
        </Chapter>

        <Chapter index={2} art="shrine">
          <p className="tv-prose">
            {temple?.story || invitation.welcomeNote || names}
          </p>
        </Chapter>

        <Chapter index={3} art="garden">
          <p className="tv-formal-date">
            <time dateTime={ceremony.startsAt}>{date}</time>
          </p>
          <p>
            {ceremony.title} · {weddingTime(ceremony.startsAt, timeZone)}
          </p>
          <h3>{ceremony.venue.name}</h3>
          <p>{ceremony.venue.address}</p>
          <button type="button" className="tv-ink-button" onClick={saveDate}>
            Add to calendar
          </button>
        </Chapter>

        <Chapter index={4} art="garden">
          <ol className="tv-events" role="list">
            {invitation.events.map((event) => (
              <li key={event.id}>
                <time dateTime={event.startsAt}>
                  {new Intl.DateTimeFormat("en-GB", {
                    day: "numeric",
                    month: "short",
                    timeZone,
                  }).format(new Date(event.startsAt))}
                  {" · "}
                  {weddingTime(event.startsAt, timeZone)}
                </time>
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
                {event.dressCode && <p>Dress code · {event.dressCode}</p>}
              </li>
            ))}
          </ol>
        </Chapter>

        <Chapter index={5} art="shrine">
          <p className="tv-prose">
            {invitation.closingNote ||
              "Your presence and blessings would mean the world to us."}
          </p>
          <p className="tv-signature">{names}</p>
          {invitation.hosts?.length ? (
            <p>{invitation.hosts.join(" · ")}</p>
          ) : null}
          <a className="tv-top" href="#invitation">
            Back to the invitation ↑
          </a>
        </Chapter>
      </div>
    </section>
  );
}
