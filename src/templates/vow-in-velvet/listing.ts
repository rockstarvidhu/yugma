import type { StorefrontTemplate } from "../storefront-listing";
import { VOW_IN_VELVET_ID } from "./content";

export const photoboothListing: StorefrontTemplate = {
  templateId: VOW_IN_VELVET_ID,
  name: "Vow in Velvet",
  description:
    "An antique brass photobooth prints the couple’s photographs, then opens into an invitation with ceremony and reception details, an album, and messages from loved ones.",
  paletteLabel: "Burgundy, brass & ivory",
  demoUrl: "/demo/vow-in-velvet",
  personalizeUrl: "/demo/vow-in-velvet?personalize=1#preview-editor",
  preview: {
    src: "/templates/vow-in-velvet/cover.webp",
    alt: "Vow in Velvet invitation with a brass photobooth, three monochrome portraits, and a wedding countdown",
    width: 338,
    height: 567,
    unoptimized: true,
  },
  features: [
    [
      "Animated photo strip",
      "Upload three photos to personalize the opening and album.",
    ],
    ["Wedding and reception", "Share dates, venues, and Google Maps links."],
    [
      "Closing wishes",
      "Share a short note from the couple and wishes from family.",
    ],
  ],
  availability: "demo-available",
};
