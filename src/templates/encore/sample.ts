import { eventMotifs, invitationSchema } from "@/lib/invitation-schema";
import type { StorefrontTemplate } from "../storefront-listing";

export const kalyaniListing = {
  templateId: "kalyani",
  name: "Kalyani",
  description:
    "An illustrated wedding invitation framed by velvet curtains, jasmine and a painted arch.",
  paletteLabel: "Burgundy, antique gold and ivory",
  demoUrl: "/demo/kalyani",
  personalizeUrl: "/demo/kalyani?personalize=1#preview-editor",
  preview: {
    src: "/invitations/encore/arch.webp",
    alt: "Painted ivory arch framed by burgundy velvet curtains and doves",
    width: 720,
    height: 1280,
  },
  features: [
    [
      "The opening",
      "A cinematic curtain reveal with music and elegant typography.",
    ],
    [
      "Your celebrations",
      "Add and arrange up to five wedding events with individual illustrations.",
    ],
    ["Your memories", "Personal photographs and a guest RSVP rehearsal."],
  ],
  availability: "demo-available",
  price: { currency: "INR", billing: "one-time" },
} satisfies StorefrontTemplate;

type EventMotif = (typeof eventMotifs)[number];
export const encoreIllustrations: Record<
  Exclude<EventMotif, "none">,
  string
> = {
  haldi: "/invitations/mazha/haldi.webp",
  mehendi: "/invitations/mazha/mehendi.webp",
  sangeet: "/invitations/scribbled-with-love/v3/events/sangeet.png",
  "wedding-rings": "/invitations/mazha/wedding-nilavilakku-kasavu.webp",
  reception: "/invitations/mazha/reception-lanterns.webp",
  engagement: "/invitations/scribbled-with-love/v3/events/engagement.png",
  "wedding-bells":
    "/invitations/scribbled-with-love/v3/events/wedding-bells.png",
  "ceremony-arch":
    "/invitations/scribbled-with-love/v3/events/ceremony-arch.png",
  "welcome-dinner":
    "/invitations/scribbled-with-love/v3/events/welcome-dinner.png",
  celebration: "/invitations/scribbled-with-love/v3/events/celebration.png",
};

export const encoreSample = invitationSchema.parse({
  couple: { partnerOne: "Arjun", partnerTwo: "Meera" },
  timeZone: "Asia/Kolkata",
  welcomeNote:
    "We met in the queue for the last ferry to Fort Kochi. We missed the boat, shared a plate of pazham pori and stayed until the chairs were stacked around us.",
  closingNote: "Come celebrate with us",
  scribbled: {
    heroMode: "illustration",
    city: "Kochi",
    storyEnding:
      "Eight summers later, we are going back to the backwaters. This time, we saved you a seat.",
    memoriesNote: "A few moments from the years in between.",
  },
  rsvp: { enabled: true },
  events: [
    {
      id: "welcome",
      motif: "mehendi",
      title: "Mehendi",
      startsAt: "2027-01-11T18:30:00+05:30",
      venue: { name: "The Courtyard", address: "Fort Kochi, Kerala" },
    },
    {
      id: "wedding",
      title: "Muhurtham",
      motif: "wedding-rings",
      startsAt: "2027-01-12T01:00:00+05:30",
      venue: {
        name: "Lotus Mandapam",
        city: "Ernakulam",
        address: "Marine Drive, Ernakulam, Kerala",
      },
    },
    {
      id: "reception",
      title: "Reception",
      motif: "reception",
      startsAt: "2027-01-12T18:00:00+05:30",
      venue: {
        name: "The Waterfront",
        address: "Bolgatty Island, Kochi, Kerala",
      },
      description: "Dinner and dancing under the stars.",
    },
  ],
});

export const encoreDemoFamily = {
  partnerOne: "S/o Lakshmi & Rajan Nair\nPadma House, Ernakulam",
  partnerTwo: "D/o Anitha & Ravi Menon\nMadhavam, Fort Kochi",
};

function picture(file: string, alt: string, y = 0.5) {
  return {
    src: "/invitations/encore/" + file,
    alt,
    focalPosition: { x: 0.5, y },
  };
}
export const encorePhotos = {
  childhoodOne: picture("child-1.webp", "Arjun as a little boy"),
  childhoodTwo: picture("child-0.webp", "Meera as a little girl"),
  cover: picture(
    "courtyard.jpg",
    "Arjun and Meera smiling together in Fort Kochi",
    0.51,
  ),
  storyPortrait: picture(
    "old-town.jpg",
    "Walking together past the red facades of Fort Kochi",
    0.66,
  ),
  storyDetail: picture("shore.jpg", "Hand in hand on the beach"),
  galleryPortrait: picture("dusk.jpg", "A silhouette against the evening sky"),
  gallerySunset: picture("running.jpg", "Running together along the shoreline"),
  galleryHands: picture("hands.jpg", "Holding hands at sunset"),
};
