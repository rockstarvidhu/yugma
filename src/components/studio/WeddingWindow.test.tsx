import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { WeddingInput, WeddingWindow } from "./WeddingWindow";
it("restricts the main ceremony without clipping a reception or event end", () => {
  const { container } = render(
    <WeddingWindow.Provider
      value={{
        index: 1,
        id: "main",
        min: "2027-01-31",
        max: "2028-01-31",
        zone: "Asia/Kolkata",
      }}
    >
      <WeddingInput type="date" name="date-main" />
      <WeddingInput type="datetime-local" id="studio-events-1-startsAt" />
      <WeddingInput type="datetime-local" id="studio-events-1-endsAt" />
      <WeddingInput type="date" name="date-reception" />
    </WeddingWindow.Provider>,
  );
  const [date, start, end, reception] = container.querySelectorAll("input");
  for (const day of ["2027-01-31", "2028-01-31"]) {
    date.value = day;
    expect(date.validity.valid).toBe(true);
  }
  date.value = "2027-01-30";
  expect(date.validity.rangeUnderflow).toBe(true);
  date.value = "2028-02-01";
  expect(date.validity.rangeOverflow).toBe(true);
  expect(start.min).toBe("2027-01-31T00:00");
  expect(start.max).toBe("2028-01-31T23:59");
  expect(end.max).toBe("");
  expect(reception.min).toBe("");
});
