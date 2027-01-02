import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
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

it("restores RSVP and keeps the ceremony clock on IST", async () => {
  const mount = () => render(<SampleEditor slug="mazha" title="Mazha" />);
  const first = mount();
  const rsvp = () =>
    fireEvent.click(screen.getByRole("button", { name: /^RSVP/ }));
  rsvp();
  const input = screen.getByLabelText(/Accept RSVP/) as HTMLInputElement;
  const before = input.checked;
  fireEvent.click(input);
  expect(screen.queryByLabelText("Wedding timezone")).toBeNull();
  first.unmount();
  mount();
  rsvp();
  await waitFor(() =>
    expect(
      (screen.getByLabelText(/Accept RSVP/) as HTMLInputElement).checked,
    ).toBe(!before),
  );
  expect(
    (screen.getByLabelText(/Accept RSVP/) as HTMLInputElement).checked,
  ).toBe(!before);
  fireEvent.click(screen.getByRole("button", { name: /^Celebrations/ }));
  expect(screen.getByText("Times in India Standard Time")).toBeTruthy();
});

it("keeps each Long Way ceremony when choosing or hiding its painting", async () => {
  render(<SampleEditor slug="the-long-way" title="The Long Way" />);
  const fields = screen.getAllByLabelText(/Illustration/);
  fireEvent.change(fields[0], { target: { value: "none" } });
  fireEvent.change(fields[1], { target: { value: "reception" } });
  fireEvent.click(screen.getByRole("button", { name: "Preview" }));
  const frame = await screen.findByTitle("The Long Way wedding invitation");
  const programme = JSON.parse(frame.getAttribute("data-programme")!);
  expect(programme.events).toHaveLength(fields.length);
  expect(programme.events[0]).toMatchObject({
    icon: "none",
    start: expect.any(String),
    place: expect.any(String),
    map: expect.any(String),
  });
  expect(programme.events[1].icon).toBe("reception");
  expect(programme.events[2].icon).toBe("sangeet");
});
