import type { Invitation, InvitationDraft } from "@/lib/invitation-schema";
import type { StorefrontTemplate } from "../storefront-listing";

export const TEMPLE_ID = "temple-vows";
export const templeListing: StorefrontTemplate = {
  templateId: TEMPLE_ID,
  name: "Temple Vows",
  description:
    "An illustrated South Indian wedding invitation framed by peacocks, jasmine and brass lamps.",
  paletteLabel: "Vermilion, palm green & antique gold",
  demoUrl: "/demo/temple-vows",
  personalizeUrl: "/demo/temple-vows?personalize=1#preview-editor",
  preview: {
    src: "/templates/temple-vows/gateway.png",
    alt: "Peacock arch above a South Indian temple and lotus pond",
    width: 516,
    height: 1024,
  },
  features: [
    ["A temple opening", "The temple gateway draws back to reveal your names."],
    ["Your story", "Introduce each partner and tell the story of how you met."],
    [
      "Your ceremonies",
      "Choose the wedding date and build a programme for your guests.",
    ],
  ],
  availability: "demo-available",
};
const ceremonies = [
  { id: "vratham", title: "Vratham" },
  { id: "muhurtham", title: "Muhurtham" },
  { id: "sapadu", title: "Kalyana sapadu" },
];
export const templeDraftDefaults: InvitationDraft = {
  timeZone: "Asia/Kolkata",
  events: ceremonies,
  temple: { mainEventId: "muhurtham" },
};
export const templeSample: Invitation = {
  couple: { partnerOne: "Aravind", partnerTwo: "Meenakshi" },
  welcomeNote:
    "With the blessings of our families, we invite you to our wedding.",
  closingNote:
    "Come with your stories, your laughter and your blessings. There is a place at our table for you.",
  timeZone: "Asia/Kolkata",
  temple: {
    mainEventId: "muhurtham",
    partnerOneBio:
      "An architect who sketches temple courtyards and makes filter coffee for two.",
    partnerTwoBio:
      "A violinist who knows every jasmine seller on her walk home.",
    story:
      "We first met on the steps of a music hall in Chennai. The evening rain had started, the last bus had gone, and one small umbrella took us both home.\n\nSeven monsoons later, we are taking our next steps together.",
  },
  events: ceremonies.map((event, i) => ({
    ...event,
    startsAt: "2027-02-14T" + ["07:00", "09:30", "12:30"][i] + ":00+05:30",
    venue: {
      name: i === 2 ? "The Dining Courtyard" : "Sri Kamala Mandapam",
      address: "Temple Street, Kumbakonam",
    },
    description: [
      "Our families gather for the morning prayers.",
      "Join us beneath the mandapam as we exchange our vows.",
      "A banana-leaf feast with family and friends.",
    ][i],
  })),
};
export const mainCeremony = (invitation: Invitation) =>
  invitation.events.find(
    (event) => event.id === invitation.temple?.mainEventId,
  ) ?? invitation.events[0];
