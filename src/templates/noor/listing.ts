import type { StorefrontTemplate } from "../storefront-listing";

export const noorListing: StorefrontTemplate = {
  templateId: "noor",
  name: "Noor (نُور)",
  description:
    "Luminous glass, Arabic typography and a celebration told through nine scenes.",
  paletteLabel: "Espresso, emerald and champagne",
  features: [
    [
      "Arabic and English",
      "Edit both sets of names and the invitation text in Studio when draft creation is available.",
    ],
    [
      "Wedding celebrations",
      "Bring ceremonies, photographs and venue details together.",
    ],
    [
      "Living light",
      "See the optical transitions and the glass forms converge in the farewell.",
    ],
  ],
  demoUrl: "/demo/noor",
  personalizeUrl: "/demo/noor/personalise#preview-editor",
  preview: {
    src: "/templates/noor/storefront-cover.webp",
    alt: "Noor in Arabic and English beneath the Arabic invocation, framed in gold and luminous glass",
    width: 1086,
    height: 1448,
    unoptimized: true,
  },
  availability: "demo-available",
  price: { currency: "INR", billing: "one-time" },
};
