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
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.restoreAllMocks();
});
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
  vi.spyOn(window, "confirm").mockReturnValue(true);
  fireEvent.click(screen.getByText("Reset to Sample"));
  expect(first().value).toBe(original);
  fireEvent.click(screen.getByRole("button", { name: "Preview" }));
  const mark = screen.getByLabelText("Demo preview");
  expect(mark.closest("#guest-invitation")).toBeTruthy();
  expect(mark).toHaveTextContent("Personalized preview");
});

it("edits Mazha ceremonies, changes the artwork and adds or removes rows", () => {
  const { container } = render(<SampleEditor slug="mazha" title="Mazha" />);
  const rows = () => container.querySelectorAll(".studio-events");
  expect(rows()).toHaveLength(4);
  fireEvent.click(screen.getByLabelText("Remove ceremony 1"));
  fireEvent.click(screen.getByLabelText("Remove ceremony 1"));
  expect(rows()).toHaveLength(2);
  const title = screen.getAllByLabelText(/Ceremony name/)[0];
  fireEvent.change(title, { target: { value: "Muhurtham" } });
  expect(title).toHaveValue("Muhurtham");
  const illustration = screen.getAllByLabelText(/Illustration/)[0];
  fireEvent.change(illustration, { target: { value: "sangeet" } });
  expect(illustration).toHaveValue("sangeet");
  fireEvent.click(screen.getByText("Add ceremony"));
  expect(rows()).toHaveLength(3);
  fireEvent.click(screen.getByLabelText("Remove ceremony 3"));
  fireEvent.click(screen.getByLabelText("Remove ceremony 2"));
  expect(rows()).toHaveLength(1);
  expect(screen.queryByLabelText("Remove ceremony 1")).toBeNull();
  expect(screen.getByLabelText("Ceremony name")).toHaveValue("Muhurtham");
  expect(screen.queryByLabelText("Editor options")).toBeNull();
});

it("restores RSVP and timezone settings and keeps the ceremony clock time", async () => {
  const mount = () => render(<SampleEditor slug="mazha" title="Mazha" />);
  const first = mount();
  const rsvp = () =>
    fireEvent.click(screen.getByRole("button", { name: /^RSVP/ }));
  const settings = () =>
    fireEvent.click(screen.getByRole("button", { name: /^Settings/ }));
  rsvp();
  const input = screen.getByLabelText(/Accept RSVP/) as HTMLInputElement;
  const before = input.checked;
  fireEvent.click(input);
  settings();
  fireEvent.change(screen.getByLabelText("Wedding timezone"), {
    target: { value: "Europe/London" },
  });
  first.unmount();
  mount();
  settings();
  await screen.findByDisplayValue("Europe/London");
  rsvp();
  expect(
    (screen.getByLabelText(/Accept RSVP/) as HTMLInputElement).checked,
  ).toBe(!before);
  fireEvent.click(screen.getByRole("button", { name: /^Celebrations/ }));
  expect(screen.getByText("Times in Europe/London")).toBeTruthy();
});
