import type { StorefrontTemplate } from "../storefront-listing";
import type { Invitation, InvitationDraft } from "@/lib/invitation-schema";

export const gazetteListing = {
  templateId: "wedding-gazette",
  name: "The Wedding Gazette",
  paletteLabel: "White newsprint, black ink and crimson",
  description:
    "Your wedding makes the front page, with a love story, a photo spread and a tear-off reply card.",
  demoUrl: "/demo/wedding-gazette",
  personalizeUrl: "/demo/wedding-gazette/personalise#preview-editor",
  preview: {
    src: "/all-of-us/9.webp",
    width: 1050,
    height: 700,
    alt: "A couple laughing among water lilies",
  },
  features: [
    ["Front page", "Your names, wedding date and cover photograph."],
    [
      "In pictures",
      "Your story and up to seven photographs in a newspaper photo spread.",
    ],
    [
      "The weekend",
      "Editable celebrations, map links, countdown and guest replies.",
    ],
  ],
  availability: "demo-available",
  price: { currency: "INR", billing: "one-time" },
} satisfies StorefrontTemplate;

export const gazetteDefaults = {
  timeZone: "Asia/Kolkata",
  events: [
    { id: "mehendi", title: "Mehendi", motif: "mehendi" },
    { id: "sangeet", title: "Sangeet", motif: "sangeet" },
    { id: "wedding", title: "Wedding", motif: "wedding-rings" },
  ],
} satisfies InvitationDraft;
export const gazetteDemo: Invitation = {
  timeZone: gazetteDefaults.timeZone,
  couple: { partnerOne: "Maya", partnerTwo: "Dev" },
  weddingStory: {
    partnerOne: "D/o Latha & Rajan\nRose Villa, Fort Kochi",
    partnerTwo: "S/o Meera & Anand\nNandanam, Aluva",
  },
  welcomeNote:
    "It began with a cup of coffee\nOn a wet afternoon in Kochi, Maya and Dev were both waiting for the only free table at a café by the jetty. They agreed to share it until the rain stopped. By the time the waiter came to stack the chairs, the sun had been out for hours.\n“We missed the last ferry home.”",
  closingNote: "With love,",
  rsvp: { enabled: true },
  events: gazetteDefaults.events.map((e, i) => ({
    ...e,
    startsAt: "2027-01-" + ["24T11", "24T19", "25T06"][i] + ":00:00+05:30",
    location: ["The Courtyard", "The Garden", "The Pavilion"][i],
    venue: {
      name: "Bolgatty Palace",
      city: "Kochi",
      address: "Bolgatty Island, Kochi, Kerala",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Bolgatty+Palace+Kochi",
    },
  })),
};
export const gazettePhotos = [9, 12, 16, 10, 14, 4, 0].map((id, i) => ({
  src: "/all-of-us/" + id + ".webp",
  alt: [
    "The happy couple among water lilies",
    "Together on a hillside",
    "Across the lake",
    "A kiss among the lotus blossoms",
    "Hand in hand",
    "In bloom",
    "Up in the clouds",
  ][i],
}));
