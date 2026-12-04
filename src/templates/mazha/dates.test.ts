import { describe, expect, it } from "vitest";
import { invitationSchema } from "@/lib/invitation-schema";
import {
  mazhaEvents,
  formalWeddingDate,
  mazhaCalendar,
  remainingWeddingTime,
  weddingDate,
  weddingTime,
} from "./dates";
import { mazhaSample } from "./sample";

describe("Mazha wedding details", () => {
  it("uses the chosen wedding event and preserves the Studio order", () => {
    const events = [...mazhaSample.events].reverse();
    Object.freeze(events);
    const invitation = {
      ...mazhaSample,
      events,
      mazha: { mainEventId: "reception" },
    };
    const result = mazhaEvents(invitation);
    expect(result.mainEvent.id).toBe("reception");
    expect(result.events.map(({ id }) => id)).toEqual([
      "reception",
      "wedding",
      "mehendi",
      "haldi",
    ]);
    expect(invitation.events[0].id).toBe("reception");
    expect(
      mazhaEvents({ ...invitation, mazha: { mainEventId: "removed" } })
        .mainEvent.id,
    ).toBe("wedding");
    const custom = events.filter((event) => event.id !== "wedding");
    expect(
      mazhaEvents({ ...invitation, events: custom, mazha: undefined }).mainEvent
        .id,
    ).toBe("haldi");
  });

  it("formats the event using the invitation timezone, including date boundaries", () => {
    const timestamp = "2027-06-20T21:00:00Z";
    expect(weddingDate(timestamp, "Asia/Kolkata")).toContain("21 June 2027");
    expect(formalWeddingDate(timestamp, "Asia/Kolkata")).toEqual({
      weekday: "Monday",
      date: "21 June 2027",
      label: "Monday, 21 June 2027",
    });
    expect(weddingTime(timestamp, "Asia/Kolkata")).toBe("2:30 am");
    expect(weddingTime("2027-06-21T09:00:00Z", "Asia/Kolkata")).toBe("2:30 pm");
  });

  it("never displays negative countdown values", () => {
    expect(remainingWeddingTime(90061000, 0)).toEqual([1, 1, 1, 1]);
    expect(remainingWeddingTime(50, 100)).toEqual([0, 0, 0, 0]);
  });

  it("generates UTC calendar times, escapes injected lines and folds UTF-8 text", () => {
    const event = {
      ...mazhaSample.events[2],
      endsAt: "2027-06-21T12:15:00+05:30",
      description: "Bring a shawl, if needed; thanks.\nATTENDEE:someone",
    };
    const calendar = mazhaCalendar(
      event,
      "മഴ".repeat(50),
      new Date("2026-12-03T10:00:00Z"),
    );
    expect(calendar).toContain(
      "DTSTART:20270621T040000Z\r\nDTEND:20270621T064500Z",
    );
    expect(calendar).toContain("DTSTAMP:20261203T100000Z");
    const unfolded = calendar.replaceAll("\r\n ", "");
    expect(unfolded).toContain(
      "DESCRIPTION:Bring a shawl\\, if needed\\; thanks.\\nATTENDEE:someone",
    );
    expect(
      calendar.split("\r\n").every((line) => Buffer.byteLength(line) <= 75),
    ).toBe(true);
  });

  it("keeps the template’s introduction optional and validates custom content", () => {
    expect(
      invitationSchema.parse({ ...mazhaSample, mazha: { heading: "   " } })
        .mazha?.heading,
    ).toBeUndefined();
    expect(
      invitationSchema.safeParse({
        ...mazhaSample,
        mazha: { heading: "X".repeat(161) },
      }).success,
    ).toBe(false);
    expect(
      invitationSchema.safeParse({
        ...mazhaSample,
        gallery: undefined,
        coverImage: undefined,
      }).success,
    ).toBe(true);
  });
});
