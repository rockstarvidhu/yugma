import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SampleEditor } from "./SampleEditor";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/templates/mazha/MazhaInvitation", () => ({
  MazhaInvitation: () => null,
}));
vi.mock("@/templates/noor/NoorInvitation", () => ({
  NoorInvitation: () => null,
}));
afterEach(cleanup);
it.each([
  "the-long-way",
  "mazha",
  "noor",
  "all-of-us",
  "contact-sheet",
  "wedding-issue",
  "under-the-same-sky",
  "after-hours",
  "wedding-gazette",
])("edits and resets the %s guest sample", (slug) => {
  render(<SampleEditor slug={slug} title={slug} />);
  expect(screen.queryByRole("button", { name: /^(Phone|Wide)$/ })).toBeNull();
  const first = () =>
    screen.getByLabelText(/First partner$/) as HTMLInputElement;
  const original = first().value;
  expect(original).toBeTruthy();
  fireEvent.input(first(), { target: { value: "Ananya" } });
  expect(first().value).toBe("Ananya");
  expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.click(screen.getByText("Reset to Sample"));
  expect(first().value).toBe(original);
  fireEvent.click(screen.getByRole("button", { name: "Preview" }));
  const mark = screen.getByLabelText("Demo preview");
  expect(mark.closest("#guest-invitation")).toBeTruthy();
  expect(mark).toHaveTextContent("Personalized preview");
});
