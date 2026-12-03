import type { StorefrontTemplate } from "../storefront-listing";
import { TERRACE_NAME, THE_TERRACE_ID } from "./content";

export const terraceListing: StorefrontTemplate = {
  templateId: THE_TERRACE_ID,
  name: TERRACE_NAME,
  description:
    "An ivory and olive save-the-date with a full-screen cover, a live countdown, and music. Share your wedding details, story, and photo album.",
  paletteLabel: "Ivory, olive & warm stone",
  demoUrl: "/demo/the-terrace",
  demoLabel: "Open Invitation",
  personalizeUrl: "/demo/the-terrace?personalize=1#preview-editor",
  preview: {
    src: "/templates/the-terrace/olive-letter-save-the-date.webp",
    alt: "Anna and Joel’s Save the Date cover with a Kerala garden portrait and wedding countdown",
    width: 960,
    height: 1440,
  },
  features: [
    [
      "Personalized photographic cover",
      "Choose a cover photo and fonts, and add your names and wedding date.",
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
