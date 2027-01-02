import type { Invitation } from "@/lib/invitation-schema";
import type { CoverPhotoSource } from "@/lib/cover-photo";

export const VOW_IN_VELVET_ID = "vow-in-velvet";
export const PHOTOBOOTH_ART = "/templates/vow-in-velvet/photobooth.webp";
export const PHOTOBOOTH_SLOTS = [
  "galleryPortrait",
  "gallerySunset",
  "galleryHands",
] as const;

export const VELVET_PORTRAITS = ["storyPortrait", "storyDetail"] as const;
export const VELVET_SLOTS = [...PHOTOBOOTH_SLOTS, ...VELVET_PORTRAITS] as const;
export const photoboothPhotos = {
  galleryPortrait: {
    src: "/templates/vow-in-velvet/photography/pexels-36683129.webp",
    alt: "The couple holding each other under the trees",
    focalPosition: { x: 0.5, y: 0.27 },
  },
  gallerySunset: {
    src: "/templates/vow-in-velvet/photography/pexels-36683128.webp",
    alt: "The couple smiling at each other by the water",
    focalPosition: { x: 0.5, y: 0.45 },
  },
  galleryHands: {
    src: "/templates/vow-in-velvet/photography/pexels-36683126.webp",
    alt: "The couple touching foreheads in the afternoon light",
    focalPosition: { x: 0.5, y: 0.28 },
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
        title: "Wedding",
        startsAt: new Date(startsAt).toISOString(),
        venue: {
          name: "The Courtyard",
          city: "Kochi",
          address: "Bolgatty Palace, Kochi, Kerala",
        },
      },
      {
        id: "photobooth-reception",
        title: "Reception",
        motif: "reception",
        startsAt: new Date(startsAt + day).toISOString(),
        venue: {
          name: "The Lakeside Ballroom",
          address: "Grand Hyatt Kochi Bolgatty, Kochi, Kerala",
        },
      },
    ],
    weddingStory: {
      text: "We met in the queue for a photo booth. Ananya had the coins. Ishaan had a spare ticket. The first strip came out blurry, and neither of us wanted to leave.",
      partnerOne: "D/o Geetha & Rajan\nMadhavam, Kochi",
      partnerTwo: "S/o Priya & Anand\nLake House, Aluva",
    },
  };
}
