import type { Invitation, WeddingEvent } from "@/lib/invitation-schema";

export function mazhaEvents(invitation: Invitation) {
  const { events } = invitation;
  const mainEvent =
    events.find(({ id }) => id === invitation.mazha?.mainEventId) ??
    events.find(({ motif }) => motif === "wedding-rings") ??
    events.reduce((earliest, event) =>
      Date.parse(event.startsAt) < Date.parse(earliest.startsAt)
        ? event
        : earliest,
    );
  return { events, mainEvent };
}

function weddingDateFormatter(timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone,
  });
}

export function weddingDate(timestamp: string, timeZone: string) {
  return weddingDateFormatter(timeZone).format(new Date(timestamp));
}

export function formalWeddingDate(timestamp: string, timeZone: string) {
  const date = new Date(timestamp);
  const formatter = weddingDateFormatter(timeZone);
  const parts = formatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;
  return {
    weekday: get("weekday"),
    date: [get("day"), get("month"), get("year")].join(" "),
    label: formatter.format(date),
  };
}

export function weddingTime(timestamp: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).formatToParts(new Date(timestamp));
  const hour = Number(parts.find(({ type }) => type === "hour")?.value);
  const minutes = parts.find(({ type }) => type === "minute")?.value;
  // WebKit and Node use different letter case for this locale's day period.
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "am" : "pm"}`;
}

export function remainingWeddingTime(target: number, now: number) {
  const seconds = Math.max(0, Math.ceil((target - now) / 1000));
  return [
    Math.floor(seconds / 86400),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ];
}

function calendarText(text: string) {
  return text.replace(/[\\;,]/g, "\\$&").replace(/\r\n|\r|\n/g, "\\n");
}

function foldCalendarLine(line: string) {
  const encoder = new TextEncoder();
  let bytes = 0;
  let result = "";
  for (const character of line) {
    const width = encoder.encode(character).length;
    if (bytes + width > 75) {
      result += "\r\n ";
      bytes = 1;
    }
    result += character;
    bytes += width;
  }
  return result;
}

const calendarDate = (value: string) =>
  new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, "");

export function mazhaCalendar(
  event: WeddingEvent,
  names: string,
  now: Date,
  design = "Mazha",
) {
  const uid = encodeURIComponent(event.id) + "-" + calendarDate(event.startsAt);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//YUGMA//" + calendarText(design) + "//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}@yugma`,
    `DTSTAMP:${calendarDate(now.toISOString())}`,
    `DTSTART:${calendarDate(event.startsAt)}`,
    ...(event.endsAt ? [`DTEND:${calendarDate(event.endsAt)}`] : []),
    `SUMMARY:${calendarText(`${names} · ${event.title}`)}`,
    `LOCATION:${calendarText(`${event.venue.name}, ${event.venue.address}`)}`,
    ...(event.description
      ? [`DESCRIPTION:${calendarText(event.description)}`]
      : []),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(foldCalendarLine)
    .join("\r\n");
}
