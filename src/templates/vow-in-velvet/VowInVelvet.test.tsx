import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { VowInVelvet } from "./VowInVelvet";
import { createPhotoboothDemo } from "./content";

vi.mock("next/font/google", () => ({
  Cormorant_Garamond: () => ({ variable: "body" }),
  Pinyon_Script: () => ({ variable: "script" }),
}));

afterEach(cleanup);
function openVelvet() {
  const invitation = screen.getByRole("region", { name: "Wedding invitation" });
  invitation.scrollTo = vi.fn();
  fireEvent.click(screen.getByRole("button", { name: "Press the button" }));
  fireEvent.click(screen.getByRole("button", { name: "Open invitation" }));
}

it("keeps the date on the hero, family details in the story and directions at the events", () => {
  const invitation = { ...createPhotoboothDemo(), music: { enabled: false } };
  const { container } = render(
    <VowInVelvet demoPhotos invitation={invitation} />,
  );
  openVelvet();
  expect(container.querySelector(".bp-announcement time")).toHaveAttribute(
    "datetime",
    invitation.events[0].startsAt,
  );
  expect(container.querySelector(".bp-announcement")).not.toHaveTextContent(
    /Courtyard|Schedule|Directions/,
  );
  const story = screen.getByRole("region", { name: "Our Story" });
  expect(story).toHaveTextContent("D/o Geetha");
  expect(story).toHaveTextContent("S/o Priya");
  const album = screen.getByRole("region", { name: "Our Photo Album" });
  function source(img: HTMLElement) {
    const url = new URL(img.getAttribute("src")!, window.location.href);
    return url.searchParams.get("url") ?? url.pathname;
  }
  const sources = within(album).getAllByRole("img").map(source);
  expect(sources).toHaveLength(3);
  expect(story.querySelectorAll("img")).toHaveLength(2);
  for (const img of story.querySelectorAll("img")) {
    expect(sources).toContain(source(img));
  }
  expect(
    screen.getAllByRole("link", { name: /location in Google Maps/ }),
  ).toHaveLength(2);
  expect(screen.queryByText(/Copy address/)).toBeNull();
});

it("never mixes demo faces into partial or failed uploads", () => {
  const invitation = { ...createPhotoboothDemo(), music: { enabled: false } };
  const { container } = render(
    <VowInVelvet
      demoPhotos
      invitation={invitation}
      publishedPhotos={{
        galleryPortrait: { src: "/custom.webp", alt: "Client photo" },
      }}
    />,
  );
  openVelvet();
  fireEvent.error(screen.getByRole("img", { name: "Client photo" }));
  expect(container.querySelector('img[src*="pexels-"]')).toBeNull();
});
