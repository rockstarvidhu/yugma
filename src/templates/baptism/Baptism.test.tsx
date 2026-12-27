import {
  act,
  render,
  screen,
  within,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { it, expect, afterEach, vi } from "vitest";
import { BaptismDemo as Demo, BaptismPreviewEditor } from "./BaptismDemo";
import { Baptism } from "./Baptism";
import { invitationSchema } from "@/lib/invitation-schema";
import { preparePhotoPreview } from "@/lib/media/prepare-photo";
import { readEditorSnapshot } from "@/lib/studio/draft-fields";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/lib/media/prepare-photo", () => ({ preparePhotoPreview: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
function mockPageSound() {
  return vi
    .spyOn(HTMLMediaElement.prototype, "play")
    .mockResolvedValue(undefined);
}

it("personalises the demo and previews a photo without signing in", async () => {
  mockPageSound();
  const photo = new File(["photo"], "theo.png", { type: "image/png" });
  vi.mocked(preparePhotoPreview).mockResolvedValueOnce({
    file: photo,
    src: "blob:theo",
  });
  const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  render(<BaptismPreviewEditor />);
  fireEvent.change(screen.getByLabelText(/baby.s name/i), {
    target: { value: "Theo" },
  });
  fireEvent.change(screen.getByLabelText("Son or daughter"), {
    target: { value: "son" },
  });
  fireEvent.click(screen.getByRole("button", { name: /photo gallery/i }));
  fireEvent.change(screen.getByLabelText("Baby photo"), {
    target: { files: [photo] },
  });
  await waitFor(() => expect(screen.getByText("theo.png")).toBeVisible());
  const book = within(
    screen.getByRole("region", { name: "Live invitation preview" }),
  );
  expect(book.getByText("Theo")).toBeVisible();
  fireEvent.click(book.getByText("Open invitation"));
  expect(book.getByText("of our son")).toBeVisible();
  expect(book.getByAltText("Baby portrait")).toHaveAttribute(
    "src",
    "blob:theo",
  );
  vi.spyOn(window, "confirm").mockReturnValueOnce(true);
  fireEvent.click(screen.getByRole("button", { name: "Reset to Sample" }));
  vi.mocked(window.confirm).mockRestore();
  expect(book.getByText("Grace Loraine")).toBeVisible();
  expect(revoke).toHaveBeenCalledWith("blob:theo");
});

it("opens, zooms and turns through the baptism book", () => {
  vi.useFakeTimers();
  const sound = mockPageSound();
  const { container } = render(<Demo />);
  expect(sound).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Open invitation"));
  expect(sound.mock.contexts[0]).toHaveAttribute(
    "src",
    "/media/soundtracks/baptism-minnaminni.mp3",
  );
  sound.mockClear();
  const region = screen.getByRole("region");
  fireEvent.wheel(region, { deltaY: 50 });
  expect(container.querySelector(".lb-book")?.getAttribute("data-focus")).toBe(
    "true",
  );
  const page = screen.getByRole("article");
  fireEvent.touchStart(page, { touches: [{ clientX: 250, clientY: 80 }] });
  fireEvent.touchEnd(page, {
    touches: [],
    changedTouches: [{ clientX: 50, clientY: 110 }],
  });
  expect(
    within(screen.getByRole("article")).getByText("Geo & Elizabeth"),
  ).toBeVisible();
  const leaf = container.querySelector(".lb-turn");
  expect(leaf).toHaveAttribute("data-forward", "true");
  expect(sound).toHaveBeenCalledTimes(1);
  act(() => {
    vi.advanceTimersByTime(700);
  });
  expect(container.querySelector(".lb-turn")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Page turn sound" }));
  fireEvent.click(screen.getByLabelText("Next page"));
  expect(screen.getByRole("heading", { name: "Our Family" })).toBeVisible();
  const photos = screen.getAllByRole("img");
  expect(sound).toHaveBeenCalledTimes(1);
  expect(photos).toHaveLength(4);
  expect(new Set(photos.map((photo) => photo.getAttribute("src"))).size).toBe(
    4,
  );
  for (const title of [/St. Mary.s Basilica/, "Thank you"]) {
    fireEvent.click(screen.getByLabelText("Next page"));
    screen.getByText(title);
  }
  const finalPage = within(screen.getByRole("article"));
  expect(finalPage.getByText("With love from")).toBeVisible();
  expect(finalPage.getByText("Geo & Elizabeth")).toHaveClass("lb-parents-name");
  fireEvent.click(screen.getByText("Read again"));
  screen.getByText("Open invitation");
});

it("uses an upward mobile swipe to zoom without leaving the countdown", () => {
  mockPageSound();
  const { container } = render(<Demo />);
  fireEvent.click(screen.getByText("Open invitation"));
  const region = screen.getByRole("region");
  expect(region).toHaveAttribute("data-stage", "spread");
  expect(
    screen.getByAltText(/sample photo of a sleeping newborn/i),
  ).toBeVisible();
  fireEvent.touchStart(region, { touches: [{ clientX: 140, clientY: 300 }] });
  fireEvent.touchEnd(region, {
    touches: [],
    changedTouches: [{ clientX: 135, clientY: 210 }],
  });
  expect(region).toHaveAttribute("data-stage", "page");
  expect(container.querySelector(".lb-left")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  expect(
    screen.getByRole("group", { name: "Time until the ceremony" }),
  ).toBeVisible();
  fireEvent.keyDown(region, { key: "ArrowRight" });
  expect(screen.getByText("Geo & Elizabeth")).toBeVisible();
});

it("renders saved customer copy and media and clamps the zoned countdown at zero", () => {
  mockPageSound();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2027-05-16T04:29:58Z"));
  const { snapshot } = readEditorSnapshot(
    {
      babyName: "Theo",
      baptismChild: "son",
      baptismCopy: {
        heroTitle: "Holy Baptism",
        countdownComplete: "Today we celebrate!",
        thanksTitle: "See you soon",
      },
      couple: { partnerOne: "Geo", partnerTwo: "Elizabeth" },
      welcomeNote: "Celebrate with our family.",
      closingNote: "We look forward to seeing you.",
      timeZone: "Asia/Kolkata",
      events: [
        {
          id: "baptism",
          title: "Ceremony",
          venue: { name: "St. Anne Church", address: "Kochi" },
        },
      ],
    },
    { baptism: "2027-05-16T10:00" },
  );
  const invitation = invitationSchema.parse(snapshot);
  render(
    <Baptism
      invitation={invitation}
      publishedCover={{ src: "/i/theo/cover", alt: "Theo portrait" }}
      publishedGallery={[
        {
          src: "/i/theo/photo/gallery-0",
          alt: "Theo with parents",
          caption: "Our first family photo",
        },
      ]}
    />,
  );
  expect(screen.getByText("Theo")).toBeVisible();
  fireEvent.click(screen.getByText("Open invitation"));
  expect(screen.getByText("Holy Baptism")).toBeVisible();
  expect(screen.getByText("of our son")).toBeVisible();
  expect(screen.getByAltText("Theo portrait")).toHaveAttribute(
    "src",
    "/i/theo/cover",
  );
  const countdown = screen.getByRole("group", {
    name: "Time until the ceremony",
  });
  expect(countdown).toHaveTextContent("02Secs");
  act(() => {
    vi.advanceTimersByTime(3000);
  });
  expect(countdown).toHaveTextContent("00Days00Hours00Mins00Secs");
  expect(screen.getByText("Today we celebrate!")).toBeVisible();
  const navigation = within(
    screen.getByRole("navigation", { name: "Book pages" }),
  );
  expect(navigation.getAllByRole("button")).toHaveLength(2);
  expect(navigation.getByRole("button", { name: "Back" })).toBeVisible();
  fireEvent.click(navigation.getByRole("button", { name: "Read invitation" }));
  const next = navigation.getByRole("button", { name: "Next page" });
  fireEvent.click(next);
  expect(screen.getByText("Celebrate with our family.")).toBeVisible();
  fireEvent.click(next);
  expect(screen.getByAltText("Theo with parents")).toBeVisible();
  expect(screen.getByText("Our first family photo")).toBeVisible();
  fireEvent.click(next);
  expect(screen.getByText("St. Anne Church")).toBeVisible();
  expect(screen.getByRole("link", { name: /get directions/i })).toHaveAttribute(
    "href",
    expect.stringContaining("Kochi"),
  );
  fireEvent.click(next);
  expect(screen.getByText("See you soon")).toBeVisible();
  expect(screen.getByText("We look forward to seeing you.")).toBeVisible();
});

it("shows the short demo countdown and gesture hints at the right stages", () => {
  mockPageSound();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-14T09:30:00Z"));
  render(<Demo />);
  fireEvent.click(screen.getByText("Open invitation"));
  expect(screen.getByText("Scroll down to zoom")).toBeInTheDocument();
  expect(screen.queryByText("Swipe left to turn")).not.toBeInTheDocument();
  expect(
    screen.getByRole("group", { name: "Time until the ceremony" }),
  ).toHaveTextContent("21Days03Hours30Mins00Secs");
  fireEvent.wheel(screen.getByRole("region"), { deltaY: 45 });
  expect(screen.queryByText("Scroll down to zoom")).not.toBeInTheDocument();
  expect(screen.getByText("Swipe left to turn")).toBeInTheDocument();
});

it("opens each album image in a viewer and keeps photo navigation on the album page", () => {
  mockPageSound();
  render(<Demo />);
  fireEvent.click(screen.getByText("Open invitation"));
  fireEvent.wheel(screen.getByRole("region"), { deltaY: 45 });
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));

  const thumbnails = within(screen.getByRole("article")).getAllByRole(
    "button",
    { name: /^Preview photo/ },
  );
  expect(thumbnails).toHaveLength(4);
  for (const thumbnail of thumbnails) {
    const src = within(thumbnail).getByRole("img").getAttribute("src");
    fireEvent.click(thumbnail);
    const preview = screen.getByRole("dialog", { name: "Photo preview" });
    expect(within(preview).getByRole("img")).toHaveAttribute("src", src);
    fireEvent.keyDown(preview, { key: "ArrowRight" });
    expect(within(preview).getByRole("img")).not.toHaveAttribute("src", src);
    fireEvent.keyDown(preview, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("article")).getByRole("heading", {
        name: "Our Family",
      }),
    ).toBeVisible();
  }
});
