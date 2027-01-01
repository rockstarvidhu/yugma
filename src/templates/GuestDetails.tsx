"use client";

import { useState } from "react";
import type { Invitation, WeddingVenue } from "@/lib/invitation-schema";
import {
  venueAddress,
  venueDirections,
  supportedMapLink,
} from "@/lib/venue-directions";
import "../../public/guest-details.css";

export function hasStoryNote({ weddingStory: s }: Invitation) {
  return !!(s?.text?.trim() || s?.partnerOne?.trim() || s?.partnerTwo?.trim());
}

export function FamilyStory({
  invitation,
  inlineFamilies,
}: {
  invitation: Invitation;
  inlineFamilies?: boolean;
}) {
  const { weddingStory: story, couple } = invitation;
  if (
    !story ||
    !hasStoryNote(invitation) ||
    (inlineFamilies && !story.text?.trim())
  )
    return null;
  const lines = (["partnerOne", "partnerTwo"] as const).filter((k) =>
    story[k]?.trim(),
  );
  return (
    <div className="yg-story">
      {story.text?.trim() && (
        <>
          <h3>Our story</h3>
          <div className="yg-prose" dir="auto">
            {story.text}
          </div>
        </>
      )}
      {!inlineFamilies && lines.length > 0 && (
        <dl className="yg-families">
          {lines.map((k) => (
            <div key={k}>
              <dt>
                Family of <bdi>{couple[k]}</bdi>
              </dt>
              <dd dir="auto">{story[k]}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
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
