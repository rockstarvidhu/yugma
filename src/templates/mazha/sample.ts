import { invitationSchema } from "@/lib/invitation-schema";

const venue = {
  name: "River Retreat Hall",
  city: "Kottayam",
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

// The public invitation is a keepsake from the reel. The editor starts
// with a future wedding so couples can also preview the countdown.
export const mazhaKeepsake = invitationSchema.parse({
  couple: { partnerOne: "Leela", partnerTwo: "Ravi" },
  weddingStory: {
    partnerOne: "D/o Nair & Devi",
    partnerTwo: "S/o Krishnan & Lakshmi",
  },
  timeZone: "Asia/Kolkata",
  mazha: {
    edition: "backwaters",
    mainEventId: "wedding",
    houseNames: {
      partnerOne: "Mullassery House",
      partnerTwo: "Nandanam House",
    },
  },
  rsvp: { enabled: true },
  events: [
    {
      id: "haldi",
      title: "Haldi",
      motif: "haldi",
      startsAt: "1978-06-17T16:00:00+05:30",
    },
    {
      id: "wedding",
      title: "Wedding",
      motif: "wedding-rings",
      startsAt: "1978-06-18T10:00:00+05:30",
    },
    {
      id: "sadya",
      title: "Sadya",
      motif: "welcome-dinner",
      startsAt: "1978-06-18T12:00:00+05:30",
    },
  ].map((event) => ({
    ...event,
    venue: {
      name: "Kumarakom Lake Resort",
      city: "Kumarakom",
      address: "Vembanad Lake, Kerala",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Kumarakom+Lake+Resort+Kerala",
    },
  })),
});

// Picnu, Unsplash. Source links in public/all-of-us/photo-credits.txt.
export const mazhaSamplePhotos = [
  { src: "/all-of-us/9.webp", alt: "A couple laughing among the lotus leaves" },
  { src: "/all-of-us/4.webp", alt: "The couple holding pink lotuses" },
  { src: "/all-of-us/10.webp", alt: "A kiss behind a lotus flower" },
];
