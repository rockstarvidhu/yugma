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
  preview: {
    src: "/templates/noor/films/hero-mobile.webp",
    alt: "Golden light refracting through glass in the Noor invitation",
    width: 720,
    height: 1280,
  },
  availability: "demo-available",
  price: { currency: "INR", billing: "one-time" },
};
