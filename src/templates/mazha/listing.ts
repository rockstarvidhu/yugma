import type { StorefrontTemplate } from "../storefront-listing";
import { MAZHA_ID, MAZHA_NAME } from "./content";

export const mazhaListing: StorefrontTemplate = {
  templateId: MAZHA_ID,
  name: MAZHA_NAME,
  description:
    "An illustrated Kerala wedding invitation that opens with a charcoal umbrella and unfolds into monsoon backwaters.",
  paletteLabel: "Monsoon green, charcoal & textured ivory",
  demoUrl: "/demo/mazha",
  demoLabel: "Open Invitation",
  preview: {
    src: "/invitations/mazha/monsoon-opening-background.webp",
    alt: "Mazha’s illustrated Kerala backwaters under a monsoon sky",
    width: 941,
    height: 1672,
  },
  features: [
    ["Umbrella opening", "Open the umbrella to reveal the invitation."],
    [
      "Illustrated festivities",
      "Browse ceremonies with their own times, venues and directions.",
    ],
    [
      "Guest details",
      "Explore the gallery, calendar download and RSVP rehearsal.",
    ],
  ],
  availability: "demo-available",
};
