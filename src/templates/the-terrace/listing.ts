import type { StorefrontTemplate } from "../storefront-listing";
import { TERRACE_NAME, THE_TERRACE_ID } from "./content";

export const terraceListing: StorefrontTemplate = {
  templateId: THE_TERRACE_ID,
  name: TERRACE_NAME,
  description:
    "A Christian wedding invitation in olive and ivory. Open a wax-sealed letter to reveal the wedding date, family introductions, ceremony and reception.",
  paletteLabel: "Ivory, olive & warm stone",
  demoUrl: "/demo/the-terrace",
  demoLabel: "Open Invitation",
  personalizeUrl: "/demo/the-terrace?personalize=1#preview-editor",
  preview: {
    src: "/templates/the-terrace/olive-letter-save-the-date.webp",
    alt: "Save the Date above a couple beside the water at the marina",
    width: 960,
    height: 1440,
  },
  features: [
    [
      "Personalized photographic cover",
      "Choose a cover photo and fonts, and add your wedding date with a live countdown.",
    ],
    [
      "Custom wedding events",
      "Add events with their own dates, times, venues, and Google Maps links.",
    ],
    [
      "Dress to Celebrate",
      "Share an optional attire palette with five customizable color swatches.",
    ],
  ],
  availability: "demo-available",
};
