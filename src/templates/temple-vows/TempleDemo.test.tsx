import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TempleDemo } from "./TempleDemo";

afterEach(cleanup);
it("keeps custom ceremonies, story and the selected wedding date together when the programme changes", () => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  render(<TempleDemo startEditing />);
  fireEvent.change(screen.getByLabelText("Our story"), {
    target: { value: "We met at a concert." },
  });
  fireEvent.click(screen.getByRole("button", { name: "Remove ceremony 2" }));
  fireEvent.click(screen.getByRole("button", { name: "Add ceremony" }));
  const added = within(screen.getByRole("group", { name: "Ceremony 3" }));
  for (const [field, value] of [
    ["Ceremony name", "Oonjal"],
    ["Date and time", "2027-02-15T11:00"],
    ["Venue name", "Jasmine Courtyard"],
    ["Venue address", "Temple Street"],
  ]) {
    fireEvent.change(added.getByLabelText(field), { target: { value } });
  }
  const selector = screen.getByLabelText("Save the date ceremony");
  fireEvent.change(selector, {
    target: {
      value: (
        within(selector).getByRole("option", {
          name: "Oonjal",
        }) as HTMLOptionElement
      ).value,
    },
  });
  fireEvent.click(screen.getByRole("button", { name: "Move ceremony 3 up" }));
  fireEvent.click(screen.getByRole("button", { name: "Preview invitation" }));
  const nav = within(
    screen.getByRole("navigation", { name: "Invitation pages" }),
  );
  fireEvent.click(nav.getByRole("button", { name: "Event flow" }));
  const programme = within(screen.getByRole("list"));
  expect(programme.getAllByRole("heading").map((h) => h.textContent)).toEqual([
    "Vratham",
    "Oonjal",
    "Kalyana sapadu",
  ]);
  fireEvent.click(nav.getByRole("button", { name: "Save the date" }));
  const leaf = within(screen.getByRole("article"));
  expect(leaf.getByText(/15 February 2027/)).toBeVisible();
  expect(leaf.getByText("Jasmine Courtyard")).toBeVisible();
  fireEvent.click(nav.getByRole("button", { name: "Our story" }));
  expect(screen.getByText("We met at a concert.")).toBeVisible();
  vi.restoreAllMocks();
});
