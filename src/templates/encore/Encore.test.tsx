import { afterEach, expect, it, vi } from "vitest";
import {
  render,
  fireEvent,
  screen,
  cleanup,
  within,
  waitFor,
} from "@testing-library/react";
import { Encore } from "./Encore";
import { encoreIllustrations, encorePhotos, encoreSample } from "./sample";
import { eventMotifs } from "@/lib/invitation-schema";
import { ScribbledDemo } from "../scribbled-with-love/ScribbledDemo";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  push.mockClear();
});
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
  expect(container.querySelector("header time")).toHaveTextContent(
    /^12 January 2027$/,
  );
  expect(container.querySelector("header")).not.toHaveTextContent(
    /Lotus Mandapam|Save the date|Together with our families/i,
  );
  expect(screen.queryByText(/copy address|schedule/i)).toBeNull();
  expect(container.querySelector(".encore-family p")).toBeNull();
  const ceremony = container.querySelector(".encore-events li:nth-child(2)")!;
  expect(ceremony.querySelector("address")).toHaveTextContent(
    /^Lotus Mandapam, Ernakulam$/,
  );
  const url = new URL(ceremony.querySelector("a")!.href);
  expect(url.searchParams.get("destination")).toContain("Marine Drive");
  expect(ceremony.lastElementChild?.tagName).toBe("TIME");
  expect(ceremony.lastElementChild).toHaveTextContent("1:00 am");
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

it("keeps the edits through device changes and creates a private draft only on purchase", async () => {
  const id = "11111111-1111-4111-8111-111111111111";
  const request = vi.fn().mockImplementation(async (_url, init) => {
    const { data, templateKey, schemaVersion } = JSON.parse(init.body);
    return Response.json({
      draft: {
        id,
        templateId: id,
        data,
        templateKey,
        schemaVersion,
        version: 1,
        updatedAt: new Date().toISOString(),
      },
    });
  });
  const play = vi.fn().mockResolvedValue(undefined);
  const audio = vi.fn(function () {
    return { play };
  });
  vi.stubGlobal("Audio", audio);
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const { container } = render(<ScribbledDemo encore startEditing />);
  fireEvent.change(screen.getByLabelText("Groom's name"), {
    target: { value: "Dev" },
  });
  const click = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  click("Preview");
  expect(screen.getByRole("status")).toHaveTextContent(
    "Your personalized invitation is ready!",
  );
  expect(audio).not.toHaveBeenCalled();
  expect(play).not.toHaveBeenCalled();
  expect(screen.queryByText(/Preview sound/)).toBeNull();
  click("Full screen");
  expect(window.location.search).toContain("view=full");
  expect(screen.queryByRole("group", { name: "Preview device" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Purchase Now" })).toBeNull();
  expect(screen.getByRole("button", { name: "Open invitation" })).toBeVisible();
  fireEvent.ended(container.querySelector("video")!);
  expect(
    screen.getByRole("heading", { name: "Dev & Meera", level: 1 }),
  ).toBeVisible();
  click("Close full screen");
  await screen.findByRole("button", { name: "Laptop" });
  expect(play).not.toHaveBeenCalled();
  click("Laptop");
  fireEvent.animationEnd(container.querySelector(".demo-preview__device")!);
  expect(screen.getByTitle("Kalyani interactive invitation")).toHaveAttribute(
    "width",
    "1280",
  );
  click("Back to editing");
  expect(screen.getByLabelText("Groom's name")).toHaveValue("Dev");
  click("Preview");
  expect(request).not.toHaveBeenCalled();
  click("Purchase Now");
  await waitFor(() => expect(push).toHaveBeenCalledWith("/checkout/" + id));
  expect(screen.queryByText("Continue to checkout")).toBeNull();
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][0]).toBe("/api/drafts");
  expect(JSON.parse(request.mock.calls[0][1].body)).toMatchObject({
    templateKey: "kalyani",
    data: { couple: { partnerOne: "Dev" } },
  });
});

it("keeps the couple portrait in the lockets even for legacy photo covers", () => {
  const { container } = render(
    <Encore
      embedded
      invitation={{
        ...encoreSample,
        scribbled: { ...encoreSample.scribbled, heroMode: "photo" },
      }}
      photos={encorePhotos}
    />,
  );
  expect(container.querySelector(".encore-stage img")).toBeNull();
  expect(
    container.querySelector(".encore-lockets .inset-0 img"),
  ).toHaveAttribute("src", encorePhotos.cover.src);
});

it("keeps family lines with the selected partner and honours date-only events", () => {
  const { container } = render(
    <Encore
      embedded
      invitation={{
        ...encoreSample,
        weddingStory: { partnerTwo: "S/o John & Maya\nRose Cottage, Kochi" },
        scribbled: { ...encoreSample.scribbled, dateOnlyEventIds: ["welcome"] },
      }}
    />,
  );
  const [first, second] = container.querySelectorAll(".encore-partner");
  expect(first.querySelector("p")).toBeNull();
  expect(second.querySelector("h3")).toHaveTextContent("Meera");
  expect(second.querySelector("p")?.textContent).toBe(
    "S/o John & Maya\nRose Cottage, Kochi",
  );
  expect(
    container.querySelector(".encore-events li:first-child time span"),
  ).toBeNull();
  expect(container.querySelector(".encore-gallery")).toBeNull();
});
