// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://www.yugma.co.in/"}
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import {
  AnalyticsMeasurement,
  AnalyticsSettings,
  CookieBanner,
} from "./AnalyticsChoice";
afterEach(() => {
  cleanup();
  localStorage.clear();
  history.replaceState(null, "", "/");
});
it("does not load Google before consent, strips query and hash, and removes the frame on withdrawal", () => {
  history.replaceState(null, "", "/templates/noor?private=value#fragment");
  const { container } = render(
    <>
      <AnalyticsSettings />
      <AnalyticsMeasurement path="/templates/noor" />
    </>,
  );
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
  const { container } = render(<AnalyticsMeasurement path={path} />);
  expect(container.querySelector("iframe")).toBeNull();
});

it.each(["Accept", "Decline"])(
  "remembers %s and only measures after opt-in",
  (answer) => {
    function Hero() {
      return (
        <>
          <CookieBanner />
          <AnalyticsMeasurement path="/" />
        </>
      );
    }
    const first = render(<Hero />);
    expect(screen.getByLabelText("Cookie preferences")).toHaveTextContent(
      "We use optional analytics cookies to understand how you explore YUGMA and improve your experience.",
    );
    expect(
      screen.getByRole("link", { name: "Privacy Policy" }),
    ).toHaveAttribute("href", "/policies/privacy#analytics");
    expect(first.container.querySelector("iframe")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: answer }));
    expect(screen.queryByLabelText("Cookie preferences")).toBeNull();
    expect(Boolean(first.container.querySelector("iframe"))).toBe(
      answer === "Accept",
    );
    first.unmount();
    const next = render(<Hero />);
    expect(screen.queryByLabelText("Cookie preferences")).toBeNull();
    expect(Boolean(next.container.querySelector("iframe"))).toBe(
      answer === "Accept",
    );
  },
);

it("honours a change from another tab and keeps the banner dismissed", () => {
  localStorage.setItem("yugma.analytics.v1", "yes");
  const { container } = render(
    <>
      <CookieBanner />
      <AnalyticsMeasurement path="/" />
    </>,
  );
  expect(container.querySelector("iframe")).toBeTruthy();
  localStorage.setItem("yugma.analytics.v1", "no");
  fireEvent(window, new Event("storage"));
  expect(container.querySelector("iframe")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});
