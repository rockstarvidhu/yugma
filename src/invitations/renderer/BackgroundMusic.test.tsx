import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BackgroundMusic } from "./BackgroundMusic";
import { InvitationRenderer } from "./InvitationRenderer";
import { createTemplateRegistry } from "@/templates/registry";
import { shellDemoInvitation } from "@/templates/internal/demo-invitation";
import { invitationDraftSchema } from "@/lib/invitation-schema";

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    Object.defineProperty(this, "paused", { configurable: true, value: false });
    this.dispatchEvent(new Event("playing"));
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    Object.defineProperty(this, "paused", { configurable: true, value: true });
    this.dispatchEvent(new Event("pause"));
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("attempts autoplay, loops, and only changes the icon on media events", () => {
  const { container } = render(
    <BackgroundMusic src="/media/soundtracks/test.m4a" />,
  );
  const audio = container.querySelector("audio")!;
  expect(audio).toHaveAttribute("preload", "none");
  expect(audio).toHaveAttribute("loop");
  expect(audio.volume).toBeCloseTo(0.015);
  fireEvent.click(
    screen.getByRole("button", { name: "Pause background music" }),
  );
  audio.currentTime = 5;
  fireEvent.click(document.body);
  expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
  expect(
    screen.getByRole("button", { name: "Play background music" }),
  ).toBeVisible();
  fireEvent.click(
    screen.getByRole("button", { name: "Play background music" }),
  );
  expect(audio.currentTime).toBe(5);
  expect(
    screen.getByRole("button", { name: "Pause background music" }),
  ).toBeVisible();
});

it("stays playable after an autoplay rejection and retries a failed load on demand", async () => {
  vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(
    new DOMException("User activation required", "NotAllowedError"),
  );
  const load = vi
    .spyOn(HTMLMediaElement.prototype, "load")
    .mockImplementation(() => {});
  const { container } = render(
    <BackgroundMusic src="/media/soundtracks/test.m4a" />,
  );
  await screen.findByRole("button", { name: "Play background music" });
  fireEvent.error(container.querySelector("audio")!);
  expect(load).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByRole("button", { name: "Play background music" }),
  );
  expect(load).toHaveBeenCalledOnce();
  expect(
    screen.getByRole("button", { name: "Pause background music" }),
  ).toBeVisible();
});

it("installs trusted-input fallback only for a policy rejection and removes it when playback starts", async () => {
  const add = vi.spyOn(document, "addEventListener");
  const remove = vi.spyOn(document, "removeEventListener");
  let rejectAutoplay!: (error: DOMException) => void;
  vi.mocked(HTMLMediaElement.prototype.play).mockImplementationOnce(
    () =>
      new Promise((_, reject) => {
        rejectAutoplay = reject;
      }),
  );
  render(<BackgroundMusic src="/media/soundtracks/test.m4a" />);
  const onTouchEnd = () => add.mock.calls.find(([type]) => type === "touchend");
  expect(onTouchEnd()).toBeUndefined();
  await act(async () =>
    rejectAutoplay(new DOMException("Blocked", "NotAllowedError")),
  );
  const listener = onTouchEnd()?.[1];
  expect(listener).toBeDefined();
  fireEvent.touchEnd(document.body);
  expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
  fireEvent.click(
    screen.getByRole("button", { name: "Play background music" }),
  );
  await waitFor(() =>
    expect(remove).toHaveBeenCalledWith("touchend", listener, true),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Pause background music" }),
  );
  expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
});

it("does not arm automatic input retries after a non-policy playback failure", async () => {
  const add = vi.spyOn(document, "addEventListener");
  vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(
    new DOMException("Media unavailable", "NotSupportedError"),
  );
  await act(async () => {
    render(<BackgroundMusic src="/media/soundtracks/test.m4a" />);
  });
  expect(add.mock.calls.some(([type]) => type === "touchend")).toBe(false);
  expect(
    screen.getByRole("button", { name: "Play background music" }),
  ).toBeVisible();
});

it("renders a single persistent audio element, outside the remounting presentation", () => {
  const registry = createTemplateRegistry([
    {
      id: "test",
      Component: () => <p>Invitation content</p>,
      defaultSoundtrack: { src: "/media/soundtracks/test.m4a" },
    },
  ]);
  const props = {
    registry,
    templateId: "test",
    invitation: shellDemoInvitation,
  };
  const { container, rerender } = render(<InvitationRenderer {...props} />);
  const audio = container.querySelector("audio");
  expect(audio).toHaveAttribute("src", "/media/soundtracks/test.m4a");
  rerender(<InvitationRenderer {...props} presentationKey={1} />);
  expect([...container.querySelectorAll("audio")]).toEqual([audio]);
  rerender(
    <InvitationRenderer
      {...props}
      invitation={{ ...props.invitation, music: { enabled: false } }}
    />,
  );
  expect(container.querySelector("audio")).toBeNull();
  rerender(<InvitationRenderer {...props} embedded />);
  expect(container.querySelector("audio")).toBeNull();
});

it("requires local authorisation for the private review track and rejects draft track URLs", () => {
  const registry = createTemplateRegistry([
    {
      id: "test",
      Component: () => null,
      defaultSoundtrack: { src: "/dev/invitation-audio", localReview: true },
    },
  ]);
  const props = {
    registry,
    templateId: "test",
    invitation: shellDemoInvitation,
  };
  const { container, rerender } = render(<InvitationRenderer {...props} />);
  expect(container.querySelector("audio")).toBeNull();
  rerender(<InvitationRenderer {...props} localSoundtrack />);
  expect(container.querySelector("audio")).toHaveAttribute(
    "src",
    "/dev/invitation-audio",
  );
  expect(
    invitationDraftSchema.safeParse({ music: { enabled: false } }).success,
  ).toBe(true);
  expect(
    invitationDraftSchema.safeParse({
      music: { enabled: true, src: "https://example.test/a.mp3" },
    }).success,
  ).toBe(false);
});

it("arms playback only for the invitation opening and keeps a single player through the reveal", async () => {
  const activationRef = { current: null as (() => void) | null };
  const props = { src: "/dev/mazha-audio", activationRef };
  const { container, rerender } = render(
    <BackgroundMusic {...props} showControls={false} />,
  );
  const media = container.querySelector("audio");
  expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  expect(screen.queryByRole("button")).toBeNull();

  await act(async () => activationRef.current?.());
  expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
  rerender(<BackgroundMusic {...props} showControls />);
  expect(container.querySelector("audio")).toBe(media);
  expect(
    screen.getByRole("button", { name: "Pause background music" }),
  ).toBeVisible();
  fireEvent.click(
    screen.getByRole("button", { name: "Pause background music" }),
  );
  act(() => activationRef.current?.());
  expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
});

it("leaves a blocked opening silent until the guest explicitly retries", async () => {
  const add = vi.spyOn(document, "addEventListener");
  const activationRef = { current: null as (() => void) | null };
  vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(
    new DOMException("Blocked", "NotAllowedError"),
  );
  render(
    <BackgroundMusic src="/dev/mazha-audio" activationRef={activationRef} />,
  );
  await act(async () => activationRef.current?.());
  expect(add.mock.calls.some(([type]) => type === "touchend")).toBe(false);
  fireEvent.click(
    screen.getByRole("button", { name: "Play background music" }),
  );
  expect(
    screen.getByRole("button", { name: "Pause background music" }),
  ).toBeVisible();
});

it("keeps an intentional pause across Mazha remounts until the guest chooses play", async () => {
  const activationRef = { current: null as (() => void) | null };
  const key = "yugma:invitation-music:pause-test";
  const props = {
    src: "/dev/mazha-audio",
    activationRef,
    preferenceKey: "pause-test",
  };
  try {
    const first = render(<BackgroundMusic {...props} />);
    await act(async () => activationRef.current?.());
    fireEvent.click(
      screen.getByRole("button", { name: "Pause background music" }),
    );
    first.unmount();

    render(<BackgroundMusic {...props} />);
    await act(async () => activationRef.current?.());
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual({
      paused: true,
      muted: false,
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Play background music" }),
    );
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
  } finally {
    localStorage.removeItem(key);
  }
});

it("honors a saved mute preference without loading audio and clears it on explicit play", async () => {
  const activationRef = { current: null as (() => void) | null };
  const key = "yugma:invitation-music:mute-test";
  localStorage.setItem(key, JSON.stringify({ paused: false, muted: true }));
  try {
    const { container } = render(
      <BackgroundMusic
        src="/dev/mazha-audio"
        activationRef={activationRef}
        preferenceKey="mute-test"
      />,
    );
    await act(async () => activationRef.current?.());
    const audio = container.querySelector("audio");
    expect(audio?.muted).toBe(true);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "Play background music" }),
    );
    expect(audio?.muted).toBe(false);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual({
      paused: false,
      muted: false,
    });
  } finally {
    localStorage.removeItem(key);
  }
});

it("loads optional manual music only on its own control and fades a pause", async () => {
  vi.useFakeTimers({
    toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"],
  });
  const load = vi
    .spyOn(HTMLMediaElement.prototype, "load")
    .mockImplementation(() => {});
  try {
    const { container, unmount } = render(
      <BackgroundMusic src="/dev/noor-audio" manual loop={false} />,
    );
    const audio = container.querySelector("audio")!;
    expect(audio).not.toHaveAttribute("src");
    expect(audio).not.toHaveAttribute("loop");
    fireEvent.click(document.body);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "Play background music" }),
    );
    expect(audio).toHaveAttribute("src", "/dev/noor-audio");
    await act(() => vi.advanceTimersByTimeAsync(1600));
    expect(audio.volume).toBeCloseTo(0.32);
    fireEvent.click(
      screen.getByRole("button", { name: "Pause background music" }),
    );
    await act(() => vi.advanceTimersByTimeAsync(160));
    expect(audio.paused).toBe(false);
    expect(audio.volume).toBeLessThan(0.3);
    await act(() => vi.advanceTimersByTimeAsync(180));
    expect(audio.paused).toBe(true);
    fireEvent.click(document.body);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
    unmount();
    expect(audio).not.toHaveAttribute("src");
    expect(load).toHaveBeenCalledOnce();
  } finally {
    vi.useRealTimers();
  }
});

it.each([
  ["all-of-us", "new-killukil"],
  ["wedding-issue", "mast-magan"],
  ["after-hours", "dandelions"],
  ["scribbled-with-love", "aankhon-mein-teri"],
  ["wedding-gazette", "kilukil-pambaram"],
  ["contact-sheet", "nee-neeli-kannullona"],
  ["under-the-same-sky", "kudmayi"],
  ["the-long-way", "kabira-encore"],
])(
  "starts %s only when the invitation opens and respects silent and editor modes",
  (templateId, track) => {
    const props = {
      templateId,
      invitation: { ...shellDemoInvitation, music: { enabled: true } },
    };
    const { container, rerender } = render(<InvitationRenderer {...props} />);
    const opener = () =>
      screen.queryByRole("button", { name: "Open Invitation" });
    expect(container.querySelector("audio")).toHaveAttribute(
      "src",
      "/media/soundtracks/" + track + ".mp3",
    );
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    fireEvent.click(opener()!);
    expect(opener()).toBeNull();
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
    rerender(<InvitationRenderer {...props} embedded />);
    expect(opener()).toBeNull();
    expect(container.querySelector("audio")).toBeNull();
    rerender(
      <InvitationRenderer
        {...props}
        invitation={{ ...shellDemoInvitation, music: { enabled: false } }}
      />,
    );
    expect(opener()).toBeVisible();
    expect(container.querySelector("audio")).toBeNull();
  },
);
