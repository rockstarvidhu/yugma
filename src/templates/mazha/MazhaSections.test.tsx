import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  invitationDraftSchema,
  invitationSchema,
} from "@/lib/invitation-schema";
import { MazhaSections } from "./MazhaSections";
import { mazhaAssets } from "./assets";
import { mazhaSample } from "./sample";

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const [haldi, mehendi, wedding, reception] = mazhaSample.events;
const custom = {
  ...wedding,
  id: "tea",
  title: "Family tea",
  motif: undefined,
  venue: {
    name: "The Courtyard",
    address: "Fictional garden near the river, Kerala",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Courtyard",
  },
};

describe("Mazha ceremonies", () => {
  it.each([
    [[wedding], ["Wedding"]],
    [
      [wedding, reception],
      ["Wedding", "Reception"],
    ],
    [
      [wedding, mehendi, reception],
      ["Wedding", "Mehendi", "Reception"],
    ],
    [
      [haldi, mehendi, wedding, reception],
      ["Haldi", "Mehendi", "Wedding", "Reception"],
    ],
    [
      [reception, custom, wedding],
      ["Reception", "Family tea", "Wedding"],
    ],
  ] as const)(
    "renders only configured ceremonies in Studio order",
    (events, titles) => {
      const invitation = invitationSchema.parse({ ...mazhaSample, events });
      render(<MazhaSections invitation={invitation} open={false} rehearsal />);
      const timeline = within(
        screen.getByRole("region", { name: "The Festivities" }),
      );
      const rows = timeline.getAllByRole("listitem");
      expect(
        rows.map((row) => within(row).getByRole("heading").textContent),
      ).toEqual(titles);
      expect(rows.every((row) => row.hasAttribute("data-mazha-reveal"))).toBe(
        true,
      );
      expect(
        timeline.getByText("All times in Asia/Kolkata"),
      ).toBeInTheDocument();

      const sourceByTitle: Record<string, string> = {
        Haldi: mazhaAssets.haldi,
        Mehendi: mazhaAssets.mehendi,
        Wedding: mazhaAssets.wedding,
        Reception: mazhaAssets.reception,
        "Family tea": mazhaAssets.sprig,
      };
      for (const row of rows) {
        const title = within(row).getByRole("heading").textContent ?? "";
        expect(row.querySelector("img")).toHaveAttribute(
          "src",
          sourceByTitle[title],
        );
      }

      if (events.some(({ id }) => id === custom.id)) {
        expect(
          timeline.getByRole("link", { name: "Directions for The Courtyard" }),
        ).toHaveAttribute("href", custom.venue.mapsUrl);
      }
    },
  );

  it("omits intentionally disabled art and empty optional photo sections", () => {
    const invitation = invitationSchema.parse({
      ...mazhaSample,
      events: [{ ...custom, motif: "none" }],
      closingNote: undefined,
      rsvp: { enabled: false },
    });
    render(<MazhaSections invitation={invitation} open={false} rehearsal />);
    const ceremony = within(
      screen.getByRole("region", { name: "The Festivities" }),
    ).getByRole("listitem");
    expect(ceremony.querySelector(".mazha-event-art")).toBeNull();
    expect(document.querySelector(".mazha-gallery")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Try RSVP" }),
    ).not.toBeInTheDocument();
  });

  it("allows empty drafts and retains the completed invitation requirement", () => {
    expect(invitationDraftSchema.safeParse({ events: [] }).success).toBe(true);
    expect(
      invitationSchema.safeParse({ ...mazhaSample, events: [] }).success,
    ).toBe(false);
  });
});
