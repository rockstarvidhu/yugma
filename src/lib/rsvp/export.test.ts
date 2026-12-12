import { describe, expect, it } from "vitest";
import { responsesCsv } from "./export";
describe("Owner RSVP export", () => {
  it("quotes multi-line fields and neutralizes spreadsheet formulas", () => {
    const csv = responsesCsv([
      {
        guest_name: " =2+2",
        guest_count: 1,
        message: 'Visit "A",\nthen B',
        created_at: "2027-01-02T12:30:00+05:30",
      },
      {
        guest_name: "Guest",
        guest_count: 0,
        message: "\t@SUM(2)",
        created_at: "2027-01-02T07:00:00Z",
      },
    ]);
    expect(csv).toContain(
      '\"\' =2+2\",Attending,1,\"Visit \"\"A\"\",\nthen B\",2027-01-02T07:00:00.000Z',
    );
    expect(csv).toContain('\"Guest\",Declined,0,\"\'\t@SUM(2)\"');
  });
});
