import { afterEach, expect, it, vi } from "vitest";
import {
  render,
  fireEvent,
  screen,
  cleanup,
  within,
} from "@testing-library/react";
import { Encore } from "./Encore";
import { encoreIllustrations, encorePhotos, encoreSample } from "./sample";
import { eventMotifs } from "@/lib/invitation-schema";
import { ScribbledDemo } from "../scribbled-with-love/ScribbledDemo";

afterEach(cleanup);
it("opens onto the wedding date, ceremony details and Indian album", () => {
  const { container } = render(
    <Encore invitation={encoreSample} photos={encorePhotos} />,
  );
  expect(screen.getByRole("button", { name: "Open invitation" })).toBeVisible();
  const curtain = container.querySelector("video")!;
  fireEvent.ended(curtain);
  expect(container.querySelector("video")).toBe(curtain);
  expect(container.querySelector(".encore-stage")).toHaveAttribute(
    "data-intro-complete",
    "true",
  );
  expect(curtain.parentElement).toHaveAttribute("data-opened", "true");
  expect(curtain.parentElement).toBeDisabled();
  expect(screen.queryByRole("button", { name: "Open invitation" })).toBeNull();
  expect(
    screen.getByRole("heading", { name: "Arjun & Meera", level: 1 }),
  ).toBeVisible();
  expect(container.querySelector("header time")).toHaveTextContent("12.01.27");
  expect(screen.getByText("Muhurtham")).toBeVisible();
  expect(screen.getAllByRole("link", { name: /Get directions/ })).toHaveLength(
    3,
  );
  expect(screen.getByText("Try RSVP")).toBeVisible();
  expect(container.querySelectorAll(".encore-inset img")).toHaveLength(3);
  expect(
    screen.getByAltText("Arjun as a little boy").parentElement,
  ).toHaveClass("inset-1");
  expect(
    screen.getByAltText("Meera as a little girl").parentElement,
  ).toHaveClass("inset-2");
  for (const { src } of Object.values(encorePhotos))
    expect(container.querySelector('img[src="' + src + '"]')).toBeTruthy();
});
it("uses Encore for the guest editor and full preview", () => {
  const { container } = render(<ScribbledDemo encore startEditing />);
  expect(screen.getByTitle("Kalyani mobile preview")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Groom's name"), {
    target: { value: "Dev" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Preview" }));
  expect(screen.getByLabelText("Demo preview")).toHaveTextContent(
    "Personalized preview",
  );
  fireEvent.ended(container.querySelector("video")!);
  expect(
    screen.getByRole("heading", { name: "Dev & Meera", level: 1 }),
  ).toBeVisible();
});

it("lets clients replace a celebration and previews their revised programme", async () => {
  const { container } = render(<ScribbledDemo encore startEditing />);
  fireEvent.click(screen.getByRole("button", { name: /Celebrations/ }));
  fireEvent.click(screen.getByRole("button", { name: "Remove celebration 1" }));
  fireEvent.click(screen.getByRole("button", { name: "Add celebration" }));

  const celebration = within(
    screen.getByRole("group", { name: "Celebration 3" }),
  );
  fireEvent.change(celebration.getByLabelText("Event title"), {
    target: { value: "Family dinner" },
  });
  fireEvent.change(celebration.getByLabelText("Date", { exact: true }), {
    target: { value: "2027-01-13" },
  });
  fireEvent.change(celebration.getByLabelText("Venue name"), {
    target: { value: "Garden Courtyard" },
  });
  fireEvent.change(celebration.getByLabelText("Venue address"), {
    target: { value: "Kochi, Kerala" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Apply to Preview" }));
  await screen.findByRole("button", { name: "Reset to Sample" });
  fireEvent.click(screen.getByRole("button", { name: "Preview" }));
  fireEvent.ended(container.querySelector("video")!);
  expect(screen.getByRole("heading", { name: "Family dinner" })).toBeVisible();
  expect(screen.queryByRole("heading", { name: "Mehendi" })).toBeNull();
  expect(container.querySelectorAll(".encore-events li")).toHaveLength(3);
});

it("provides a distinct image for every illustration choice", () => {
  const choices = eventMotifs.filter((motif) => motif !== "none");
  expect(Object.keys(encoreIllustrations)).toEqual(choices);
  expect(new Set(Object.values(encoreIllustrations)).size).toBe(choices.length);
});

it("starts the soundtrack on the opening gesture before playing the curtain", () => {
  const playback: string[] = [];
  const play = vi
    .spyOn(HTMLMediaElement.prototype, "play")
    .mockImplementation(function (this: HTMLMediaElement) {
      playback.push(this.tagName);
      return Promise.resolve();
    });
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false })),
  );
  try {
    const { container } = render(
      <Encore invitation={encoreSample} photos={encorePhotos} />,
    );
    expect(play).not.toHaveBeenCalled();
    expect(container.querySelector("audio")).toHaveAttribute(
      "src",
      "/media/soundtracks/encore-paadam-pootha-kaalam.mp3",
    );
    fireEvent.click(screen.getByRole("button", { name: "Open invitation" }));
    expect(playback).toEqual(["AUDIO", "VIDEO"]);
  } finally {
    cleanup();
    vi.unstubAllGlobals();
    play.mockRestore();
  }
});
