import {
  venueAddress,
  venueDirections,
  supportedMapLink,
} from "@/lib/venue-directions";
import { heroDetails } from "../ceremony";
import { LongWayFrame } from "./LongWayFrame";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import type { InvitationTemplateProps } from "../types";
import type { StorefrontTemplate } from "../storefront-listing";

export const longWayListing = {
  templateId: "the-long-way",
  name: "The Long Way",
  description:
    "A red convertible, a painted Goan sunset and a wedding by the sea.",
  features: [
    ["The drive", "Scroll along the coast in a vintage convertible."],
    [
      "Celebrations",
      "Personalised plates, illustrated ceremonies and a calendar for the weekend.",
    ],
    ["The destination", "Directions and a postcard reply preview."],
  ],
  paletteLabel: "Cherry red, parchment and midnight teal",
  demoUrl: "/demo/the-long-way",
  personalizeUrl: "/demo/the-long-way?personalize=1#preview-editor",
  preview: {
    src: "/the-long-way/web/nina-jai-card.webp",
    alt: "Nina & Jai driving a cherry-red convertible along the Goan coast at sunset",
    width: 900,
    height: 990,
  },
  availability: "demo-available",
  price: { currency: "INR", billing: "one-time" },
} satisfies StorefrontTemplate;

export function LongWay({
  invitation,
  embedded,
  gestureSoundtrack,
  privateDraftId,
  publishedCover,
  publishedGallery,
}: Partial<
  Pick<
    InvitationTemplateProps,
    | "embedded"
    | "gestureSoundtrack"
    | "invitation"
    | "privateDraftId"
    | "publishedCover"
    | "publishedGallery"
  >
>) {
  const asset = privatePhotoId(invitation?.coverImage?.src);
  const photo =
    publishedCover ??
    (privateDraftId && asset && invitation?.coverImage
      ? { ...invitation.coverImage, src: draftMediaPath(privateDraftId, asset) }
      : undefined);
  const album =
    publishedGallery ??
    invitation?.gallery?.flatMap((image) => {
      const id = privatePhotoId(image.src);
      return id && privateDraftId
        ? [{ ...image, src: draftMediaPath(privateDraftId, id) }]
        : [];
    }) ??
    [];
  const hero = invitation && heroDetails("the-long-way", invitation);
  const main = hero?.event;
  const programme =
    invitation && main
      ? {
          names: [invitation.couple.partnerOne, invitation.couple.partnerTwo],
          zone: invitation.timeZone,
          date: main.startsAt,
          heroPlace: hero?.place,
          weddingStory: invitation.weddingStory,
          primary: main.id,
          venue: {
            name: main.venue.name,
            address: main.venue.address,
            copyAddress: venueAddress(main.venue),
            map: venueDirections({
              ...main.venue,
              mapsUrl: supportedMapLink(main.venue.mapsUrl),
            }).link,
            arrivalNote: main.venue.arrivalNote,
          },
          events: invitation.events.map((e) => ({
            name: e.title,
            icon: e.title.toLowerCase(),
            start: e.startsAt,
            end: e.endsAt,
            place: e.venue.name,
            address: e.venue.address,
            map: venueDirections({
              ...e.venue,
              mapsUrl: supportedMapLink(e.venue.mapsUrl),
            }).link,
            arrivalNote: e.venue.arrivalNote,
            id: e.id,
            dress: e.dressCode,
            description: e.description,
          })),
        }
      : undefined;
  if (invitation && !programme)
    return <p role="status">Add a celebration to preview this invitation.</p>;
  return (
    <LongWayFrame
      embedded={embedded}
      music={invitation?.music?.enabled !== false}
      soundtrack={gestureSoundtrack}
      key={JSON.stringify(programme)}
      programme={JSON.stringify(programme)}
      photos={[...(photo ? [photo] : []), ...album.slice(0, 2)]}
    />
  );
}
