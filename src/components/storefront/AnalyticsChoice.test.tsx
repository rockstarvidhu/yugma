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
  expect(frame.getAttribute("src")).toBe("/measurement.html");
  expect(frame.getAttribute("referrerpolicy")).toBe("no-referrer");
  document.cookie = "_ga=test; Domain=yugma.co.in; Path=/; Secure";
  document.cookie = "_ga_DXT75K41VW=test; Path=/; Secure";
  expect(document.cookie).toContain("_ga=test");
  fireEvent.click(screen.getByText(/Turn off/));
  expect(document.cookie).not.toContain("_ga");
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
