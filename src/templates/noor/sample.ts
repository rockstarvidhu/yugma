import { invitationSchema } from "@/lib/invitation-schema";
import { noorDraftDefaults } from "./content";
import { scribbledSamplePhotos } from "@/templates/scribbled-with-love/sample";

// These existing AI-generated sample photographs are explicitly supplied only to the local preview.
export const noorDemoPhotos = [
  scribbledSamplePhotos.galleryPortrait,
  scribbledSamplePhotos.gallerySunset,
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
