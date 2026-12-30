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

export function venueDirections(venue: WeddingVenue, embedKey?: string) {
  const pin =
    venue.coordinates &&
    `${venue.coordinates.latitude},${venue.coordinates.longitude}`;
  const address = [
    ...new Set(
      [
        venue.name,
        venue.address,
        venue.city &&
        !venue.address?.toLowerCase().includes(venue.city.toLowerCase())
          ? venue.city
          : undefined,
      ].filter(Boolean),
    ),
  ].join(", ");
  const destination = pin ?? address;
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
