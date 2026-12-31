import type { StorefrontTemplate } from "../storefront-listing";
import type { InvitationDraft, Invitation } from "@/lib/invitation-schema";

export const issueListing = {
  templateId: "wedding-issue",
  name: "The Wedding Issue",
  description:
    "A magazine cover starring the two of you, a photo essay and a celebration on every page.",
  paletteLabel: "Ivory, ink and champagne",
  demoUrl: "/demo/wedding-issue",
  personalizeUrl: "/demo/wedding-issue/personalise#preview-editor",
  preview: {
    src: "/wedding-issue/cover.webp",
    alt: "A couple beside a vintage Mercedes",
    width: 1150,
    height: 1725,
  },
  features: [
    ["Cover story", "Turn your portrait and names into a magazine cover."],
    ["Photo essay", "Share up to 20 photographs, including the cover."],
    [
      "Celebrations",
      "Edit up to five ceremonies with times, dress codes and directions.",
    ],
  ],
  availability: "demo-available",
  price: { currency: "INR", billing: "one-time" },
} satisfies StorefrontTemplate;

export const issueDefaults = {
  showVenueImage: false,
  timeZone: "Asia/Kolkata",
  events: [
    { id: "mehendi", title: "Mehendi", motif: "mehendi" },
    { id: "eve", title: "Sangeet", motif: "sangeet" },
    { id: "wedding", title: "Wedding", motif: "wedding-rings" },
  ],
} satisfies InvitationDraft;

export const issueDemo: Invitation = {
  couple: { partnerOne: "Zoya", partnerTwo: "Kabir" },
  timeZone: issueDefaults.timeZone,
  welcomeNote:
    "Our favourite photograph was taken from the back seat of a car. Neither of us knew the camera was there.\nOn the sixth of February, we’d love to have you in the picture, too.\nTogether with our families, we invite you to our wedding in Jaipur.",
  rsvp: { enabled: true },
  events: issueDefaults.events.map((event, i) => ({
    ...event,
    startsAt: "2027-02-" + ["05T12", "05T19", "06T16"][i] + ":00:00+05:30",
    location: ["The Mughal Garden", "The Oriental Terrace", "The Palace Lawns"][
      i
    ],
    dressCode: ["Bright linens", "Jewels & evening wear", "Indian formal"][i],
    venue: {
      name: "Rambagh Palace",
      city: "Jaipur",
      address: "Bhawani Singh Road, Jaipur, Rajasthan 302005",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Rambagh+Palace+Jaipur+Rajasthan",
    },
  })),
};
type Ceremony = Invitation["events"][number];
export function layoutFor(event: Ceremony, main: Ceremony) {
  return event.id === main.id
    ? "feature"
    : event.motif === "sangeet" || event.motif === "reception"
      ? "night"
      : "lead";
}
