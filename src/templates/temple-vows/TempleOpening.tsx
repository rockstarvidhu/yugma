import { heroLocation } from "../wedding-flow";
import { useRef, useState, type ReactNode } from "react";
import type { Invitation } from "@/types/invitation";

export function TempleCoverCard({
  names,
  children,
}: {
  names: string;
  children: ReactNode;
}) {
  return (
    <div className="tv-entry-card">
      <span className="tv-entry-seal" aria-hidden="true" />
      <p>The wedding of</p>
      <h1>{names}</h1>
      <span className="tv-ornament" aria-hidden="true">
        ✥
      </span>
      {children}
    </div>
  );
}

export function TempleOpening({
  venue,
  couple,
  startsAt,
  timeZone,
  detailsId,
  playIntro,
}: {
  venue?: Invitation["events"][number]["venue"];
  couple: Invitation["couple"];
  startsAt: string;
  timeZone: string;
  detailsId?: string;
  playIntro: boolean;
}) {
  const [finished, setFinished] = useState(false);
  const continueLink = useRef<HTMLAnchorElement>(null);
  const intro = Boolean(detailsId && playIntro && !finished);
  const date = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone,
  }).format(new Date(startsAt));
  const coverDate = (
    <time className="tv-cover-date" dateTime={startsAt}>
      {date}
    </time>
  );

  return (
    <div className="tv-cover" data-intro={intro || undefined}>
      <div className="tv-cover-art" aria-hidden="true" />
      {(!detailsId || intro) && (
        <div
          className="tv-cover-copy"
          onAnimationEnd={(event) => {
            if (event.animationName === "tv-intro-names") setFinished(true);
          }}
        >
          <small>The wedding of</small>
          <span className="tv-ornament" aria-hidden="true">
            ✥
          </span>
          <h1
            data-long-names={
              Math.max(couple.partnerOne.length, couple.partnerTwo.length) >
                22 || undefined
            }
          >
            <span>{couple.partnerOne}</span>
            <i>&amp;</i>
            <span>{couple.partnerTwo}</span>
          </h1>
          {coverDate}
          {venue && <div className="tv-hero-place">{heroLocation(venue)}</div>}
        </div>
      )}
      {detailsId && (
        <TempleCoverCard names={`${couple.partnerOne} & ${couple.partnerTwo}`}>
          {coverDate}
          {venue && <div className="tv-hero-place">{heroLocation(venue)}</div>}
        </TempleCoverCard>
      )}
      {intro && (
        <>
          <div className="tv-intro-glints" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="tv-intro-seal" aria-hidden="true">
            With our families’ blessings
          </div>
          <button
            className="tv-skip-intro"
            type="button"
            onClick={() => {
              setFinished(true);
              continueLink.current?.focus({ preventScroll: true });
            }}
          >
            Skip intro
          </button>
        </>
      )}
      {detailsId && (
        <a
          ref={continueLink}
          className="tv-continue"
          href={`#${detailsId}`}
          aria-label="Go to our story"
          onClick={() => setFinished(true)}
        >
          <span aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
