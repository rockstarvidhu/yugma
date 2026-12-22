import type { Invitation } from "@/lib/invitation-schema";

const programme = [
  ["Mehendi", "17T11", "17T13", "Courtyard", "Garden festive"],
  ["Haldi", "17T14", "17T16", "Palm grove", "Yellow & ivory"],
  ["Sangeet", "17T19", "17T22", "Veranda", "Jewel tones"],
  ["Wedding", "18T16", "18T18", "Sea lawn", "Indian formal"],
  ["Reception", "18T19", "18T23", "Ballroom", "Evening wear"],
] as const;

export const longWaySample: Invitation = {
  timeZone: "Asia/Kolkata",
  couple: { partnerOne: "Nina", partnerTwo: "Jai" },
  events: programme.map(([title, start, end, location, dressCode]) => ({
    id: title.toLowerCase(),
    title,
    location,
    dressCode,
    startsAt: `2027-01-${start}:00:00+05:30`,
    endsAt: `2027-01-${end}:00:00+05:30`,
    venue: {
      name: "Casa do Mar",
      address: "Candolim, Goa, India",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Candolim%2CGoa%2CIndia",
    },
  })),
};
