import type { StorefrontTemplate } from "../storefront-listing";
import { MAZHA_ID, MAZHA_NAME } from "./content";

export const mazhaListing: StorefrontTemplate = {
  templateId: MAZHA_ID,
  name: MAZHA_NAME,
  description:
    "A Kerala monsoon wedding invitation with an open umbrella, a Malayalam title and illustrated backwaters. Scroll through the ceremonies, venue, photo gallery, countdown and RSVP rehearsal.",
  paletteLabel: "Emerald, teal & warm ivory",
  demoUrl: "/demo/mazha",
  demoLabel: "Open Invitation",
  personalizeUrl: "/demo/mazha/personalise#preview-editor",
  preview: {
    src: "/invitations/mazha/river/catalogue.webp",
    alt: "A couple sharing a plum umbrella in a canoe on Kerala’s backwaters",
    width: 960,
    height: 960,
  },
  features: [
    [
      "Monsoon embrace",
      "Meet the couple beneath an umbrella in the rain over the backwaters.",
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
