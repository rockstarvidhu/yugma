import { VAATHIL_ID, vaathilInvitationSchema } from "@/lib/invitation-schema";
import type { StorefrontTemplate } from "../storefront-listing";

export const vaathilTitle = "Housewarming Celebration";
export const vaathilDraftDefaults = {
  vaathil: {},
  timeZone: "Asia/Kolkata",
  events: [{ id: "housewarming" }],
};

export const vaathilSample = vaathilInvitationSchema.parse({
  vaathil: {},
  hosts: ["Meera and Dev"],
  timeZone: "Asia/Kolkata",
  welcomeNote:
    "With grateful hearts and open doors, we invite you to spend an afternoon with us as we settle into our new home.",
  closingNote: "A new home feels like home when it is shared with you.",
  events: [
    {
      id: "housewarming",
      startsAt: "2027-02-07T12:00:00+05:30",
      venue: { name: "The Courtyard House", address: "Kochi, Kerala" },
    },
  ],
  rsvp: { enabled: true },
});

export const vaathilListing: StorefrontTemplate = {
  templateId: VAATHIL_ID,
  name: "Vaathil (വാതിൽ)",
  description:
    "A photographic housewarming invitation with warm ivory paper and room for a personal note.",
  features: [
    ["Your home", "Choose and frame your own cover photograph."],
    ["Open doors", "Share the time, directions and guest response options."],
  ],
  paletteLabel: "Warm ivory, olive and terracotta",
  demoUrl: "/demo/vaathil",
  preview: {
    src: "/templates/vaathil/storefront-cover.svg",
    alt: "Vaathil housewarming title on an ivory and olive card",
    width: 720,
    height: 900,
    unoptimized: true,
  },
  availability: "demo-available",
  price: { currency: "INR", billing: "one-time" },
};
