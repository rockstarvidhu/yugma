import type { StorefrontTemplate } from "../storefront-listing";

export const scribbledListing: StorefrontTemplate = {
  templateId: "scribbled-with-love",
  name: "Scribbled With Love",
  description:
    "An illustrated opening, handwritten notes and a scrapbook of your story and wedding celebrations.",
  features: [
    [
      "Illustrated cover",
      "Open with a hand-drawn couple or choose your own photo.",
    ],
    [
      "Wedding ceremonies",
      "Put the dates, times and venues for each celebration in one place.",
    ],
    ["Guest directions", "Share addresses and directions for each venue."],
  ],
  paletteLabel: "Warm ivory & dusty rose",
  demoUrl: "/demo/scribbled-with-love",
  personalizeUrl: "/demo/scribbled-with-love?personalize=1#preview-editor",
  preview: {
    src: "/images/storefront/scribbled-with-love-preview.webp",
    alt: "Illustrated Scribbled With Love invitation for the fictional wedding of Aarav and Meera",
    width: 390,
    height: 718,
  },
  availability: "demo-available",
};
