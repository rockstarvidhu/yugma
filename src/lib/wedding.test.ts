import { expect, it } from "vitest";
import { dateWindow, indiaDay, weddingIndex, weddingIssue } from "./wedding";
const data = (day: string) => ({
  events: [{ id: "wedding", startsAt: day + "T12:00:00+05:30" }],
});
it("advances at midnight India time", () => {
  expect(indiaDay(new Date("2026-12-22T18:29:59Z"))).toBe("2026-12-22");
  expect(indiaDay(new Date("2026-12-22T18:30:00Z"))).toBe("2026-12-23");
});
it("clamps leap day to February 28 and preserves other month ends", () => {
  expect(dateWindow("2028-02-29", "2028-04-30")).toEqual({
    min: "2028-04-30",
    max: "2029-02-28",
  });
  expect(dateWindow("2027-01-31", "2027-01-31").max).toBe("2028-01-31");
});
it.each([
  ["2026-12-22", false],
  ["2026-12-23", true],
  ["2027-05-12", true],
  ["2027-12-23", true],
  ["2027-12-24", false],
] as const)("checks %s against original year", (day, valid) => {
  expect(
    !weddingIssue("kalyani", data(day), "2026-12-23", undefined, "2026-12-23"),
  ).toBe(valid);
});
it("preserves an existing wedding on reopen and forbids moving a past ceremony", () => {
  const old = data("2026-12-23");
  expect(
    weddingIssue("noor", old, "2026-10-01", old, "2026-12-24"),
  ).toBeUndefined();
  expect(
    weddingIssue("noor", data("2027-01-01"), "2026-10-01", old, "2026-12-24"),
  ).toBeTruthy();
  expect(
    weddingIssue(
      "noor",
      data("2027-10-02"),
      "2026-10-01",
      undefined,
      "2026-12-24",
    ),
  ).toBeTruthy();
});
it("honours the designated wedding ceremony", () => {
  expect(
    weddingIndex("noor", {
      noor: { mainEventId: "nikah" },
      events: [{ id: "party", motif: "wedding-rings" }, { id: "nikah" }],
    }),
  ).toBe(1);
  expect(weddingIndex("baptism", data("2027-01-01"))).toBe(-1);
});
