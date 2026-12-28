// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://www.yugma.co.in/"}
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { AnalyticsChoice } from "./AnalyticsChoice";
afterEach(() => {
  cleanup();
  localStorage.clear();
  history.replaceState(null, "", "/");
});
it("does not load Google before consent, strips query and hash, and removes the frame on withdrawal", () => {
  history.replaceState(null, "", "/templates/noor?private=value#fragment");
  const { container } = render(<AnalyticsChoice path="/templates/noor" />);
  expect(container.querySelector("iframe")).toBeNull();
  fireEvent.click(screen.getByText(/Allow Google/));
  const frame = container.querySelector("iframe")!;
  expect(frame.srcdoc).toContain("https://www.yugma.co.in/templates/noor");
  expect(frame.srcdoc).not.toMatch(/private|fragment/);
  expect(frame.getAttribute("referrerpolicy")).toBe("no-referrer");
  fireEvent.click(screen.getByText(/Turn off/));
  expect(container.querySelector("iframe")).toBeNull();
});
it.each([
  "/i/guest",
  "/studio",
  "/account/orders",
  "/checkout/payment",
  "/sign-in",
  "/create/noor",
  "/demo/noor",
])("excludes %s even with consent", (path) => {
  localStorage.setItem("yugma.analytics.v1", "yes");
  history.replaceState(null, "", path);
  const { container } = render(<AnalyticsChoice path={path} />);
  expect(container.querySelector("iframe")).toBeNull();
});
