import type { StorefrontTemplate } from "../storefront-listing";
import type { InvitationDraft, Invitation } from "@/lib/invitation-schema";

export const albumListing = {
  templateId: "all-of-us",
  name: "All of Us",
  description:
    "A moving wall of your photographs, a burgundy wedding album and a heart made of memories.",
  paletteLabel: "Burgundy, ivory and antique gold",
  demoUrl: "/demo/all-of-us",
  personalizeUrl: "/demo/all-of-us/personalise#preview-editor",
  preview: {
    src: "/all-of-us/4.webp",
    alt: "A couple holding pink water lilies in a boat",
    width: 1150,
    height: 1725,
  },
  features: [
    ["Photo wall", "Bring up to 18 portraits together in a moving photo wall."],
    [
      "Celebrations",
      "Personalise up to five ceremonies, their venues and dress codes.",
    ],
    ["A heart of memories", "Close with a photo heart and an optional RSVP."],
  ],
  availability: "demo-available",
  price: { currency: "INR", billing: "one-time" },
} satisfies StorefrontTemplate;

export const albumDefaults = {
  timeZone: "Asia/Kolkata",
  events: [
    { id: "haldi", title: "Haldi", motif: "haldi" },
    { id: "eve", title: "Wedding Eve", motif: "welcome-dinner" },
    { id: "wedding", title: "Muhurtham", motif: "wedding-rings" },
  ],
} satisfies InvitationDraft;

export const albumDemo: Invitation = {
  couple: { partnerOne: "Arjun", partnerTwo: "Nila" },
  timeZone: albumDefaults.timeZone,
  welcomeNote:
    "We took our first boat ride here. Seven years later, we’re coming back with everyone we love.",
  rsvp: { enabled: true },
  events: albumDefaults.events.map((event, i) => ({
    ...event,
    startsAt: "2027-02-" + ["13T12", "13T19", "14T10"][i] + ":00:00+05:30",
    location: ["The courtyard", "The garden", "The lakeside terrace"][i],
    dressCode: ["Bright colours", "Cocktail attire", "Indian formal"][i],
    venue: { name: "Kumarakom Lake Resort", address: "Vembanad Lake, Kerala" },
  })),
};

export function mainCeremony({ events }: Invitation) {
  return (
    events.find((e) => e.motif === "wedding-rings") ??
    events.find(
      (e) =>
        e.motif === "ceremony-arch" ||
        /^(the )?wedding( ceremony)?$/i.test(e.title),
    ) ??
    events.find(
      (e) => e.motif !== "reception" && !/\breception\b/i.test(e.title),
    ) ??
    events[0]
  );
}
const stamp = (ms: number) =>
  new Date(ms).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
const escapeText = (s: string) =>
  s
    .replace(/\\/g, "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[,;]/g, "\\$&");
function fold(line: string) {
  const encoder = new TextEncoder();
  let bytes = 0,
    output = "";
  for (const c of line) {
    const n = encoder.encode(c).length;
    if (bytes + n > 75) {
      output += "\r\n ";
      bytes = 1;
    }
    output += c;
    bytes += n;
  }
  return output;
}
export function albumCalendar(
  { couple, events }: Invitation,
  created: number,
  templateName:
    | "All of Us"
    | "In Every Frame"
    | "The Wedding Issue"
    | "After Hours"
    | "Under the Same Sky" = "All of Us",
) {
  const names = couple.partnerOne + " & " + couple.partnerTwo;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Yugma//" + templateName + "//EN",
    ...events.flatMap((e) => [
      "BEGIN:VEVENT",
      "UID:" +
        encodeURIComponent(
          (names + "-" + e.id + "-" + e.startsAt).toWellFormed(),
        ) +
        "@yugma.co.in",
      "DTSTAMP:" + stamp(created),
      "DTSTART:" + stamp(Date.parse(e.startsAt)),
      ...(e.endsAt ? ["DTEND:" + stamp(Date.parse(e.endsAt))] : []),
      "SUMMARY:" + escapeText(names + " — " + e.title),
      "LOCATION:" +
        escapeText(
          [e.location, e.venue.name, e.venue.address]
            .filter(Boolean)
            .join(", "),
        ),
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
