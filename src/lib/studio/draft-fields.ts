import {
  invitationDraftSchema,
  invitationSchema,
  timeZoneSchema,
  weddingEventSchema,
  type InvitationDraft,
} from "@/lib/invitation-schema";
import { resolveEventStart } from "@/lib/preview-invitation";
import type { FieldIssue } from "./draft-client";

export type DraftEvent = NonNullable<InvitationDraft["events"]>[number];
export type DateFields = Record<string, string>;

const blankToUndefined = (value?: string) => value?.trim() || undefined;

export function readEditorSnapshot(
  data: InvitationDraft,
  dateFields: DateFields,
  endFields: DateFields = {},
  pins: DateFields = {},
) {
  const issues: FieldIssue[] = [];
  const timeZone = blankToUndefined(data.timeZone);
  const zone = timeZoneSchema.safeParse(timeZone);
  const events = data.events?.map((event, index) => {
    let { startsAt } = event;
    if (Object.hasOwn(dateFields, event.id)) {
      const local = dateFields[event.id];
      if (!local) startsAt = undefined;
      else if (!zone.success) {
        issues.push({
          path: "timeZone",
          message:
            "Enter a valid timezone before setting a ceremony date and time.",
        });
      } else {
        const converted = resolveEventStart(local, zone.data, startsAt);
        if ("error" in converted)
          issues.push({
            path: `events.${index}.startsAt`,
            message: converted.error,
          });
        else startsAt = converted.startsAt;
      }
    }
    let { endsAt } = event;
    if (Object.hasOwn(endFields, event.id)) {
      const local = endFields[event.id];
      if (!local) endsAt = undefined;
      else if (zone.success) {
        const converted = resolveEventStart(local, zone.data, endsAt);
        if ("error" in converted)
          issues.push({
            path: `events.${index}.endsAt`,
            message: converted.error,
          });
        else endsAt = converted.startsAt;
      } else
        issues.push({
          path: "timeZone",
          message: "Enter a valid timezone before setting an event end time.",
        });
    }
    let coordinates = event.venue?.coordinates;
    if (Object.hasOwn(pins, event.id)) {
      const value = pins[event.id].trim();
      const [latitude, longitude, ...rest] = value
        .split(",")
        .map((part) => part.trim());
      if (!value) coordinates = undefined;
      else if (
        !latitude ||
        !longitude ||
        rest.length ||
        !Number.isFinite(Number(latitude)) ||
        !Number.isFinite(Number(longitude))
      )
        issues.push({
          path: "events." + index + ".venue.coordinates",
          message: "Enter latitude and longitude separated by a comma.",
        });
      else
        coordinates = {
          latitude: Number(latitude),
          longitude: Number(longitude),
        };
    }
    return {
      ...event,
      endsAt,
      title: blankToUndefined(event.title),
      startsAt,
      venue: event.venue && {
        ...event.venue,
        coordinates,
        name: blankToUndefined(event.venue.name),
        city: blankToUndefined(event.venue.city),
        address: blankToUndefined(event.venue.address),
        mapsUrl: blankToUndefined(event.venue.mapsUrl),
      },
    };
  });
  const parsed = invitationDraftSchema.safeParse({
    ...data,
    ...(data.scribbled?.dateOnlyEventIds && {
      scribbled: {
        ...data.scribbled,
        dateOnlyEventIds: data.scribbled.dateOnlyEventIds.filter(
          (id) => !dateFields[id]?.split("T")[1],
        ),
      },
    }),
    timeZone,
    couple: data.couple && {
      partnerOne: blankToUndefined(data.couple.partnerOne),
      partnerTwo: blankToUndefined(data.couple.partnerTwo),
    },
    events,
  });
  if (!parsed.success)
    issues.push(
      ...parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    );
  return parsed.success && !issues.length
    ? { snapshot: parsed.data }
    : { issues };
}

export function prepareStudioPreview(draft: InvitationDraft) {
  const events = (draft.events ?? []).flatMap((event) => {
    const parsed = weddingEventSchema.safeParse(event);
    return parsed.success ? [parsed.data] : [];
  });
  const parsed = invitationSchema.safeParse({ ...draft, events });
  if (!parsed.success)
    return {
      guidance:
        "To preview, add both partner names and at least one ceremony with a name, date and time, venue name, and address. You can save your draft before those details are complete.",
    };
  return {
    invitation: parsed.data,
    skipped: (draft.events?.length ?? 0) - events.length,
  };
}

// Missing values are for the editor phone only. Saving and full Preview
// continue to validate the unmodified customer input.
export function phoneInvitation(
  draft: InvitationDraft,
): import("@/lib/invitation-schema").Invitation {
  const events: DraftEvent[] = draft.events?.length
    ? draft.events
    : [{ id: "example" }];
  return {
    ...draft,
    timeZone: timeZoneSchema.safeParse(draft.timeZone).data ?? "Asia/Kolkata",
    couple: {
      partnerOne: draft.couple?.partnerOne?.trim() || "First name",
      partnerTwo: draft.couple?.partnerTwo?.trim() || "Second name",
    },
    music: { enabled: false },
    events: events.map((e, i) => ({
      ...e,
      title:
        e.title?.trim() || (draft.baptismChild ? "Holy Baptism" : "Wedding"),
      startsAt:
        e.startsAt || new Date(Date.UTC(2027, 1, 14 + i, 5)).toISOString(),
      venue: {
        ...e.venue,
        name: e.venue?.name?.trim() || "Your venue",
        address: e.venue?.address?.trim() || "Venue address",
      },
    })),
  };
}
