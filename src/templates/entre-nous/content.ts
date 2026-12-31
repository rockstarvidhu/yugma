import type { CoverPhotoSource } from "@/lib/cover-photo";
import type {
  entreNousPhotoSlots,
  Invitation,
  InvitationDraft,
} from "@/lib/invitation-schema";
import type { StorefrontTemplate } from "../storefront-listing";

export const NAYANAKAVYA_ID = "nayanakavya";
export const NAYANAKAVYA_NAME = "Nayanakavya";
export const entreNousSoundtrack = {
  src: "/media/soundtracks/entre-nous-pesamale.mp3",
  startOn: "open",
} as const;
export type EntreNousPhotoSlot = (typeof entreNousPhotoSlots)[number];
export const entreNousPhotoLabels = {
  partnerOneEyes: "First partner’s eye strip",
  partnerTwoEyes: "Second partner’s eye strip",
  partnerOnePortrait: "First partner’s portrait",
  partnerTwoPortrait: "Second partner’s portrait",
  gallerySea: "Gallery photo 1",
  galleryTogether: "Gallery photo 2",
  galleryFlowers: "Gallery photo 3",
} satisfies Record<EntreNousPhotoSlot, string>;

export const entreNousGallerySlots = [
  "gallerySea",
  "galleryTogether",
  "galleryFlowers",
] as const;

const asset = "/templates/entre-nous/demo/";
export const entreNousCouplePhoto = {
  src: asset + "arjun-radha-portrait.webp",
  alt: "Arjun and Radha smiling at each other in a sunlit courtyard",
} satisfies CoverPhotoSource;

export const entreNousSamplePhotos = {
  partnerOneEyes: {
    src: asset + "groom-eyes.webp",
    alt: "Close-up of Arjun’s eyes",
  },
  partnerTwoEyes: {
    src: asset + "bride-eyes.webp",
    alt: "Close-up of Radha’s eyes",
  },
  partnerOnePortrait: {
    ...entreNousCouplePhoto,
    alt: "Arjun in an ivory kurta in the courtyard",
    focalPosition: { x: 0, y: 0.45 },
  },
  partnerTwoPortrait: {
    ...entreNousCouplePhoto,
    alt: "Radha in an ivory saree with jasmine in her hair",
    focalPosition: { x: 1, y: 0.45 },
  },
  gallerySea: {
    src: asset + "arjun-radha-seaside.webp",
    alt: "Arjun and Radha walking together beside the sea at sunset",
  },
  galleryTogether: {
    src: asset + "arjun-radha-courtyard.webp",
    alt: "Arjun and Radha laughing together in the courtyard",
  },
  galleryFlowers: {
    src: asset + "arjun-radha-bougainvillea.webp",
    alt: "Arjun and Radha standing together under red bougainvillea",
  },
} satisfies Record<EntreNousPhotoSlot, CoverPhotoSource>;

const sampleEvents = [
  {
    id: "haldi",
    title: "Haldi",
    description: "A morning of colours",
    date: "20",
    time: "10:00",
    venueName: "The Courtyard",
    motif: "haldi",
  },
  {
    id: "sangeet",
    title: "Sangeet",
    description: "An evening of music & celebration",
    date: "21",
    time: "18:00",
    venueName: "The Garden Pavilion",
    motif: "sangeet",
  },
  {
    id: "ceremony",
    title: "Wedding Ceremony",
    description: "When we say forever",
    date: "22",
    time: "09:30",
    venueName: "The Ceremony Lawn",
    motif: "wedding-rings",
  },
  {
    id: "reception",
    title: "Reception",
    description: "An evening with our loved ones",
    date: "22",
    time: "18:30",
    venueName: "The Grand Ballroom",
    motif: "reception",
  },
] as const;

export const entreNousDraftDefaults: InvitationDraft = {
  timeZone: "Asia/Kolkata",
  events: sampleEvents.map(({ id, title, motif }) => ({ id, title, motif })),
};

export const entreNousSample: Invitation = {
  couple: { partnerOne: "Arjun", partnerTwo: "Radha" },
  timeZone: "Asia/Kolkata",
  entreNous: {
    story:
      "A chance meeting,\na few long conversations,\nand somewhere in between,\na story of us began.",
  },
  events: sampleEvents.map(
    ({ id, title, description, date, time, motif, venueName }) => ({
      id,
      title,
      description,
      motif,
      startsAt: "2027-02-" + date + "T" + time + ":00+05:30",
      venue: { name: venueName, city: "Kochi", address: "Kochi, Kerala" },
    }),
  ),
  rsvp: { enabled: true },
};

export const entreNousListing = {
  templateId: NAYANAKAVYA_ID,
  name: NAYANAKAVYA_NAME,
  description:
    "A cinematic invitation in warm plaster and bougainvillea, with a photographic cover, your story, a wedding programme and a gallery.",
  paletteLabel: "Warm plaster, espresso & bougainvillea",
  demoUrl: "/demo/nayanakavya",
  demoLabel: "Open Invitation",
  personalizeUrl: "/demo/nayanakavya?personalize=1#preview-editor",
  preview: {
    src: "/templates/entre-nous/mobile-hero.webp",
    alt: "Nayanakavya’s mobile cover with Arjun and Radha’s eye portraits",
    width: 430,
    height: 760,
  },
  features: [
    [
      "Photographic cover",
      "Two close-up portraits meet beneath a handwritten ampersand.",
    ],
    [
      "Wedding programme",
      "Give every celebration its own date, venue and directions link.",
    ],
    [
      "Personal gallery",
      "Frame your favourite photographs in a paper album guests can open.",
    ],
  ],
  availability: "demo-available",
} satisfies StorefrontTemplate;
