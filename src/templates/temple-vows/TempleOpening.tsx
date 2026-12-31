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
  couple,
  startsAt,
  ceremonyTime,
  place,
  timeZone,
  detailsId,
  playIntro,
}: {
  couple: Invitation["couple"];
  startsAt: string;
  ceremonyTime: string;
  place: string;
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
      {date} · {ceremonyTime}
      <span className="tv-place">{place}</span>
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
        </div>
      )}
      {detailsId && (
        <TempleCoverCard names={`${couple.partnerOne} & ${couple.partnerTwo}`}>
          {coverDate}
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
          aria-label="Go to wedding celebrations"
          onClick={() => setFinished(true)}
        >
          <span aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
