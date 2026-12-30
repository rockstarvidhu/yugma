import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createTerraceDemo } from "./content";
import { TerraceInvitation } from "./TerraceInvitation";
import { TerraceDemo } from "./TerraceDemo";

beforeEach(() => {
  vi.spyOn(HTMLVideoElement.prototype, "play").mockResolvedValue();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function openEnvelope() {
  const envelope = screen.getByRole("region", {
    name: "Sealed wedding invitation",
  });
  fireEvent.click(
    within(envelope).getByRole("button", { name: "Open Invitation" }),
  );
  return envelope;
}

async function finishOpening(
  envelope: HTMLElement,
  finish: (video: HTMLVideoElement) => void = fireEvent.ended,
) {
  vi.useFakeTimers();
  try {
    await act(async () => {
      finish(envelope.querySelector("video")!);
    });
    expect(envelope.parentElement).toHaveAttribute("data-stage", "revealing");
    await act(async () => {
      await vi.runOnlyPendingTimersAsync();
    });
  } finally {
    vi.useRealTimers();
  }
}

test("plays the envelope video and starts music from the guest’s click", async () => {
  const play = vi.spyOn(HTMLAudioElement.prototype, "play").mockResolvedValue();
  const now = Date.parse("2027-04-29T05:36:00Z");
  const sample = createTerraceDemo(now);
  expect(Date.parse(sample.events[0].startsAt) - now).toBe(
    (21 * 1440 + 5 * 60 + 24) * 60_000,
  );
  const { container } = render(<TerraceInvitation invitation={sample} />);
  expect(container.querySelector("audio")).toHaveAttribute(
    "src",
    "/media/soundtracks/the-terrace-red-velvet.mp3",
  );
  expect(screen.queryByRole("region", { name: "Save the Date" })).toBeNull();
  expect(play).not.toHaveBeenCalled();
  const envelope = openEnvelope();
  const film = envelope.querySelector("video")!;
  expect(film.querySelector('source[type="video/mp4"]')).toHaveAttribute(
    "src",
    "/templates/the-terrace/opening.mp4",
  );
  expect(film.querySelector('source[type="video/webm"]')).toHaveAttribute(
    "media",
    "(min-aspect-ratio: 1/1)",
  );
  expect(film.muted).toBe(true);
  expect(play).toHaveBeenCalledOnce();
  expect(HTMLVideoElement.prototype.play).toHaveBeenCalledOnce();
  expect(screen.queryByRole("region", { name: "Save the Date" })).toBeNull();
  await finishOpening(envelope);
  expect(screen.getByRole("heading", { name: "Save the Date" })).toHaveFocus();
  expect(
    screen.queryByRole("navigation", { name: "Invitation sections" }),
  ).toBeNull();
  const cover = screen.getByRole("region", { name: "Save the Date" });
  expect(cover.parentElement?.firstElementChild).toBe(cover);
  expect(cover).toHaveTextContent("Anna & Joel");
  expect(screen.getByRole("region", { name: "Our Story" })).toHaveTextContent(
    "Anna & Joel",
  );
  expect(cover).toHaveTextContent("20 May 2027");
  expect(within(cover).getByRole("img")).toHaveAttribute(
    "alt",
    expect.stringContaining("stone terrace"),
  );
  expect(within(cover).getByRole("timer")).toBeInTheDocument();
  expect(
    within(cover).getByRole("link", { name: "Wedding details" }),
  ).toHaveAttribute("href", "#terrace-story");
  expect(
    screen
      .getAllByRole("region")
      .map((section) => section.getAttribute("aria-labelledby")),
  ).toEqual([
    "terrace-title",
    "terrace-story-title",
    "terrace-events-title",
    "terrace-album-title",
    "terrace-wishes-title",
  ]);
  const celebration = within(
    screen.getByRole("region", { name: "The Celebration" }),
  );
  expect(
    celebration
      .getAllByRole("heading", { name: /Wedding (Ceremony|Reception)/ })
      .map((heading) => heading.textContent),
  ).toEqual(["Wedding Ceremony", "Wedding Reception"]);
  for (const [index, card] of celebration.getAllByRole("article").entries()) {
    const event = sample.events[index];
    const details = within(card);
    expect(details.getByRole("time")).toHaveAttribute(
      "datetime",
      event.startsAt,
    );
    expect(details.getByRole("time")).toHaveTextContent("IST");
    expect(details.getByText(event.venue.name)).toBeInTheDocument();
    expect(details.getByText(event.venue.address)).toBeInTheDocument();
    const map = new URL(
      details
        .getByRole("link", { name: /location in Google Maps/ })
        .getAttribute("href")!,
    );
    expect(map.origin).toBe("https://www.google.com");
    expect(map.searchParams.get("destination")).toContain(event.venue.address);
  }
  expect(screen.getByText("Champagne")).toBeInTheDocument();
});

test("applies typography, event, and story edits and removes the optional palette from preview", async () => {
  render(<TerraceDemo sample={createTerraceDemo()} startEditing />);
  expect(
    screen.getByRole("complementary", { name: "Demo preview" }),
  ).toBeVisible();
  fireEvent.change(screen.getByLabelText("First partner’s name"), {
    target: { value: "Rachel" },
  });
  fireEvent.change(screen.getByLabelText("Heading and date font"), {
    target: { value: "georgia" },
  });
  fireEvent.change(screen.getByLabelText("Body font"), {
    target: { value: "serif" },
  });
  fireEvent.change(screen.getByLabelText("Your story"), {
    target: { value: "We met in Kochi." },
  });
  const wedding = screen.getByRole("group", { name: "Wedding Ceremony" });
  fireEvent.change(within(wedding).getByLabelText("Date"), {
    target: { value: "2027-06-05" },
  });
  fireEvent.change(within(wedding).getByLabelText("Venue"), {
    target: { value: "Garden Chapel" },
  });
  fireEvent.click(
    screen.getByRole("checkbox", { name: "Show Dress to Celebrate" }),
  );
  fireEvent.click(screen.getByRole("button", { name: /^Music/ }));
  fireEvent.click(
    screen.getByRole("checkbox", {
      name: "Play background music",
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: /^Couple details/ }));
  fireEvent.click(screen.getByRole("button", { name: "Preview invitation" }));
  await screen.findByRole("button", { name: "Open Invitation" });
  await finishOpening(openEnvelope(), fireEvent.error);
  const cover = screen.getByRole("region", { name: "Save the Date" });
  expect(cover).toHaveTextContent("Rachel & Joel");
  expect(screen.getByRole("region", { name: "Our Story" })).toHaveTextContent(
    "Rachel & Joel",
  );
  expect(cover).toHaveTextContent("5 June 2027");
  expect(cover.closest("[data-display-font]")).toHaveAttribute(
    "data-display-font",
    "georgia",
  );
  expect(cover.closest("[data-body-font]")).toHaveAttribute(
    "data-body-font",
    "serif",
  );
  expect(
    within(
      screen.getByRole("region", { name: "Live invitation preview" }),
    ).getByText("We met in Kochi."),
  ).toBeInTheDocument();
  expect(within(cover).getByText("Garden Chapel")).toBeInTheDocument();
  expect(
    screen.queryByRole("heading", { name: "Dress to Celebrate" }),
  ).toBeNull();
  expect(screen.queryByRole("link", { name: "Attire" })).toBeNull();
  expect(screen.queryByRole("button", { name: /play music/i })).toBeNull();
  expect(
    screen.getByRole("complementary", { name: "Demo preview" }),
  ).toBeVisible();
});

test("keeps a custom event’s time and venue when another event is removed", async () => {
  const sample = createTerraceDemo(Date.parse("2027-04-29T05:36:00Z"));
  render(
    <TerraceDemo
      sample={{ ...sample, music: { enabled: false } }}
      startEditing
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Add event" }));
  const event = within(screen.getByRole("group", { name: "Event 3" }));
  expect(event.getByLabelText("Event name")).toHaveFocus();
  const map =
    "https://www.google.com/maps/search/?api=1&query=Lotus%20Courtyard";
  for (const [label, value] of [
    ["Event name", "Mehendi"],
    ["Date", "2027-05-19"],
    ["Local time", "16:30"],
    ["Venue", "Lotus Courtyard"],
    ["Address", "Fort Kochi, Kerala"],
    ["Maps link (optional)", map],
  ]) {
    fireEvent.change(event.getByLabelText(label), { target: { value } });
  }
  fireEvent.click(screen.getByRole("button", { name: "Remove event 2" }));
  expect(
    within(screen.getByRole("group", { name: "Event 2" })).getByLabelText(
      "Venue",
    ),
  ).toHaveValue("Lotus Courtyard");
  fireEvent.click(screen.getByRole("button", { name: "Preview invitation" }));
  await screen.findByRole("button", { name: "Open Invitation" });
  await finishOpening(openEnvelope());
  const cover = screen.getByRole("region", { name: "Save the Date" });
  expect(cover).toHaveTextContent("20 May 2027");
  const celebration = within(
    screen.getByRole("region", { name: "The Celebration" }),
  );
  const [mehendi, ceremony] = celebration.getAllByRole("article");
  expect(within(mehendi).getByRole("heading")).toHaveTextContent("Mehendi");
  expect(within(mehendi).getByRole("time")).toHaveAttribute(
    "datetime",
    "2027-05-19T11:00:00.000Z",
  );
  expect(mehendi).toHaveTextContent("Lotus Courtyard");
  expect(mehendi).toHaveTextContent("Fort Kochi, Kerala");
  expect(
    within(mehendi).getByRole("link", { name: /Google Maps/ }),
  ).toHaveAttribute("href", map);
  expect(within(ceremony).getByRole("heading")).toHaveTextContent(
    "Wedding Ceremony",
  );
  expect(
    celebration.queryByRole("heading", { name: "Wedding Reception" }),
  ).toBeNull();

  expect(screen.queryByRole("button", { name: "Back to demo" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Preview" }));
  fireEvent.click(screen.getByRole("button", { name: "Back to editing" }));
  const savedEvent = within(screen.getByRole("group", { name: "Mehendi" }));
  expect(savedEvent.getByLabelText("Local time")).toHaveValue("16:30");
  expect(savedEvent.getByLabelText("Maps link (optional)")).toHaveValue(map);
});
