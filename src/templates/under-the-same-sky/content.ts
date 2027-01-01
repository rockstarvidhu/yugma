import type { StorefrontTemplate } from "../storefront-listing";
import type { InvitationDraft, Invitation } from "@/lib/invitation-schema";
import { guestTracks } from "../guest-tracks";
export const skyMusic = guestTracks["under-the-same-sky"];
export const skyListing = {
  templateId: "under-the-same-sky",
  name: "Under the Same Sky",
  description:
    "Your initials written in stars, a moonlit lake and a wedding invitation that unfolds into sunrise.",
  paletteLabel: "Midnight blue, celestial gold and blush",
  demoUrl: "/demo/under-the-same-sky",
  personalizeUrl: "/demo/under-the-same-sky/personalise#preview-editor",
  preview: {
    src: "/under-the-same-sky/night.webp",
    alt: "A couple admiring the lights of Udaipur beneath the stars",
    width: 1024,
    height: 1536,
  },
  features: [
    ["Written in stars", "See your initials above a painted lakeside sky."],
    [
      "Moon phases",
      "Count down to the wedding and share up to five celebrations.",
    ],
    ["Daybreak", "Add two optional photos, directions, music and RSVP."],
  ],
  availability: "demo-available",
  price: { currency: "INR", billing: "one-time" },
} satisfies StorefrontTemplate;
export const skyDefaults = {
  timeZone: "Asia/Kolkata",
  events: [
    { id: "mehendi", title: "Mehendi", motif: "mehendi" },
    { id: "sangeet", title: "Sangeet", motif: "sangeet" },
    { id: "wedding", title: "Wedding", motif: "wedding-rings" },
  ],
} satisfies InvitationDraft;
export const skyDemo: Invitation = {
  timeZone: skyDefaults.timeZone,
  couple: { partnerOne: "Meera", partnerTwo: "Vihaan" },
  weddingStory: {
    partnerOne: "D/o Anitha & Rajesh",
    partnerTwo: "S/o Kavita & Arjun",
  },
  welcomeNote:
    "For three years, we ended our calls with the same question. “Can you see the moon?”\nOne of us would be out on the balcony, the other leaning out of a window, trying to find it between the buildings. Some nights we stayed on the phone until the clouds moved.\nThis February, we’ll stand side by side on the banks of Lake Pichola. When we look up at the moon, we’d love to have you there with us.",
  rsvp: { enabled: true },
  events: skyDefaults.events.map((event, i) => ({
    ...event,
    startsAt: "2027-02-" + ["13T11", "13T19", "14T16"][i] + ":00:00+05:30",
    endsAt: "2027-02-" + ["13T14", "13T22", "14T19"][i] + ":00:00+05:30",
    location: ["The Courtyard", "The Ballroom", "The Lakeside Lawn"][i],
    venue: {
      name: "The Leela Palace",
      city: "Udaipur",
      address: "Lake Pichola, Udaipur, Rajasthan, India",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=The+Leela+Palace+Udaipur",
    },
  })),
};
// Points on a 4 by 6 grid. Separate strokes keep crossbars and stems distinct.
const letters: Record<string, string> = {
  A: "06 20 46/14 34",
  B: "06 00 30 41 32 03 33 44 35 06",
  C: "41 30 10 02 04 16 36 45",
  D: "00 30 42 44 36 06 00",
  E: "40 00 06 46/03 33",
  F: "40 00 06/03 33",
  G: "41 30 10 02 04 16 36 45 43 23",
  H: "00 06/03 43/40 46",
  I: "00 40/20 26/06 46",
  J: "00 40 45 36 16 05",
  K: "00 06/40 03 46",
  L: "00 06 46",
  M: "06 00 24 40 46",
  N: "06 00 46 40",
  O: "10 30 42 44 36 16 04 02 10",
  P: "06 00 30 41 32 03",
  Q: "10 30 42 44 36 16 04 02 10/24 46",
  R: "06 00 30 41 32 03/23 46",
  S: "40 10 01 12 33 44 35 06",
  T: "00 40/20 26",
  U: "00 05 16 36 45 40",
  V: "00 26 40",
  W: "00 16 23 36 40",
  X: "00 46/06 40",
  Y: "00 23 40/23 26",
  Z: "00 40 06 46",
};
export function constellation(name: string) {
  const initial =
    Array.from(
      new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
        name.trim(),
      ),
    )[0]?.segment ?? "";
  const code = initial.normalize("NFD")[0]?.toUpperCase();
  const shape = letters[code];
  return {
    initial,
    strokes:
      shape
        ?.split("/")
        .map((line) =>
          line.split(" ").map((p) => [Number(p[0]) * 12, Number(p[1]) * 10]),
        ) ?? [],
  };
}
