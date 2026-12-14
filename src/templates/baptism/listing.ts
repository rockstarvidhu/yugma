import type { StorefrontTemplate } from "../storefront-listing";
import { BAPTISM_ASSETS, BAPTISM_ID, BAPTISM_NAME } from "./content";

export const baptismListing: StorefrontTemplate = {
  templateId: BAPTISM_ID,
  name: BAPTISM_NAME,
  description:
    "A baptism keepsake with turning pages, family portraits and a live countdown.",
  features: [
    ["Photo book", "Baby portrait and family album"],
    ["Ceremony", "Countdown and directions"],
  ],
  paletteLabel: "Ivory linen and antique gold",
  demoUrl: "/demo/baptism",
  personalizeUrl: "/demo/baptism?personalize=1#preview-editor",
  preview: {
    src: BAPTISM_ASSETS + "/storefront-cover.webp",
    alt: "Heaven's Petal opening cover with ivory lilies and gold lettering",
    width: 950,
    height: 1155,
  },
  availability: "demo-available",
  price: { currency: "INR", billing: "one-time" },
};
