import type { WeddingVenue } from "@/lib/invitation-schema";

// Display a short locality without changing the address used by the map.
export function eventLocality(venue: WeddingVenue) {
  const name = venue.name.trim().toLowerCase();
  const city = venue.city?.trim();
  const parts = venue.address
    .split(/[,·\n]/)
    .map((s) => s.replace(/\s*[-–]?\s*\d{6}$/, "").trim())
    .filter((s) => s && !/^india$/i.test(s) && s.toLowerCase() !== name);
  const index = city
    ? parts.findIndex((s) => s.toLowerCase() === city.toLowerCase())
    : -1;
  if (city && index === -1) return city.toLowerCase() === name ? "" : city;
  const area = (
    index >= 0 ? parts.slice(index, index + 2) : parts.slice(-2)
  ).join(", ");
  return area.length <= 50 ? area : (city ?? "");
}

// Older invitations may have a postal address but no separate city field.
export function eventCity(venue: WeddingVenue) {
  const area = eventLocality(venue);
  if (venue.city?.trim()) return area.split(",")[0].trim();
  const parts = area.split(", ");
  const last = parts.at(-1) ?? "";
  const state =
    /^(Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chhattisgarh|Goa|Gujarat|Haryana|Himachal Pradesh|Jharkhand|Karnataka|Kerala|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal)$/i;
  return state.test(last) ? (parts.at(-2) ?? "") : last;
}

export function eventVenueLabel(venue: WeddingVenue) {
  const city = eventCity(venue);
  const name = venue.name.trim();
  return city && name.toLowerCase() !== city.toLowerCase()
    ? [name, city].filter(Boolean).join(", ")
    : name;
}
