import type { StorefrontTemplate } from "../storefront-listing";
import type { InvitationDraft, Invitation } from "@/lib/invitation-schema";
import { guestTracks } from "../guest-tracks";
export const hoursMusic = guestTracks["after-hours"];
export const hoursListing = {
  templateId: "after-hours",
  name: "After Hours",
  description:
    "A black-tie wedding in photographs, from the first look to the last song.",
  paletteLabel: "Jet black, ivory and champagne",
  demoUrl: "/demo/after-hours",
  personalizeUrl: "/demo/after-hours/personalise#preview-editor",
  preview: {
    src: "/after-hours/street.webp",
    alt: "A couple smiling beneath an arch of lights",
    width: 1700,
    height: 1133,
  },
  features: [
    ["First look", "Your names and photographs in a monochrome opening."],
    [
      "The evening",
      "Share up to five celebrations, their dress codes and directions.",
    ],
    ["Last dance", "A personal signature, music and guest replies."],
  ],
  availability: "demo-available",
  price: { currency: "INR", billing: "one-time" },
} satisfies StorefrontTemplate;
export const hoursDefaults = {
  timeZone: "Asia/Kolkata",
  events: [
    { id: "vows", title: "The vows", motif: "wedding-rings" },
    { id: "dinner", title: "Dinner", motif: "reception" },
    { id: "party", title: "After party", motif: "reception" },
  ],
} satisfies InvitationDraft;
export const hoursDemo: Invitation = {
  timeZone: hoursDefaults.timeZone,
  couple: { partnerOne: "Rhea", partnerTwo: "Neil" },
  welcomeNote:
    "That’s what Neil said when the lights came on and the DJ was packing up. We walked home instead, sharing a pair of earphones.\nSeven years later, we’re getting married. Join us and our families for a night we’ll want to stretch just a little longer.",
  rsvp: { enabled: true },
  events: hoursDefaults.events.map((event, i) => ({
    ...event,
    startsAt: "2027-11-20T" + [17, 19, 21][i] + ":00:00+05:30",
    endsAt: "2027-11-" + ["20T18", "20T21", "21T02"][i] + ":00:00+05:30",
    location: ["The Ballroom", "The Crystal Room", "The Ballroom"][i],
    description: [
      "Take your seats by 4:45 for our ceremony.",
      "Raise a glass, share a table and tell us a story.",
      "We have the dance floor until two.",
    ][i],
    dressCode:
      i === 0
        ? "Black tie. A tux, a gown, a sari you love. And shoes you can dance in."
        : undefined,
    venue: {
      name: "The Taj Mahal Palace",
      city: "Mumbai",
      address: "Apollo Bunder, Colaba, Mumbai, Maharashtra",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=The+Taj+Mahal+Palace+Mumbai",
    },
  })),
};
export function initial(name: string) {
  return (
    new Intl.Segmenter(undefined, { granularity: "grapheme" })
      .segment(name.trim())
      [Symbol.iterator]()
      .next()
      .value?.segment.toUpperCase() ?? ""
  );
}
export const credits = [
  [
    "@jonathanborba",
    "https://unsplash.com/photos/woman-holding-bouquet-standing-beside-man-in-black-suit-mDR8ji1pMKg",
  ],
  [
    "@jeppemoenster",
    "https://unsplash.com/photos/a-woman-in-a-wedding-dress-holding-a-veil-mY4fKS1fjXo",
  ],
  [
    "@juniorreisfoto",
    "https://unsplash.com/photos/wedding-aisle-with-lights-and-chairs-xMDo8y776uE",
  ],
  [
    "@nahimaaparicio",
    "https://unsplash.com/photos/a-piece-of-cake-sitting-on-top-of-a-plate-eeoQCrCQf5Q",
  ],
  [
    "@pedropulidophotography",
    "https://unsplash.com/photos/people-lifting-bride-in-the-air-at-a-celebration-LdpSdMmy29E",
  ],
  ["@bfigas", "https://unsplash.com/photos/fairy-lights-FXfUYwQi9lc"],
  [
    "@alvinmahmudov",
    "https://unsplash.com/photos/man-in-black-suit-jacket-ZHmES480_XE",
  ],
  [
    "@elisabetha",
    "https://unsplash.com/photos/people-gathering-in-a-concert-during-night-time-QL5PgKelw4s",
  ],
  [
    "@tronle_sg",
    "https://unsplash.com/photos/bride-and-groom-standing-beside-taqble-PEnHcPYVeOA",
  ],
];
