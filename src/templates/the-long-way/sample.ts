import type { Invitation } from "@/lib/invitation-schema";

const programme = [
  ["Mehendi", "17T11", "17T13", "Courtyard"],
  ["Haldi", "17T14", "17T16", "Palm grove"],
  ["Sangeet", "17T19", "17T22", "Veranda"],
  ["Wedding", "18T16", "18T18", "Sea lawn"],
  ["Reception", "18T19", "18T23", "Ballroom"],
] as const;

export const longWaySample: Invitation = {
  timeZone: "Asia/Kolkata",
  couple: { partnerOne: "Nina", partnerTwo: "Jai" },
  events: programme.map(([title, start, end, location]) => ({
    id: title.toLowerCase(),
    title,
    location,
    startsAt: `2027-01-${start}:00:00+05:30`,
    endsAt: `2027-01-${end}:00:00+05:30`,
    venue: {
      name: "Casa do Mar",
      city: "Candolim",
      address: "Candolim, Goa, India",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Candolim%2CGoa%2CIndia",
    },
  })),
};
