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

// Demo only. Source links and credits in public/all-of-us/photo-credits.txt.
export const mazhaSamplePhotos = [
  {
    src: "/all-of-us/1.webp",
    alt: "Newlyweds embracing among their families in Guruvayur",
  },
  {
    src: "/all-of-us/8.webp",
    alt: "A couple walking hand in hand at their wedding in Angamaly",
  },
  {
    src: "/all-of-us/2.webp",
    alt: "Bride and groom in red and ivory beneath the trees",
  },
];
