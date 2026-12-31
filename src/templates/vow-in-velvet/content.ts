import type { Invitation } from "@/lib/invitation-schema";
import type { CoverPhotoSource } from "@/lib/cover-photo";

export const VOW_IN_VELVET_ID = "vow-in-velvet";
export const PHOTOBOOTH_ART = "/templates/vow-in-velvet/photobooth.webp";
export const PHOTOBOOTH_SLOTS = [
  "galleryPortrait",
  "gallerySunset",
  "galleryHands",
] as const;

export const photoboothPhotos = {
  galleryPortrait: {
    src: "/templates/vow-in-velvet/photography/together.webp",
    alt: "An Indian couple in wedding attire smiling at the camera",
    focalPosition: { x: 0.5, y: 0.38 },
  },
  gallerySunset: {
    src: "/templates/vow-in-velvet/photography/laughter.webp",
    alt: "The same couple laughing together in the photo booth",
    focalPosition: { x: 0.5, y: 0.4 },
  },
  galleryHands: {
    src: "/templates/vow-in-velvet/photography/foreheads.webp",
    alt: "The couple smiling with their foreheads touching",
    focalPosition: { x: 0.5, y: 0.4 },
  },
} satisfies Record<(typeof PHOTOBOOTH_SLOTS)[number], CoverPhotoSource>;

export function createPhotoboothDemo(): Invitation {
  const day = 24 * 60 * 60 * 1000;
  const hour = day / 24;
  const timeZone = "Asia/Kolkata";
  const startsAt = Math.ceil((Date.now() + 14 * day + hour) / hour) * hour;

  return {
    couple: { partnerOne: "Ananya", partnerTwo: "Ishaan" },
    timeZone,
    events: [
      {
        id: "photobooth-wedding",
        title: "Wedding Details",
        startsAt: new Date(startsAt).toISOString(),
        venue: {
          name: "The Courtyard",
          city: "Kochi",
          address: "Bolgatty Palace, Kochi, Kerala",
        },
      },
      {
        id: "photobooth-reception",
        title: "Reception Details",
        motif: "reception",
        startsAt: new Date(startsAt + day).toISOString(),
        venue: {
          name: "The Lakeside Ballroom",
          address: "Grand Hyatt Kochi Bolgatty, Kochi, Kerala",
        },
      },
    ],
    welcomeNote:
      "We’re so happy to share this day with the people we love most.",
    closingNote:
      "May you always find a home in one another. With love from both families.",
  };
}
