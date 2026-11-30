import { demoCoverPhotoUrl } from "@/lib/cover-photo";
import { invitationSchema } from "@/lib/invitation-schema";

export const scribbledSample = invitationSchema.parse({
  couple: { partnerOne: "Aarav", partnerTwo: "Meera" },
  timeZone: "Asia/Kolkata",
  welcomeNote: "It started with a conversation...",
  closingNote: "We can’t wait to celebrate with you ♡",
  coverImage: {
    src: demoCoverPhotoUrl,
    alt: "Illustrative stock photograph of a couple in wedding attire in a garden",
    focalPosition: { x: 0.5, y: 0.4 },
  },
  scribbled: {
    heroMode: "illustration",
    annotation: "a little story scribbled with love...",
    announcement: "Are getting married",
    city: "Kochi",
    storyEnding: "...and somewhere along the way, we just knew this was it.",
    memoriesNote: "A few of our favourite moments...",
    dateOnlyEventIds: ["mehendi", "sangeet", "wedding"],
  },
  // Midnight anchors a local calendar date. The sample deliberately specifies no time or venue.
  events: [
    {
      id: "mehendi",
      title: "Mehendi",
      motif: "mehendi",
      startsAt: "2027-04-24T00:00:00+05:30",
    },
    {
      id: "sangeet",
      title: "Sangeet",
      motif: "sangeet",
      startsAt: "2027-04-25T00:00:00+05:30",
    },
    {
      id: "wedding",
      title: "Wedding",
      motif: "wedding-rings",
      startsAt: "2027-04-26T00:00:00+05:30",
    },
  ].map((event) => ({ ...event, venue: { name: "Kochi", address: "Kochi" } })),
});
