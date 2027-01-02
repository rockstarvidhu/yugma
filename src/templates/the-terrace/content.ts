import type { Invitation, InvitationDraft } from "@/lib/invitation-schema";
import type { CoverPhotoSource } from "@/lib/cover-photo";

export const THE_TERRACE_ID = "the-terrace";
export const TERRACE_NAME = "The Olive Letter";
export const terraceEnvelope = {
  laptopSrc: "/templates/the-terrace/opening-laptop.mp4",
  laptopMedia: "(min-width: 960px) and (min-aspect-ratio: 1/1)",
  src: "/templates/the-terrace/opening.mp4",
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
  terrace: { attire: { enabled: false } },
  events: [
    {
      id: "wedding-ceremony",
      title: "Wedding Ceremony",
      motif: "wedding-rings",
    },
    { id: "wedding-reception", title: "Wedding Reception", motif: "reception" },
  ],
};

// Demo series: https://wevaphotography.com/gallery/pre-wedding-photoshoot-in-kochi/
export const terraceCover: CoverPhotoSource = {
  src: "/templates/the-terrace/waterfront.jpg",
  alt: "A couple in white beside the water at the marina",
};
export const terraceStoryPhoto = {
  src: "/templates/the-terrace/deck.jpg",
  alt: "A close portrait of the couple in sunglasses",
  focalPosition: { x: 0.5, y: 0.06 },
};
export const terraceDemoFamily = {
  partnerOne: "D/o Mary & Thomas Varghese\nRose Cottage, Fort Kochi",
  partnerTwo: "S/o Teresa & Joseph Mathew\nOlive House, Ernakulam",
};

export const defaultAttire = {
  enabled: true,
  note: "Dress for an evening by the water. If you’d like to dress in our wedding palette, take inspiration from these shades.",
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
    src: "/templates/the-terrace/sail.jpg",
    alt: "The couple embracing beside the sail",
  },
  gallerySunset: {
    src: "/templates/the-terrace/helm.jpg",
    alt: "The couple in white sailor caps at the helm",
  },
  galleryHands: {
    src: "/templates/the-terrace/marina.jpg",
    alt: "Together at the wheel overlooking the marina",
  },
} satisfies Record<(typeof TERRACE_GALLERY_SLOTS)[number], CoverPhotoSource>;

export function createTerraceDemo(now = Date.now()): Invitation {
  // Show a consistent 4 pm ceremony three weeks from today in India.
  const minute = 60_000;
  const local = new Date(now + 330 * minute);
  const wedding = Date.UTC(
    local.getUTCFullYear(),
    local.getUTCMonth(),
    local.getUTCDate() + 21,
    10,
    30,
  );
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
        venue: {
          name: "Santa Cruz Basilica",
          city: "Kochi",
          address: "Bastian Street, Fort Kochi, Kerala",
        },
      },
      {
        id: "terrace-reception",
        title: "Wedding Reception",
        motif: "reception",
        startsAt: new Date(wedding + 150 * minute).toISOString(),
        venue: {
          name: "Grand Hyatt Kochi Bolgatty",
          city: "Kochi",
          address: "Bolgatty Island, Kochi, Kerala",
        },
      },
    ],
    welcomeNote:
      "With grateful hearts, we invite you to witness our vows before God and celebrate our marriage.",
    closingNote: "Your prayers and your presence would mean the world to us.",
  };
}
