import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { InvitationRenderer } from "@/invitations/renderer/InvitationRenderer";
import { EntreNousDemo } from "./EntreNousDemo";
import {
  NAYANAKAVYA_ID,
  entreNousSample,
  entreNousSoundtrack,
} from "./content";

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function openInvitation() {
  fireEvent.click(screen.getByRole("button", { name: "Open Invitation" }));
}

test("plays the supplied song when the guest opens the entrance cover", () => {
  const { container } = render(<EntreNousDemo startEditing={false} />);
  expect(screen.queryByText(/^(All templates|Personalize)$/i)).toBeNull();
  expect(screen.getByRole("heading", { name: "Arjun & Radha" })).toBeVisible();
  expect(screen.getByText("Marriage Invitation")).toBeVisible();
  expect(screen.queryByRole("region", { name: "Wedding Events" })).toBeNull();
  expect(container.querySelector("audio")).toHaveAttribute(
    "src",
    entreNousSoundtrack.src,
  );
  expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();

  openInvitation();

  expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
  expect(screen.queryByRole("button", { name: "Open Invitation" })).toBeNull();
  expect(screen.getByRole("region", { name: "Wedding Events" })).toBeVisible();
});

test("opens without music when the invitation owner disabled its soundtrack", () => {
  const { container } = render(
    <InvitationRenderer
      templateId={NAYANAKAVYA_ID}
      invitation={{ ...entreNousSample, music: { enabled: false } }}
    />,
  );
  openInvitation();

  expect(container.querySelector("audio")).toBeNull();
  expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  expect(screen.getByRole("region", { name: "Wedding Events" })).toBeVisible();
});

test("uses the clients’ first initials for the invitation monogram", () => {
  render(<EntreNousDemo startEditing />);
  fireEvent.change(screen.getByLabelText("First partner’s name"), {
    target: { value: "Élodie" },
  });
  fireEvent.change(screen.getByLabelText("Second partner’s name"), {
    target: { value: "Nikhil" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Preview invitation" }));
  openInvitation();
  expect(
    screen.getByRole("link", { name: "Back to Élodie and Nikhil’s cover" }),
  ).toHaveTextContent("É/N");
});

test("shows local times and venues on every event in the initial invitation", () => {
  render(<EntreNousDemo startEditing={false} />);
  openInvitation();
  const programme = screen.getByRole("region", { name: "Wedding Events" });
  const rows = within(programme).getAllByRole("listitem");
  const details = [
    ["10:00 am", "The Courtyard"],
    ["6:00 pm", "The Garden Pavilion"],
    ["9:30 am", "The Ceremony Lawn"],
    ["6:30 pm", "The Grand Ballroom"],
  ];
  expect(rows).toHaveLength(details.length);
  details.forEach(([time, venue], index) => {
    expect(rows[index]).toHaveTextContent(time);
    expect(rows[index]).toHaveTextContent(venue);
    expect(rows[index]).toHaveTextContent("Kochi, Kerala");
  });
});

test("keeps the directions URL attached to its event when the wedding programme is reordered", () => {
  render(<EntreNousDemo startEditing />);
  const haldi = screen.getByRole("group", { name: "Event 1" });
  const reception = screen.getByRole("group", { name: "Event 4" });
  fireEvent.change(within(haldi).getByLabelText("Map link"), {
    target: { value: "https://maps.app.goo.gl/haldi" },
  });
  fireEvent.change(within(reception).getByLabelText("Map link"), {
    target: { value: "https://maps.apple.com/?q=Reception" },
  });
  fireEvent.click(
    within(reception).getByRole("button", { name: "Move ceremony 4 up" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Preview invitation" }));
  openInvitation();

  expect(
    screen
      .getAllByRole("heading", { level: 3 })
      .slice(0, 4)
      .map((heading) => heading.textContent),
  ).toEqual(["Haldi", "Sangeet", "Reception", "Wedding Ceremony"]);
  expect(
    screen.getByRole("link", { name: /Get directions to Haldi/ }),
  ).toHaveAttribute("href", "https://maps.app.goo.gl/haldi");
  const receptionDirections = screen.getByRole("link", {
    name: /Get directions to Reception/,
  });
  expect(receptionDirections).toHaveAttribute(
    "href",
    "https://maps.apple.com/?q=Reception",
  );
  expect(receptionDirections).toHaveAttribute("rel", "noopener noreferrer");
  expect(
    screen.queryByRole("link", { name: /Get directions to Sangeet/ }),
  ).toBeNull();
});

test("rejects unsupported URL schemes while keeping the event editable", () => {
  render(<EntreNousDemo startEditing />);
  const field = within(
    screen.getByRole("group", { name: "Event 1" }),
  ).getByLabelText("Map link");
  fireEvent.change(field, { target: { value: "javascript:alert(1)" } });
  fireEvent.click(screen.getByRole("button", { name: "Preview invitation" }));
  expect(field).toHaveAttribute("aria-invalid", "true");
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Map URL must use HTTP/HTTPS without credentials.",
  );
});
