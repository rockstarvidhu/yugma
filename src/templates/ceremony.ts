import type { Invitation, WeddingVenue } from "@/lib/invitation-schema";
import { weddingIndex } from "@/lib/wedding";

// A saved city takes priority. Older invitations may only have a postal address.
// Keep a short locality line when available, never derive a city from the template.
export function heroPlace(venue: WeddingVenue, fallback?: string) {
  const name = venue.name.trim();
  const locality = venue.city?.trim() || fallback?.trim();
  if (locality)
    return name.toLowerCase() === locality.toLowerCase()
      ? name
      : name + " · " + locality;
  const parts = venue.address
    .split(/[,·]/)
    .map((p) =>
      p
        .trim()
        .replace(/\s*[-–]?\s*\d{6}$/, "")
        .trim(),
    )
    .filter(
      (p) => p && !/^india$/i.test(p) && p.toLowerCase() !== name.toLowerCase(),
    );
  const area = parts.slice(-2).join(", ");
  return area && area.length <= 65 ? name + " · " + area : name;
}

export function heroDetails(key: string, invitation: Invitation) {
  const event = invitation.events[weddingIndex(key, invitation)];
  if (!event) return null;
  const { timeZone } = invitation;
  const start = new Date(event.startsAt);
  const date = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  }).format(start);
  const story =
    key === "scribbled-with-love" || key === "kalyani"
      ? invitation.scribbled
      : undefined;
  const time = story?.dateOnlyEventIds?.includes(event.id)
    ? ""
    : new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone,
      }).format(start);
  const place = heroPlace(event.venue, story?.city);
  return { event, date, time, when: time ? date + " · " + time : date, place };
}
