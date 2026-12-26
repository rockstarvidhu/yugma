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

it("renders the same UTC timestamp on the server and in every browser", () => {
  render(
    <GuestResponses
      responses={[
        {
          guest_name: "Fictional guest",
          guest_count: 1,
          message: null,
          created_at: "2027-05-03T14:30:00+05:30",
        },
      ]}
    />,
  );
  expect(screen.getByText("2027-05-03 09:00 UTC")).toHaveAttribute(
    "datetime",
    "2027-05-03T14:30:00+05:30",
  );
});

it("pins messages in signed groups without losing notes on later pages", () => {
  render(
    <GuestResponses
      responses={Array.from({ length: 50 }, (_, i) => ({
        guest_count: 1,
        guest_name: "Guest " + i,
        message: "Wish " + i,
        created_at: "2027-05-03T09:00:00Z",
      }))}
    />,
  );
  const board = screen.getByRole("region", {
    name: /Messages from your loved ones/i,
  });
  expect(within(board).getByText("Wish 0")).toBeVisible();
  expect(within(board).queryByText("Wish 6")).toBeNull();
  fireEvent.click(within(board).getByRole("button", { name: /Older/ }));
  expect(within(board).getByText("Wish 6")).toBeVisible();
  for (let i = 2; i < 9; i++)
    fireEvent.click(within(board).getByRole("button", { name: /Older/ }));
  expect(within(board).getByText("Wish 49")).toBeVisible();
  expect(within(board).getByRole("button", { name: /Older/ })).toBeDisabled();
});

it("shows only the placeholder until a guest writes a message", () => {
  render(<GuestResponses responses={[]} />);
  expect(
    screen.getByRole("heading", {
      name: /messages from your loved ones will be here/i,
    }),
  ).toBeVisible();
  expect(document.querySelector(".wish-note")).toBeNull();
});
