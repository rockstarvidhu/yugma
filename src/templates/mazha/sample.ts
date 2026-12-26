import { invitationSchema } from "@/lib/invitation-schema";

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
  welcomeNote: "Come share a meal, a laugh and the start of our life together.",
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

// One Picnu shoot, credited in public/all-of-us/photo-credits.txt.
// Demo only. Do not add these to the saved invitation.
export const mazhaSamplePhotos = [
  {
    src: "/all-of-us/0.webp",
    alt: "The couple facing one another on a misty hillside",
  },
  { src: "/all-of-us/4.webp", alt: "Sharing a lotus among the flowers" },
  { src: "/all-of-us/12.webp", alt: "A quiet moment on the grass" },
  { src: "/all-of-us/10.webp", alt: "A kiss among pink lotuses" },
  { src: "/all-of-us/16.webp", alt: "The couple surrounded by lotus leaves" },
  { src: "/all-of-us/14.webp", alt: "Walking together through the mist" },
];
