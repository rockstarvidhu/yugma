import type { Invitation, InvitationDraft } from "@/lib/invitation-schema";
import type { CoverPhotoSource } from "@/lib/cover-photo";

export const THE_TERRACE_ID = "the-terrace";
export const TERRACE_NAME = "The Olive Letter";
export const terraceEnvelope = {
  src: "/templates/the-terrace/opening.mp4",
  wideSrc: "/templates/the-terrace/opening-wide.webm",
  wideMedia: "(min-aspect-ratio: 1/1)",
} as const;
export const terraceSoundtrack = {
  src: "/media/soundtracks/the-terrace-red-velvet.mp3",
  startOn: "open",
} as const;
export const TERRACE_GALLERY_SLOTS = [
  "galleryPortrait",
  "gallerySunset",
  "galleryHands",
] as const;
export const TERRACE_PHOTO_LABELS = {
  coverImage: "Cover photo",
  storyPortrait: "Story photo",
  galleryPortrait: "Gallery photo 1",
  gallerySunset: "Gallery photo 2",
  galleryHands: "Gallery photo 3",
} as const;
export const TERRACE_DRAFT_PHOTO_SLOTS = [
  "storyPortrait",
  ...TERRACE_GALLERY_SLOTS,
] as const;

export const terraceDraftDefaults: InvitationDraft = {
  events: [
    {
      id: "wedding-ceremony",
      title: "Wedding Ceremony",
      motif: "wedding-rings",
    },
    { id: "wedding-reception", title: "Wedding Reception", motif: "reception" },
  ],
};

export const terraceCover: CoverPhotoSource = {
  src: "/templates/the-terrace/kochi-cover.webp",
  alt: "A couple in an ivory kasavu saree and an espresso suit looking at each other on a stone terrace in Kochi",
};
export const terraceWideCover = "/templates/the-terrace/kochi-cover-wide.webp";

export const defaultAttire = {
  enabled: true,
  note: "Dress for an evening in the garden. If you’d like to dress in our wedding palette, take inspiration from these shades.",
  palette: [
    { name: "Champagne", color: "#d5c3a7" },
    { name: "Stone", color: "#a89d91" },
    { name: "Sage", color: "#83866b" },
    { name: "Olive", color: "#4f5340" },
    { name: "Espresso", color: "#3d312c" },
  ],
};

export const terraceGallery = {
  galleryPortrait: {
    src: "/templates/the-terrace/kochi-laughter.webp",
    alt: "Anna and Joel laughing together on the stone terrace",
    focalPosition: { x: 0.5, y: 0.38 },
  },
  gallerySunset: {
    src: "/templates/the-terrace/kochi-walk.webp",
    alt: "Anna and Joel walking along the garden terrace in Kochi",
    focalPosition: { x: 0.5, y: 0.25 },
  },
  galleryHands: {
    src: "/templates/the-terrace/kochi-portrait.webp",
    alt: "Anna and Joel smiling with their foreheads touching",
    focalPosition: { x: 0.5, y: 0.4 },
  },
} satisfies Record<(typeof TERRACE_GALLERY_SLOTS)[number], CoverPhotoSource>;

export function createTerraceDemo(now = Date.now()): Invitation {
  const minute = 60_000;
  const wedding = (Math.floor(now / minute) + 21 * 1440 + 5 * 60 + 24) * minute;
  return {
    couple: { partnerOne: "Anna", partnerTwo: "Joel" },
    timeZone: "Asia/Kolkata",
    terrace: {
      story:
        "We met at a friend’s dinner and kept talking long after the table had been cleared. A second coffee turned into a Sunday ritual, and somewhere between long walks and missed trains, we started making plans together.\n\nWe’re making the next one with all of you.",
      attire: defaultAttire,
    },
    events: [
      {
        id: "terrace-wedding",
        title: "Wedding Ceremony",
        motif: "wedding-rings",
        startsAt: new Date(wedding).toISOString(),
        description: "Join us in the garden as we exchange our vows.",
        venue: {
          name: "The Courtyard",
          city: "Kochi",
          address: "Bolgatty Palace, Kochi, Kerala",
        },
      },
      {
        id: "terrace-reception",
        title: "Wedding Reception",
        motif: "reception",
        startsAt: new Date(wedding + 150 * minute).toISOString(),
        description: "Dinner, toasts, and a night on the dance floor.",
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
