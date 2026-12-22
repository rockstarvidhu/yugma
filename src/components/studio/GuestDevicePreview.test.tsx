import { NoorInvitation } from "@/templates/noor/NoorInvitation";
import { noorDemoPhotos, noorSample } from "@/templates/noor/sample";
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
  // An about:blank frame may finish loading before React attaches its ref.
  expect(frame.width).toBe("390");
  expect(frame.contentDocument?.querySelector("h1")?.textContent).toBe("Nina");
  const heading = frame.contentDocument?.querySelector("h1");
  fireEvent.load(frame);
  expect(frame.contentDocument?.querySelector("h1")).toBe(heading);
  rerender(device("Dev"));
  expect(frame.width).toBe("390");
  expect(frame.closest("[inert]")).toBeNull();
  expect(frame.height).toBe("844");
  expect(frame.contentDocument?.querySelector("h1")?.textContent).toBe("Dev");
  expect(
    frame.contentDocument?.querySelectorAll(".yugma-demo-watermark"),
  ).toHaveLength(1);
});

it("renders Noor in the phone without waiting for a second load event", () => {
  class Observer {
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal("ResizeObserver", Observer);
  render(
    <GuestDevicePreview title="Noor">
      <NoorInvitation invitation={noorSample} demoPhotos={noorDemoPhotos} />
    </GuestDevicePreview>,
  );
  const phone = screen.getByTitle("Noor mobile preview") as HTMLIFrameElement;
  const body = phone.contentDocument?.body;
  expect(body?.textContent).toContain(noorSample.couple.partnerOne);
  expect(body?.textContent).toContain(noorSample.couple.partnerTwo);
  expect(body?.querySelector(".nr-scene")).toBeTruthy();
});
