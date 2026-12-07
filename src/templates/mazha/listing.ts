import type { StorefrontTemplate } from "../storefront-listing";
import { MAZHA_ID, MAZHA_NAME } from "./content";

export const mazhaListing: StorefrontTemplate = {
  templateId: MAZHA_ID,
  name: MAZHA_NAME,
  description:
    "A Kerala monsoon wedding invitation with an interactive charcoal umbrella, a Malayalam title and illustrated backwaters. Scroll through the ceremonies, venue, photo gallery, countdown and RSVP rehearsal.",
  paletteLabel: "Monsoon green, charcoal & textured ivory",
  demoUrl: "/demo/mazha",
  demoLabel: "Open Invitation",
  preview: {
    src: "/templates/mazha/revealed-hero.webp",
    alt: "The Malayalam title മഴ above a couple overlooking the Kerala backwaters beneath an umbrella",
    width: 720,
    height: 1227,
  },
  features: [
    [
      "Umbrella opening",
      "Open the umbrella to reveal the Malayalam title and animated monsoon landscape.",
    ],
    [
      "Illustrated festivities",
      "Browse ceremonies with their own times, venues and directions.",
    ],
    [
      "Guest details",
      "Browse the sample photo gallery, add the wedding to your calendar and try RSVP rehearsal.",
    ],
  ],
  availability: "demo-available",
};
