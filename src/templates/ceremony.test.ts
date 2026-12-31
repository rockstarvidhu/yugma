import { expect, it } from "vitest";
import { invitationSchema } from "@/lib/invitation-schema";
import { chooseCeremony, weddingIndex } from "@/lib/wedding";
import { heroDetails, heroPlace } from "./ceremony";

const base = invitationSchema.parse({
  couple: { partnerOne: "Arjun", partnerTwo: "Nila" },
  timeZone: "Asia/Kolkata",
  events: [
    {
      id: "haldi",
      title: "Haldi",
      motif: "wedding-rings",
      startsAt: "2027-01-02T10:30:00+05:30",
      venue: { name: "Other Hall", address: "Delhi" },
    },
    {
      id: "vows",
      title: "Muhurtham",
      startsAt: "2027-01-02T22:00:00Z",
      venue: { name: "Lotus Hall", address: "East Road", city: "Kochi" },
    },
  ],
});
it.each([
  "noor",
  "scribbled-with-love",
  "vow-in-velvet",
  "the-terrace",
  "temple-vows",
  "nayanakavya",
  "mazha",
  "the-long-way",
  "all-of-us",
  "after-hours",
  "under-the-same-sky",
  "wedding-issue",
  "contact-sheet",
  "wedding-gazette",
  "kalyani",
])(
  "%s keeps the selected ceremony and its local time through a save",
  (key) => {
    const selected = invitationSchema.parse(chooseCeremony(key, base, "vows"));
    expect(selected.events.map((e) => e.id)).toEqual(["haldi", "vows"]);
    expect(weddingIndex(key, selected)).toBe(1);
    expect(heroDetails(key, selected)).toMatchObject({
      when: "3 January 2027 · 3:30 AM",
      place: "Lotus Hall · Kochi",
    });
    expect(weddingIndex(key, chooseCeremony(key, selected, "haldi"))).toBe(0);
    expect(
      weddingIndex(key, { ...selected, events: selected.events.slice(0, 1) }),
    ).toBe(0);
  },
);
it("omits the time on legacy date-only invitations", () => {
  expect(
    heroDetails("kalyani", {
      ...base,
      scribbled: { dateOnlyEventIds: ["haldi"] },
    })?.when,
  ).toBe("2 January 2027");
});
it("uses existing address information without repeating the venue", () => {
  expect(
    heroPlace({
      name: "Town Hall",
      address: "Town Hall, Kochi, Kerala 682001, India",
    }),
  ).toBe("Town Hall · Kochi, Kerala");
  expect(heroPlace({ name: "Kochi", city: "kochi", address: "Kerala" })).toBe(
    "Kochi",
  );
});
