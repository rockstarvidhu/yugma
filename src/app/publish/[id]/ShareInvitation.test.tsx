import { render, screen, cleanup } from "@testing-library/react";
import { it, expect, afterEach } from "vitest";
import { ShareInvitation } from "./ShareInvitation";
afterEach(cleanup);
it("refreshes WhatsApp previews after an edit while keeping the original path", () => {
  const view = render(
    <ShareInvitation title="Tara & Neel" slug="tara-neel" version={2} />,
  );
  const path = location.origin + "/i/tara-neel";
  expect(screen.getByRole("textbox")).toHaveValue(path + "?v=2");
  view.rerender(
    <ShareInvitation title="Tara & Neel" slug="tara-neel" version={3} />,
  );
  expect(screen.getByRole("textbox")).toHaveValue(path + "?v=3");
  expect(
    new URL(
      screen.getByRole("link", { name: "Open WhatsApp" }).getAttribute("href")!,
    ).searchParams.get("text"),
  ).toContain(path + "?v=3");
});
