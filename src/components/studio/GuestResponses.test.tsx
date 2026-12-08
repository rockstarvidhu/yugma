import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { GuestResponses } from "./GuestResponses";

afterEach(cleanup);

it("counts the scoped responses and combines search with attendance filters", () => {
  const time = "2027-03-19T13:30:00Z";
  render(
    <GuestResponses
      responses={[
        {
          guest_name: "Veda",
          guest_count: 2,
          message: "See you there",
          created_at: time,
        },
        { guest_name: "Ravi", guest_count: 0, message: null, created_at: time },
      ]}
    />,
  );
  const results = screen.getByRole("list");
  expect(within(results).getAllByRole("listitem")).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "Attending" }));
  expect(within(results).getByText("Veda")).toBeVisible();
  expect(within(results).queryByText("Ravi")).toBeNull();
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: " RAVI" },
  });
  expect(screen.getByRole("status")).toHaveTextContent(
    "No responses match your filters.",
  );
  fireEvent.click(screen.getByRole("button", { name: "Declined" }));
  expect(within(screen.getByRole("list")).getByText("Ravi")).toBeVisible();
});
