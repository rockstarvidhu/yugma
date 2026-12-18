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
    src: "/the-long-way/web/long-way-cover.webp",
    alt: "A newlywed couple driving a cherry-red convertible along the Goan coast at sunset",
    width: 1065,
    height: 1000,
  },
  availability: "demo-available",
} satisfies StorefrontTemplate;

export function LongWay({
  invitation,
  personalize = false,
}: Partial<Pick<InvitationTemplateProps, "invitation">> & {
  personalize?: boolean;
}) {
  const main =
    invitation?.events.find((e) => /wedding|nikah|marriage/i.test(e.title)) ??
    invitation?.events[0];
  const programme =
    invitation && main
      ? {
          names: [invitation.couple.partnerOne, invitation.couple.partnerTwo],
          zone: invitation.timeZone,
          date: main.startsAt,
          venue: {
            name: main.venue.name,
            address: main.venue.address,
            map: main.venue.mapsUrl,
          },
          events: invitation.events.map((e) => ({
            name: e.title,
            icon: e.title.toLowerCase(),
            start: e.startsAt,
            end: e.endsAt,
            place: e.venue.name,
            address: e.venue.address,
            map: e.venue.mapsUrl,
            dress: e.dressCode,
            description: e.description,
          })),
        }
      : undefined;
  if (invitation && !programme)
    return <p role="status">Add a celebration to preview this invitation.</p>;
  return (
    <iframe
      title="The Long Way wedding invitation"
      data-programme={JSON.stringify(programme)}
      src={
        "/the-long-way/index.html" +
        (programme ? "?embedded=1" : personalize ? "?personalize=1" : "")
      }
      style={{ width: "100%", height: "100dvh", border: 0, display: "block" }}
    />
  );
}
