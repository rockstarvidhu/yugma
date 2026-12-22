import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GuestDevicePreview } from "./GuestDevicePreview";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("keeps edits in the watermarked frame inside one interactive phone", () => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  const device = (name: string) => (
    <GuestDevicePreview title="Invitation">
      <h1>{name}</h1>
    </GuestDevicePreview>
  );
  const { rerender } = render(device("Nina"));
  const frame = screen.getByTitle(
    "Invitation mobile preview",
  ) as HTMLIFrameElement;
  fireEvent.load(frame);
  expect(frame.width).toBe("390");
  expect(frame.contentDocument?.querySelector("h1")?.textContent).toBe("Nina");
  rerender(device("Dev"));
  expect(frame.width).toBe("390");
  expect(frame.closest("[inert]")).toBeNull();
  expect(frame.height).toBe("844");
  expect(frame.contentDocument?.querySelector("h1")?.textContent).toBe("Dev");
  expect(
    frame.contentDocument?.querySelectorAll(".yugma-demo-watermark"),
  ).toHaveLength(1);
});
