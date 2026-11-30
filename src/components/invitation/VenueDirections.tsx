"use client";

import { useRef, useState } from "react";
import type { WeddingVenue } from "@/lib/invitation-schema";
import { venueDirections } from "@/lib/venue-directions";

export function VenueDirections({
  venue,
  embedKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY,
}: {
  venue: WeddingVenue;
  embedKey?: string;
}) {
  const { link, embed, addressSearch } = venueDirections(venue, embedKey);
  const [loaded, setLoaded] = useState(false);
  const [feedback, setFeedback] = useState("");
  const summary = useRef<HTMLElement>(null);
  return (
    <details
      className="swl-way"
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          setLoaded(false);
          setFeedback("");
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && e.currentTarget.open) {
          e.currentTarget.open = false;
          summary.current?.focus();
        }
      }}
    >
      <summary ref={summary}>
        Find your way <span aria-hidden="true">↗</span>
      </summary>
      <div className="swl-way-paper">
        <strong>{venue.name}</strong>
        <address>{venue.address}</address>
        {venue.arrivalNote && <p>{venue.arrivalNote}</p>}
        {addressSearch && (
          <p>Directions use the address. A precise pin hasn’t been supplied.</p>
        )}
        <div className="swl-way-actions">
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Get directions to ${venue.name}, ${venue.address} (opens in a new tab)`}
          >
            Get directions ↗
          </a>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(venue.address);
                setFeedback("Address copied.");
              } catch {
                setFeedback("Select and copy the address above.");
              }
            }}
          >
            Copy address
          </button>
        </div>
        {feedback && <span role="status">{feedback}</span>}
        {embed ? (
          <>
            <p>
              Loading the map shares this venue and your connection details with
              Google Maps.
            </p>
            {loaded ? (
              <iframe
                title={`Map for ${venue.name}, ${venue.address}`}
                src={embed}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : (
              <button type="button" onClick={() => setLoaded(true)}>
                Load interactive map
              </button>
            )}
          </>
        ) : (
          <p>Interactive map unavailable here.</p>
        )}
      </div>
    </details>
  );
}
