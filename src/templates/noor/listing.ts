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
    src: "/templates/noor/zayn-aisha-card.webp",
    alt: "Zayn & Aisha in Arabic and English, framed by luminous gold glass",
    width: 900,
    height: 990,
  },
  availability: "demo-available",
  price: { currency: "INR", billing: "one-time" },
};
