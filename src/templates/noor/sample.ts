import { invitationSchema } from "@/lib/invitation-schema";
import { noorDraftDefaults } from "./content";
// Demo only. Photos by Hüsamettin Akgün, https://www.pexels.com/license/
// https://www.pexels.com/photo/muslim-bride-and-groom-7310724/
// https://www.pexels.com/photo/muslim-bride-and-groom-7310725/
export const noorDemoPhotos = [
  {
    src: "/templates/noor/couple-7310724.webp",
    alt: "Bride covering the groom’s eyes outdoors",
    focalPosition: { x: 0, y: 0, zoom: 1.12 },
  },
  {
    src: "/templates/noor/couple-7310725.webp",
    alt: "Newlyweds embracing outdoors",
    focalPosition: { x: 1, y: 0, zoom: 1.25 },
  },
];
const venue = {
  name: "The Courtyard",
  city: "Kochi",
  address: "Garden Lane · Kochi, Kerala",
};
export const noorSample = invitationSchema.parse({
  ...noorDraftDefaults,
  noor: {
    ...noorDraftDefaults.noor,
    partnerOneArabic: "زين",
    partnerTwoArabic: "عائشة",
    mainEventId: "nikah",
  },
  couple: { partnerOne: "Zayn", partnerTwo: "Aisha" },
  weddingStory: {
    partnerOne: "S/o Mr. Ibrahim & Mrs. Fathima",
    partnerTwo: "D/o Mr. Ahmed & Mrs. Zainab",
  },
  rsvp: { enabled: true },
  events: [
    {
      id: "mehendi",
      title: "Mehendi",
      arabicTitle: "الحناء",
      motif: "mehendi",
      startsAt: "2027-02-11T16:00:00+05:30",
      venue,
    },
    {
      id: "nikah",
      title: "Nikah",
      arabicTitle: "النكاح",
      motif: "wedding-rings",
      startsAt: "2027-02-14T10:30:00+05:30",
      venue,
    },
    {
      id: "walima",
      title: "Walima",
      arabicTitle: "الوليمة",
      motif: "reception",
      startsAt: "2027-02-14T19:30:00+05:30",
      venue,
    },
  ],
});
