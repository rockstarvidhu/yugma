import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { draftMediaPath, privatePhotoReference } from "@/lib/media/contract";
import { TempleDemo } from "./TempleDemo";
import { TempleInvitation } from "./TempleInvitation";
import { templeSample } from "./content";

afterEach(cleanup);
it("keeps the invitation in one flow and opens photos in place", () => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  const play = vi
    .spyOn(HTMLMediaElement.prototype, "play")
    .mockRejectedValue(new DOMException("", "NotAllowedError"));
  render(<TempleDemo startEditing={false} />);
  expect(play).not.toHaveBeenCalled();
  expect(
    screen.getByRole("region", { name: "Mayura Mangalam wedding invitation" }),
  ).toHaveAttribute("data-awaiting-entry");
  fireEvent.click(screen.getByRole("button", { name: "Open invitation" }));
  expect(play).toHaveBeenCalledOnce();
  expect(
    screen.getByRole("region", { name: "Mayura Mangalam wedding invitation" }),
  ).not.toHaveAttribute("data-awaiting-entry");
  const wedding = within(
    screen.getByRole("region", { name: "Wedding celebrations" }),
  );
  expect(wedding.getAllByRole("link", { name: /Get directions/ })).toHaveLength(
    3,
  );
  expect(
    screen.queryByText(
      /Copy address|Add event|Edit photos|Seven monsoons|Schedule/,
    ),
  ).toBeNull();
  expect(screen.getByText(/S\/o Lakshmi/)).toBeVisible();
  expect(screen.getByText(/D\/o Revathi/)).toBeVisible();
  const album = within(screen.getByRole("region", { name: "Our moments" }));
  const portraits = screen
    .getByRole("region", { name: "Our story" })
    .querySelectorAll("img");
  expect(portraits).toHaveLength(2);
  for (const photo of portraits)
    expect(photo.getAttribute("src")).toBe(
      album.getAllByRole("img")[2].getAttribute("src"),
    );
  const dialog = screen.getByRole("dialog", {
    hidden: true,
  }) as HTMLDialogElement;
  dialog.showModal = () => dialog.setAttribute("open", "");
  dialog.close = () => dialog.removeAttribute("open");
  fireEvent.click(album.getAllByRole("button", { name: /View photo/ })[0]);
  const viewer = within(dialog);
  expect(viewer.getByRole("img")).toHaveAttribute(
    "src",
    expect.stringContaining("35441107"),
  );
  fireEvent.click(viewer.getByRole("button", { name: "Next photo" }));
  expect(viewer.getByRole("img")).toHaveAttribute(
    "src",
    expect.stringContaining("35441123"),
  );
  fireEvent.keyDown(dialog, { key: "ArrowLeft" });
  fireEvent.click(viewer.getByRole("button", { name: "Previous photo" }));
  expect(viewer.getByRole("img")).toHaveAttribute(
    "src",
    expect.stringContaining("35441120"),
  );
  fireEvent.click(viewer.getByRole("button", { name: "Close photo" }));
  expect(dialog.open).toBe(false);
  vi.restoreAllMocks();
});
it("keeps controls for additional celebrations in the editor", () => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(
    new DOMException("", "NotAllowedError"),
  );
  render(<TempleDemo startEditing />);
  fireEvent.click(screen.getByText("Add event flow"));
  expect(
    within(screen.getByRole("group", { name: "Event flow 4" })).getByLabelText(
      "Event flow name",
    ),
  ).toHaveFocus();
  fireEvent.change(
    screen.getByLabelText("Our story", { selector: "textarea" }),
    {
      target: { value: "We met at a concert." },
    },
  );
  fireEvent.click(screen.getByRole("button", { name: "Remove event flow 2" }));
  const added = within(screen.getByRole("group", { name: "Event flow 3" }));
  for (const [field, value] of [
    ["Event flow name", "Oonjal"],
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
  fireEvent.click(screen.getByRole("button", { name: "Move event flow 3 up" }));
  fireEvent.click(screen.getByText("Add event"));
  const pageTitle = screen.getByLabelText("Event page title");
  expect(pageTitle).toHaveFocus();
  fireEvent.change(pageTitle, { target: { value: "Wedding Reception" } });
  fireEvent.click(
    within(screen.getByRole("group", { name: "Wedding Reception" })).getByText(
      "Add event flow",
    ),
  );
  const receptionFlow = within(
    screen.getByRole("group", { name: "Event flow 4" }),
  );
  for (const [field, value] of [
    ["Event flow name", "Dinner and dancing"],
    ["Date and time", "2027-02-16T19:00"],
    ["Venue name", "Lotus Hall"],
    ["Venue address", "Temple Street"],
  ]) {
    fireEvent.change(receptionFlow.getByLabelText(field), {
      target: { value },
    });
  }
  fireEvent.click(screen.getByRole("button", { name: "Preview invitation" }));
  const invitation = within(
    screen.getByRole("region", { name: "Mayura Mangalam wedding invitation" }),
  );
  expect(
    invitation
      .getAllByRole("region")
      .map(
        (region) =>
          region.getAttribute("aria-label") ??
          region.querySelector("h2")?.textContent,
      ),
  ).toEqual([
    "Invitation",
    "Wedding celebrations",

    "Our story",
    "Our moments",
    "Blessings",
  ]);
  expect(
    invitation.queryByRole("button", { name: "Skip intro" }),
  ).not.toBeInTheDocument();
  const wedding = () =>
    within(invitation.getByRole("region", { name: "Wedding celebrations" }));
  const programme = within(wedding().getByRole("list"));
  expect(
    programme.getAllByRole("heading", { level: 3 }).map((h) => h.textContent),
  ).toEqual(["Vratham", "Oonjal", "Kalyana sapadu", "Dinner and dancing"]);
  expect(wedding().getByText(/15 February 2027/)).toBeVisible();
  expect(wedding().getByText("Jasmine Courtyard")).toBeVisible();
  expect(wedding().getByText("Lotus Hall")).toBeVisible();
  expect(invitation.getByText("We met at a concert.")).toBeVisible();
  expect(
    screen.getByRole("region", { name: "Our moments" }).querySelectorAll("img"),
  ).toHaveLength(3);
  expect(
    screen
      .getByRole("region", { name: "Our moments" })
      .querySelector("figcaption"),
  ).toBeNull();
  vi.restoreAllMocks();
});

it("uses the private draft media route for saved album photos", () => {
  const draftId = "ed000000-0000-4000-8000-000000000001";
  const assetId = "ed000000-0000-4000-8000-000000000002";
  const invitation = {
    ...templeSample,
    gallery: [
      { src: privatePhotoReference(assetId), alt: "Our first dance" },
      { src: "https://example.com/remote.webp", alt: "Remote photograph" },
    ],
  };
  const { rerender } = render(
    <TempleInvitation
      invitation={invitation}
      privateDraftId={draftId}
      playIntro={false}
    />,
  );
  const album = within(screen.getByRole("region", { name: "Our moments" }));
  expect(album.getByRole("img", { name: "Our first dance" })).toHaveAttribute(
    "src",
    draftMediaPath(draftId, assetId),
  );
  expect(album.getAllByRole("img")).toHaveLength(1);
  rerender(<TempleInvitation invitation={invitation} playIntro={false} />);
  expect(
    screen.queryByRole("region", { name: "Our moments" }),
  ).not.toBeInTheDocument();
});
