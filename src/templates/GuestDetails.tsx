"use client";

import { splitParentLine } from "@/lib/parent-line";
import { useState } from "react";
import type { Invitation, WeddingVenue } from "@/lib/invitation-schema";
import {
  venueAddress,
  venueDirections,
  supportedMapLink,
} from "@/lib/venue-directions";
import "../../public/guest-details.css";

export function hasStoryNote({ weddingStory: s }: Invitation) {
  return Boolean(s?.text?.trim());
}

export function FamilyStory({ invitation }: { invitation: Invitation }) {
  const text = invitation.weddingStory?.text?.trim();
  if (!text) return null;
  return (
    <div className="yg-story">
      <h3>Our story</h3>
      <div className="yg-prose" dir="auto">
        {text}
      </div>
    </div>
  );
}

type CoupleProps = { invitation: Invitation };

export function CoupleNames({ invitation }: CoupleProps) {
  return (
    <dl className="yg-partners">
      {(["partnerOne", "partnerTwo"] as const).map((k) => {
        const { prefix, names } = splitParentLine(
          invitation.weddingStory?.[k]?.trim(),
        );
        return (
          <div key={k}>
            <dt dir="auto">{invitation.couple[k]}</dt>
            {names.trim() && (
              <dd>
                {prefix && <span>{prefix} </span>}
                <bdi>{names}</bdi>
              </dd>
            )}
          </div>
        );
      })}
    </dl>
  );
}

export function MeetCouple({
  invitation,
  id,
  design,
}: CoupleProps & { id?: string; design: string }) {
  return (
    <section
      id={id}
      className="yg-meet"
      data-design={design}
      aria-label="Meet the couple"
    >
      <h2>Meet the couple</h2>
      <CoupleNames invitation={invitation} />
    </section>
  );
}

export function GuestLinks({
  venue,
  target,
}: {
  venue: WeddingVenue;
  target: string;
}) {
  const directions = venueDirections({
    ...venue,
    mapsUrl: supportedMapLink(venue.mapsUrl),
  });
  return (
    <div className="yg-links" role="group" aria-label="Wedding shortcuts">
      <a
        href={"#" + target}
        onClick={(e) => {
          const panel = e.currentTarget.ownerDocument.getElementById(target);
          if (!panel || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
            return;
          e.preventDefault();
          if (!panel.hasAttribute("tabindex")) panel.tabIndex = -1;
          panel.focus({ preventScroll: true });
          panel.scrollIntoView({ block: "start", behavior: "instant" });
        }}
      >
        Schedule <span aria-hidden="true">↓</span>
      </a>
      <a
        href={directions.link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={"Directions to " + venue.name + " (opens in a new tab)"}
      >
        Directions <span aria-hidden="true">↗</span>
      </a>
    </div>
  );
}

export function AddressCopy({ venue }: { venue: WeddingVenue }) {
  const [result, setResult] = useState<{ value: string; copied: boolean }>();
  const text = venueAddress(venue);
  const current = result?.value === text ? result : undefined;
  return (
    <div className="yg-address">
      <button
        type="button"
        onClick={async (e) => {
          try {
            const clipboard =
              e.currentTarget.ownerDocument.defaultView?.navigator.clipboard;
            if (!clipboard) throw new Error();
            await clipboard.writeText(text);
            setResult({ value: text, copied: true });
          } catch {
            setResult({ value: text, copied: false });
          }
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <rect x="8" y="8" width="12" height="13" rx="2" />
          <path d="M15 5V3H4v13h1" />
        </svg>{" "}
        Copy address
      </button>
      <div aria-live="polite">
        {current &&
          (current.copied ? (
            "Address copied."
          ) : (
            <>
              Select and copy <bdi>{text}</bdi>
            </>
          ))}
      </div>
    </div>
  );
}
