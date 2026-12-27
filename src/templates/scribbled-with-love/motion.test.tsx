import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ScribbledWithLove } from "./ScribbledWithLove";
import { scribbledSample } from "./sample";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it("settles the opening on reduced motion, schedules remeasurement on resize and releases its observers on unmount", () => {
  const media = new EventTarget();
  vi.stubGlobal("matchMedia", () => Object.assign(media, { matches: false }));
  const stopResize = vi.fn(),
    stopEntry = vi.fn();
  let resize: () => void = () => {};
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(cb: () => void) {
        resize = cb;
      }
      observe() {}
      disconnect = stopResize;
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect = stopEntry;
    },
  );
  const schedule = vi.fn(() => 42),
    cancel = vi.fn();
  vi.stubGlobal("requestAnimationFrame", schedule);
  vi.stubGlobal("cancelAnimationFrame", cancel);
  const remove = vi.spyOn(window, "removeEventListener");
  const { container, unmount } = render(
    <ScribbledWithLove
      invitation={{ ...scribbledSample, music: { enabled: false } }}
    />,
  );
  expect(schedule).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Open Invitation" }));
  expect(schedule).toHaveBeenCalled();
  const scheduled = schedule.mock.calls.length;
  act(() => {
    resize();
    resize();
  });
  expect(schedule).toHaveBeenCalledTimes(scheduled);
  act(() =>
    media.dispatchEvent(Object.assign(new Event("change"), { matches: true })),
  );
  expect(container.querySelector(".swl-invitation")).toHaveAttribute(
    "data-swl-opening",
    "done",
  );
  for (const scene of container.querySelectorAll("[data-swl-reveal]"))
    expect(scene).toHaveAttribute("data-swl-entered");
  unmount();
  expect(stopResize).toHaveBeenCalledOnce();
  expect(stopEntry).toHaveBeenCalledOnce();
  expect(cancel).toHaveBeenCalledWith(42);
  expect(remove).toHaveBeenCalledWith("scroll", expect.any(Function));
  expect(remove).toHaveBeenCalledWith("resize", expect.any(Function));
});
