import type { StorefrontTemplate } from "../storefront-listing";
import type { InvitationDraft, Invitation } from "@/lib/invitation-schema";

export const sheetListing = {
  templateId: "contact-sheet",
  name: "In Every Frame",
  description:
    "A swipeable roll of 35mm film, vintage paper and your initials made of photographs.",
  paletteLabel: "Ivory, olive and vermilion",
  demoUrl: "/demo/contact-sheet",
  personalizeUrl: "/demo/contact-sheet/personalise#preview-editor",
  preview: {
    src: "/contact-sheet/4.webp",
    alt: "A couple in ivory under a tree",
    width: 1150,
    height: 1533,
  },
  features: [
    [
      "Filmstrip",
      "Swipe through up to 20 photographs and scroll into your favourite frame.",
    ],
    [
      "Celebrations",
      "Personalise up to five ceremonies, their venues and dress codes.",
    ],
    [
      "Photo monogram",
      "Close with your initials in photographs and an optional RSVP.",
    ],
  ],
  availability: "demo-available",
  price: { currency: "INR", billing: "one-time" },
} satisfies StorefrontTemplate;

export const sheetDefaults = {
  timeZone: "Asia/Kolkata",
  events: [
    { id: "mehendi", title: "Mehendi", motif: "mehendi" },
    { id: "eve", title: "Sangeet", motif: "sangeet" },
    { id: "wedding", title: "Wedding", motif: "wedding-rings" },
  ],
} satisfies InvitationDraft;

export const sheetDemo: Invitation = {
  couple: { partnerOne: "Ira", partnerTwo: "Dhruv" },
  timeZone: sheetDefaults.timeZone,
  welcomeNote:
    "At a friend’s wedding, we were the last two people left in the photo booth. We still have that strip of four pictures.",
  rsvp: { enabled: true },
  events: sheetDefaults.events.map((event, i) => ({
    ...event,
    startsAt: "2027-03-" + ["20T12", "20T19", "21T16"][i] + ":00:00+05:30",
    location: ["The courtyard", "The palace lawn", "The royal terrace"][i],
    dressCode: ["Bright colours", "Cocktail attire", "Indian formal"][i],
    venue: {
      name: "Samode Palace",
      city: "Samode, Jaipur",
      address: "Samode, near Jaipur, Rajasthan, India",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Samode+Palace+Rajasthan",
    },
  })),
};
