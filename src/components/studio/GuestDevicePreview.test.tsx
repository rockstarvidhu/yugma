import { NoorInvitation } from "@/templates/noor/NoorInvitation";
import { noorDemoPhotos, noorSample } from "@/templates/noor/sample";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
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

it("scrolls Noor down and back inside the phone without resetting on edits", async () => {
  class Observer {
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", Observer);
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  const device = (section: string, navigation: number, name = "Nina") => (
    <GuestDevicePreview
      title="Noor"
      templateKey="noor"
      section={section}
      navigation={navigation}
    >
      <NoorInvitation
        invitation={{
          ...noorSample,
          couple: { ...noorSample.couple, partnerOne: name },
        }}
        demoPhotos={noorDemoPhotos}
      />
    </GuestDevicePreview>
  );
  const { rerender } = render(device("couple", 0));
  const doc = (screen.getByTitle("Noor mobile preview") as HTMLIFrameElement)
    .contentDocument!;
  const viewport = doc.querySelector<HTMLElement>(".guest-device-content")!;
  const scroll = vi.fn();
  viewport.scrollTo = scroll;
  const venue = doc.querySelector<HTMLElement>(".nr-venue")!;
  venue.getBoundingClientRect = () => new DOMRect(0, 1820, 390, 844);
  rerender(device("venue", 1));
  await waitFor(() =>
    expect(scroll).toHaveBeenLastCalledWith({ top: 1820, behavior: "smooth" }),
  );
  rerender(device("venue", 1, "Nina Grace"));
  await new Promise(requestAnimationFrame);
  expect(scroll).toHaveBeenCalledTimes(1);
  rerender(device("venue", 2));
  await waitFor(() => expect(scroll).toHaveBeenCalledTimes(2));
  rerender(device("couple", 3));
  await waitFor(() =>
    expect(scroll).toHaveBeenLastCalledWith({ top: 0, behavior: "smooth" }),
  );
});

it("waits for an inner invitation frame and respects reduced motion", async () => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  render(
    <GuestDevicePreview
      title="After Hours"
      templateKey="after-hours"
      section="celebrations"
    >
      <iframe title="Inner" />
    </GuestDevicePreview>,
  );
  const doc = (
    screen.getByTitle("After Hours mobile preview") as HTMLIFrameElement
  ).contentDocument!;
  const inner = doc.querySelector("iframe")!;
  const page = inner.contentDocument!;
  const scroll = vi.fn();
  page.documentElement.scrollTo = scroll;
  fireEvent.load(inner);
  await new Promise(requestAnimationFrame);
  const scene = page.createElement("section");
  scene.id = "programme";
  scene.getBoundingClientRect = () => new DOMRect(0, 930, 390, 844);
  page.body.append(scene);
  await waitFor(() =>
    expect(scroll).toHaveBeenCalledWith({ top: 930, behavior: "instant" }),
  );
});

it("centres only the selected photo and stays still across framing changes", async () => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  const view = (src: string, zoom: number) => (
    <GuestDevicePreview
      title="Album"
      templateKey="noor"
      section="photos"
      photo={{ src, alt: "Editing", focalPosition: { x: 0.3, y: 0.5, zoom } }}
    >
      <NoorInvitation invitation={noorSample} demoPhotos={noorDemoPhotos} />
    </GuestDevicePreview>
  );
  const { rerender } = render(view("/waiting", 1));
  const doc = (screen.getByTitle("Album mobile preview") as HTMLIFrameElement)
    .contentDocument!;
  const viewport = doc.querySelector<HTMLElement>(".guest-device-content")!;
  const scroll = vi.fn();
  viewport.scrollTo = scroll;
  Object.defineProperty(viewport, "clientHeight", { value: 600 });
  const images = viewport.querySelectorAll<HTMLImageElement>(".nr-gallery img");
  images[0].getBoundingClientRect =
    images[0].parentElement!.getBoundingClientRect = () =>
      new DOMRect(0, 500, 300, 200);
  images[1].getBoundingClientRect =
    images[1].parentElement!.getBoundingClientRect = () =>
      new DOMRect(0, 1500, 300, 200);
  await new Promise(requestAnimationFrame);
  expect(doc.querySelector('img[src="/waiting"]')).toBeNull();
  images[1].src =
    window.location.origin + "/_next/image?url=%2Fchosen.jpg&w=640&q=75";
  rerender(view("/chosen.jpg", 1));
  await waitFor(() =>
    expect(scroll).toHaveBeenLastCalledWith({ top: 1300, behavior: "instant" }),
  );
  rerender(view("/chosen.jpg", 1.5));
  await new Promise(requestAnimationFrame);
  expect(scroll).toHaveBeenCalledTimes(1);
  rerender(view(images[0].getAttribute("src")!, 1));
  await waitFor(() =>
    expect(scroll).toHaveBeenLastCalledWith({ top: 300, behavior: "instant" }),
  );
});
