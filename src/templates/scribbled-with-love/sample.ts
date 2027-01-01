import { invitationSchema } from "@/lib/invitation-schema";
import type { LocalPhotos } from "./art";
import { art } from "./art-path";

export const scribbledSample = invitationSchema.parse({
  couple: { partnerOne: "Aarav", partnerTwo: "Meera" },
  timeZone: "Asia/Kolkata",
  welcomeNote: "It started with a conversation...",
  closingNote: "We can’t wait to celebrate with you ♡",
  scribbled: {
    heroMode: "illustration",
    annotation: "a little story scribbled with love...",
    announcement: "Are getting married",
    city: "Kochi",
    storyEnding: "...and somewhere along the way, we just knew this was it.",
    memoriesNote: "A few of our favourite moments...",
  },
  events: [
    {
      id: "mehendi",
      title: "Mehendi",
      motif: "mehendi",
      startsAt: "2027-04-24T16:00:00+05:30",
    },
    {
      id: "sangeet",
      title: "Sangeet",
      motif: "sangeet",
      startsAt: "2027-04-25T19:00:00+05:30",
    },
    {
      id: "wedding",
      title: "Wedding",
      motif: "wedding-rings",
      startsAt: "2027-04-26T10:30:00+05:30",
    },
  ].map((event) => ({
    ...event,
    venue:
      event.id === "wedding"
        ? {
            name: "The Courtyard",
            city: "Kochi",
            address: "Fort Kochi, Kerala",
          }
        : { name: "Lulu Bolgatty", city: "Kochi", address: "Kochi, Kerala" },
  })),
});

function samplePhoto(file: string, alt: string, x: number, y: number) {
  return {
    src: `${art}/v3.1/photos/${file}.webp`,
    alt,
    focalPosition: { x, y },
  };
}

// Alibag beach series by Sourabh Narwade, https://www.pexels.com/license/.
// The number in each filename is the original Pexels photo ID.
const beachPortrait = samplePhoto(
  "alibag-36484488",
  "The couple smiling at each other on a rocky beach",
  0.5,
  0.44,
);

export const scribbledSamplePhotos = {
  storyPortrait: beachPortrait,
  storyDetail: samplePhoto(
    "alibag-36484521",
    "The couple holding hands and twirling at the water’s edge",
    0.49,
    0.45,
  ),
  galleryPortrait: samplePhoto(
    "alibag-36484489",
    "A kiss on the forehead by the sea",
    0.51,
    0.35,
  ),
  gallerySunset: samplePhoto(
    "alibag-36484495",
    "The couple walking barefoot towards the waves",
    0.51,
    0.5,
  ),
  galleryHands: samplePhoto(
    "alibag-36484497",
    "A joyful lift on the beach against a green headland",
    0.5,
    0.62,
  ),
  cover: beachPortrait,
} satisfies LocalPhotos;
