import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MazhaRsvp } from "./MazhaRsvp";
import { rsvpSubmissionSchema } from "@/lib/rsvp/contract";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Mazha RSVP", () => {
  it("accepts a response locally in rehearsal without contacting the server", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    render(<MazhaRsvp />);
    fireEvent.click(
      screen.getByRole("radio", { name: "Regretfully, I can’t make it" }),
    );
    fireEvent.change(screen.getByLabelText("Your name"), {
      target: { value: "Fictional guest" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Try RSVP" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "not sent or saved",
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it("uses canonical validation, the shared endpoint and stable retry IDs when authorized", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetch);
    render(<MazhaRsvp liveSlug="authorized-fixture" />);
    fireEvent.click(screen.getByRole("radio", { name: "Yes, I’ll be there" }));
    fireEvent.change(screen.getByLabelText("Your name"), {
      target: { value: "  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send RSVP" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Check your name",
    );
    expect(fetch).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Your name"), {
      target: { value: " Guest Name " },
    });
    fireEvent.change(screen.getByLabelText("Guests, including you"), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send RSVP" }));
    expect(await screen.findByText(/couldn’t save/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Send RSVP" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "shared with the hosts",
    );
    const [path, options] = fetch.mock.calls[0];
    expect(path).toBe("/api/invitations/authorized-fixture/rsvp");
    const payload = rsvpSubmissionSchema.parse(JSON.parse(options.body));
    expect(payload).toMatchObject({
      name: "Guest Name",
      attendance: { status: "attending", guests: 3 },
    });
    expect(fetch.mock.calls[1][1].body).toBe(options.body);
  });
});
