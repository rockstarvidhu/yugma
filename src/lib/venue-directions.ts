import { weddingVenueSchema, type WeddingVenue } from "./invitation-schema";

// An outbound provider link is never used as an iframe source.
export function supportedMapLink(value: string | undefined) {
  if (!value || !weddingVenueSchema.shape.mapsUrl.safeParse(value).success)
    return;
  const url = new URL(value);
  if (url.port || url.protocol !== "https:") return;
  const google =
    [
      "www.google.com",
      "google.com",
      "www.google.co.in",
      "www.google.co.uk",
    ].includes(url.hostname) &&
    (url.pathname === "/maps" || url.pathname.startsWith("/maps/"));
  if (
    google ||
    [
      "maps.google.com",
      "maps.app.goo.gl",
      "maps.apple.com",
      "www.openstreetmap.org",
      "openstreetmap.org",
      "www.waze.com",
    ].includes(url.hostname) ||
    (url.hostname === "goo.gl" && url.pathname.startsWith("/maps/"))
  )
    return value;
}

/** Two ceremonies in the same complex can have different entrances. */
export function sameGuestVenue(a: WeddingVenue, b: WeddingVenue) {
  return (
    a.name === b.name &&
    a.address === b.address &&
    a.city === b.city &&
    a.mapsUrl === b.mapsUrl &&
    a.placeId === b.placeId &&
    a.coordinates?.latitude === b.coordinates?.latitude &&
    a.coordinates?.longitude === b.coordinates?.longitude &&
    a.arrivalNote === b.arrivalNote
  );
}

export function venueAddress(venue: WeddingVenue) {
  const address = [...new Set([venue.name.trim(), venue.address.trim()])]
    .filter(Boolean)
    .join(", ");
  const city = venue.city?.trim();
  return city && !address.toLowerCase().includes(city.toLowerCase())
    ? address + ", " + city
    : address;
}

export function venueDirections(venue: WeddingVenue, embedKey?: string) {
  const pin =
    venue.coordinates &&
    `${venue.coordinates.latitude},${venue.coordinates.longitude}`;
  const destination = pin ?? venueAddress(venue);
  const query = new URLSearchParams({ api: "1", destination });
  if (venue.placeId) query.set("destination_place_id", venue.placeId);
  // Existing invitations can reference a venue's own directions page. Preserve that
  // validated outbound URL. Only the fixed Google Embed origin can enter an iframe.
  const legacy = weddingVenueSchema.shape.mapsUrl.safeParse(venue.mapsUrl);
  const provided = legacy.success ? legacy.data : undefined;
  const link =
    (!pin && !venue.placeId && provided) ||
    `https://www.google.com/maps/dir/?${query}`;
  // An opaque host link cannot safely be converted to an equivalent embedded pin.
  const embed =
    embedKey && (venue.placeId || pin || !provided)
      ? "https://www.google.com/maps/embed/v1/place?" +
        new URLSearchParams({
          key: embedKey,
          q: venue.placeId ? "place_id:" + venue.placeId : destination,
        })
      : undefined;
  return { link, embed, addressSearch: !pin && !venue.placeId && !provided };
}
