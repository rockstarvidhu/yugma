import { invitationSchema } from "@/lib/invitation-schema";
import { scribbledSamplePhotos } from "@/templates/scribbled-with-love/sample";

const venue = {
  name: "River Retreat Hall",
  address: "Kottayam, Kerala 686001",
};

export const mazhaSample = invitationSchema.parse({
  couple: { partnerOne: "Anand", partnerTwo: "Meera" },
  timeZone: "Asia/Kolkata",
  mazha: {
    edition: "backwaters",
    blessing: "With the blessings of our families",
    mainEventId: "wedding",
  },
  welcomeNote:
    "Together with our families, we would be delighted to have you with us on our special day.",
  closingNote: "We can’t wait to celebrate with you.",
  rsvp: { enabled: true },
  events: [
    {
      id: "haldi",
      title: "Haldi",
      motif: "haldi",
      startsAt: "2027-06-20T10:00:00+05:30",
    },
    {
      id: "mehendi",
      title: "Mehendi",
      motif: "mehendi",
      startsAt: "2027-06-20T16:00:00+05:30",
    },
    {
      id: "wedding",
      title: "Wedding",
      motif: "wedding-rings",
      startsAt: "2027-06-21T09:30:00+05:30",
    },
    {
      id: "reception",
      title: "Reception",
      motif: "reception",
      startsAt: "2027-06-21T18:30:00+05:30",
    },
  ].map((event) => ({ ...event, venue })),
});

// The existing fictional demo photographs never enter the persisted invitation.
export const mazhaSamplePhotos = [
  scribbledSamplePhotos.galleryPortrait,
  scribbledSamplePhotos.gallerySunset,
  scribbledSamplePhotos.galleryHands,
];
