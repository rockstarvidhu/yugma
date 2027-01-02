import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InvitationRenderer } from "@/invitations/renderer/InvitationRenderer";
import {
  invitationDraftSchema,
  invitationSchema,
} from "@/lib/invitation-schema";
import { readEditorSnapshot } from "@/lib/studio/draft-fields";
import { templateRegistry } from "../registry";
import { scribbledSample } from "./sample";
import { ScribbledDemo } from "./ScribbledDemo";

afterEach(cleanup);

describe("Scribbled With Love", () => {
  it("keeps the public demo free of storefront links", () => {
    render(<ScribbledDemo editHref="/create/scribbled-with-love" />);
    expect(
      screen.queryByText(/^(YUGMA invitations|Try Your Details)$/i),
    ).toBeNull();
  });

  it("lists the demo without configuring a commercial price", () => {
    expect(
      templateRegistry.get("scribbled-with-love")?.listing?.price,
    ).toBeUndefined();
    expect(templateRegistry.get("scribbled-with-love")?.listing?.demoUrl).toBe(
      "/demo/scribbled-with-love",
    );
    expect(templateRegistry.get("noor")?.listing?.price).toBeDefined();
  });

  it("preserves independently editable content through the canonical draft contract", () => {
    const photo = {
      src: "https://example.com/media/invitations/detail.webp",
      alt: "Hands",
      focalPosition: { x: 0.4, y: 0.8 },
    };
    const data = {
      ...scribbledSample,
      scribbled: {
        ...scribbledSample.scribbled,
        photos: { storyDetail: photo },
      },
    };
    const { snapshot } = readEditorSnapshot(data, {});
    const draft = invitationDraftSchema.parse(
      JSON.parse(JSON.stringify(snapshot)),
    );
    expect(draft.scribbled?.photos?.storyDetail).toEqual(photo);
    expect(
      invitationSchema.safeParse({
        ...data,
        scribbled: {
          photos: { storyDetail: { ...photo, src: "data:image/png,a" } },
        },
      }).success,
    ).toBe(false);
  });

  it("sorts canonical events, renders directions safely and keeps guest views free of rehearsal controls", () => {
    const invitation = {
      ...scribbledSample,
      coverImage: undefined,
      scribbled: undefined,
      events: Object.freeze([
        { ...scribbledSample.events[2], startsAt: "2027-04-24T00:30:00+05:30" },
        {
          ...scribbledSample.events[0],
          startsAt: "2027-04-23T18:00:00Z",
          venue: {
            name: "Fictional venue",
            address: "Kochi",
            mapsUrl: "https://maps.example.org/place",
          },
        },
      ]),
    };
    render(
      <InvitationRenderer
        templateId="scribbled-with-love"
        invitation={invitationSchema.parse(invitation)}
      />,
    );
    expect(
      screen
        .getAllByRole("heading", { level: 3 })
        .map(({ textContent }) => textContent),
    ).toEqual(["Mehendi", "Wedding"]);
    expect(screen.queryByText(/All times shown|Asia\/Kolkata/)).toBeNull();
    fireEvent.click(screen.getAllByText("Find your way")[0]);
    expect(
      screen.getByRole("link", { name: /Get directions to Fictional venue/ }),
    ).toHaveAttribute("rel", "noopener noreferrer");
    expect(
      screen.getByRole("link", { name: /Get directions to Fictional venue/ }),
    ).toHaveAttribute("href", "https://maps.example.org/place");
    expect(screen.queryByRole("button", { name: "RSVP" })).toBeNull();
    expect(screen.queryByText("Photo placeholder")).toBeNull();
    expect(
      screen.getByRole("img", { name: /Watercolour illustration/ }),
    ).toBeVisible();
    expect(invitation.events[0].id).toBe("wedding");
  });

  it("applies editorial and ceremony edits to the watermarked preview and resets", async () => {
    render(<ScribbledDemo />);
    fireEvent.click(screen.getByRole("button", { name: "Try Your Details" }));
    fireEvent.change(screen.getByLabelText("First partner"), {
      target: { value: "Anjali" },
    });
    fireEvent.change(screen.getByLabelText("Second story note"), {
      target: { value: "Together at last." },
    });
    const ceremony = within(screen.getByRole("group", { name: "Ceremony 1" }));
    fireEvent.change(ceremony.getByLabelText("Event title"), {
      target: { value: "Welcome dinner" },
    });
    fireEvent.change(ceremony.getByLabelText("Time (optional)"), {
      target: { value: "18:30" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply to Preview" }));
    expect(
      await screen.findByRole("heading", { name: "Anjali & Meera" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Welcome dinner" }),
    ).toBeVisible();
    expect(screen.getByText(/24 Apr 2027 · 6:30/)).toBeVisible();
    expect(screen.getByText("Together at last.")).toBeVisible();
    expect(screen.getByLabelText("Demo preview")).toBeVisible();
    vi.spyOn(window, "confirm").mockReturnValueOnce(true);
    fireEvent.click(screen.getByRole("button", { name: "Reset to Sample" }));
    vi.mocked(window.confirm).mockRestore();
    expect(
      screen.getByRole("heading", { name: "Aarav & Meera" }),
    ).toBeVisible();
  });

  it("opens a single RSVP rehearsal, resets guest count on decline, and restores focus on close", () => {
    render(<ScribbledDemo />);
    const trigger = screen.getByRole("button", { name: "RSVP" });
    fireEvent.click(trigger);
    expect(screen.getByRole("heading", { name: "RSVP" })).toHaveFocus();
    const name = screen.getByLabelText("Your Name");
    fireEvent.change(name, { target: { value: " " } });
    fireEvent.click(screen.getByRole("radio", { name: "I’m Attending!" }));
    const guests = screen.getByLabelText("Guests, including you");
    fireEvent.change(guests, { target: { value: "3" } });
    fireEvent.click(screen.getByRole("radio", { name: "Unable to Attend" }));
    expect(screen.queryByLabelText("Guests, including you")).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "I’m Attending!" }));
    expect(screen.getByLabelText("Guests, including you")).toHaveValue("1");
    fireEvent.submit(
      screen.getByRole("button", { name: "Try RSVP" }).closest("form")!,
    );
    expect(name).toHaveAccessibleDescription("Enter a name to continue.");
    fireEvent.change(name, { target: { value: "Fictional guest" } });
    fireEvent.submit(
      screen.getByRole("button", { name: "Try RSVP" }).closest("form")!,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "wasn’t sent or saved",
    );
    expect(screen.queryByRole("button", { name: "Try RSVP" })).toBeNull();
    fireEvent.keyDown(screen.getByRole("heading", { name: "Thank you!" }), {
      key: "Escape",
    });
    expect(trigger).toHaveFocus();
    fireEvent.click(trigger);
    expect(screen.getByRole("heading", { name: "Thank you!" })).toBeVisible();
  });
});
