import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { phoneInvitation } from "@/lib/studio/draft-fields";
import { RsvpOverview } from "./RsvpOverview";
import { sharedRsvpDesigns } from "@/lib/rsvp/designs";
import { InvitationRenderer } from "@/invitations/renderer/InvitationRenderer";
afterEach(cleanup);
it("fills only the phone without changing draft values", () => {
  const draft = {
    couple: { partnerOne: "Asha" },
    events: [{ id: "wedding", venue: { address: "Lake Road" } }],
  };
  const phone = phoneInvitation(draft);
  expect(phone.couple.partnerOne).toBe("Asha");
  expect(phone.events[0].venue.address).toBe("Lake Road");
  expect(draft.events[0]).not.toHaveProperty("startsAt");
  expect(draft.couple).not.toHaveProperty("partnerTwo");
});
it("shows headcount separately from responding households", () => {
  render(
    <RsvpOverview
      enabled
      id="private"
      totals={{ replies: 3, guests: 7, declined: 1 }}
    />,
  );
  expect(screen.getByText("7 guests attending")).toBeInTheDocument();
  expect(screen.getByText("2 acceptances · 1 declined")).toBeInTheDocument();
  expect(screen.getByRole("link")).toHaveAttribute(
    "href",
    "/studio/private/rsvp",
  );
});
it.each(sharedRsvpDesigns)(
  "gates %s guest responses on publication and opt-in",
  (key) => {
    const invitation = phoneInvitation({ rsvp: { enabled: true } });
    const props = { templateId: key, invitation };
    const view = render(<InvitationRenderer {...props} />);
    expect(screen.queryByText("Send RSVP")).toBeNull();
    view.rerender(
      <InvitationRenderer
        {...props}
        liveRsvpSlug="synthetic-link"
        productionRsvp
      />,
    );
    expect(screen.getAllByText("Send RSVP")).toHaveLength(1);
    view.rerender(
      <InvitationRenderer
        {...props}
        invitation={{ ...invitation, rsvp: { enabled: false } }}
        liveRsvpSlug="synthetic-link"
      />,
    );
    expect(screen.queryByText("Send RSVP")).toBeNull();
  },
);
