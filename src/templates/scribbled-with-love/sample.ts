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
    dateOnlyEventIds: ["mehendi", "sangeet"],
  },
  // Midnight anchors a local calendar date. Only the wedding has a confirmed time.
  events: [
    {
      id: "mehendi",
      title: "Mehendi",
      motif: "mehendi",
      startsAt: "2027-04-24T00:00:00+05:30",
    },
    {
      id: "sangeet",
      title: "Sangeet",
      motif: "sangeet",
      startsAt: "2027-04-25T00:00:00+05:30",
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
        : { name: "Kochi", address: "Kochi" },
  })),
});

function samplePhoto(file: string, alt: string, x: number, y: number) {
  return {
    src: `${art}/v3.1/photos/${file}.webp`,
    alt,
    focalPosition: { x, y },
  };
}

// Only the demo editor and preview receive this media map.
export const scribbledSamplePhotos = {
  storyPortrait: samplePhoto(
    "story-01-cafe",
    "Fictional couple laughing at an outdoor café",
    0.51,
    0.47,
  ),
  storyDetail: samplePhoto(
    "story-02-seaside",
    "Fictional couple on seaside rocks at sunset",
    0.53,
    0.46,
  ),
  galleryPortrait: samplePhoto(
    "gallery-01-portrait",
    "Fictional couple smiling together in a garden",
    0.53,
    0.43,
  ),
  gallerySunset: samplePhoto(
    "gallery-02-travel",
    "Fictional couple holding hands on a heritage lane",
    0.5,
    0.49,
  ),
  galleryHands: samplePhoto(
    "gallery-03-engagement",
    "Fictional couple holding hands with an engagement ring",
    0.49,
    0.58,
  ),
  cover: samplePhoto(
    "gallery-01-portrait",
    "Fictional couple smiling together in a garden",
    0.53,
    0.43,
  ),
} satisfies LocalPhotos;
