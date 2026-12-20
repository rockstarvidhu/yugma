import { render } from "@testing-library/react";
import { it, expect } from "vitest";
import { MazhaRsvp } from "../mazha/MazhaRsvp";

it("keeps test and rehearsal notices out of the production RSVP", () => {
  const form = render(<MazhaRsvp liveSlug="arjun-nila" production />);
  expect(form.getByText("The hosts can read your reply.")).toBeVisible();
  expect(form.queryByText(/test invitation/i)).toBeNull();
  form.rerender(<MazhaRsvp liveSlug="test-slug" />);
  expect(form.getByText(/test invitation/i)).toBeVisible();
  form.rerender(<MazhaRsvp />);
  expect(form.getByText(/demo rehearsal/i)).toBeVisible();
  form.unmount();
});
