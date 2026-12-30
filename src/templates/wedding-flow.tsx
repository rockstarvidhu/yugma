export { mainCeremony } from "./all-of-us/content";
import type { Couple, WeddingVenue } from "@/lib/invitation-schema";
import { venueDirections } from "@/lib/venue-directions";

export function familyLines(couple: Couple) {
  return [couple.partnerOne, couple.partnerTwo].map((person, i) => {
    const bride = i === (couple.brideSecond ? 1 : 0);
    const name = bride
      ? couple.brideParent?.trim()
      : couple.groomParent?.trim();
    const late = bride ? couple.brideLate : couple.groomLate;
    return name
      ? person +
          " · " +
          (bride ? "D/O " : "S/O ") +
          (late ? "Late " : "") +
          name
      : person;
  });
}
export function Family({ couple }: { couple: Couple }) {
  return (
    <div style={{ overflowWrap: "anywhere" }}>
      {couple.brideParent?.trim() || couple.groomParent?.trim() ? (
        familyLines(couple).map((line, i) => <p key={i}>{line}</p>)
      ) : (
        <p>
          {couple.partnerOne} &amp; {couple.partnerTwo}
        </p>
      )}
    </div>
  );
}
export function heroLocation(
  venue?: Pick<WeddingVenue, "name" | "city">,
  fallbackCity?: string,
) {
  const name = venue?.name?.trim();
  const city = venue?.city?.trim() || fallbackCity?.trim();
  if (!city || name?.toLowerCase() === city.toLowerCase()) return name || "";
  return name ? name + " · " + city : city;
}

export function venueAddress(v: WeddingVenue) {
  return [
    v.address,
    v.city && !v.address?.toLowerCase().includes(v.city.toLowerCase())
      ? v.city
      : "",
  ]
    .filter(Boolean)
    .join(", ");
}
export function hasPlace(v: WeddingVenue) {
  return Boolean(
    v.name || v.city || v.address || v.mapsUrl || v.coordinates || v.placeId,
  );
}
export function WeddingPlace({ venue }: { venue: WeddingVenue }) {
  return (
    <>
      <h2>Wedding Venue</h2>
      <p>{venue.name}</p>
      <p>{venueAddress(venue)}</p>
      {venue.arrivalNote && <p>{venue.arrivalNote}</p>}
      {hasPlace(venue) && (
        <a
          href={venueDirections(venue).link}
          target="_blank"
          rel="noopener noreferrer"
        >
          Directions ↗
        </a>
      )}
    </>
  );
}
