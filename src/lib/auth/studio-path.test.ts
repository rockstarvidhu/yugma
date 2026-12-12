import { describe, expect, it } from "vitest";
import { studioReturnPath, customerReturnPath } from "./studio-path";

describe("studio sign-in return path", () => {
  const draft = "/studio/e1000000-0000-4000-8000-000000000001";

  it("preserves the studio and its draft route", () => {
    expect(studioReturnPath("/studio")).toBe("/studio");
    expect(studioReturnPath(draft)).toBe(draft);
    const checkout = draft.replace("/studio/", "/checkout/");
    expect(studioReturnPath(checkout)).toBe(checkout);
    expect(studioReturnPath("/create/noor")).toBe("/create/noor");
    expect(studioReturnPath("/templates/noor")).toBe("/templates/noor");
    expect(studioReturnPath("/account")).toBe("/account");
    expect(studioReturnPath("/favourites")).toBe("/favourites");
    expect(studioReturnPath("/cart")).toBe("/cart");
  });

  it.each([
    "https://example.com/studio",
    "//example.com/studio",
    "/studio/../checkout",
    "/create/../checkout",
    "/create/noor?next=https://example.com",
    "/create/%2f%2fexample.com",
    "/studio/%2e%2e/checkout",
    "/studio\\example.com",
    `${draft}?next=https://example.com`,
    null,
  ])("falls back to Templates for %j", (next) => {
    expect(studioReturnPath(next)).toBe("/templates");
  });

  it("rejects repeated next parameters", () => {
    expect(studioReturnPath([draft, "/studio"])).toBe("/templates");
  });
});

describe("customer sign-in return paths", () => {
  it.each([
    "/",
    "/templates?q=Noor&theme=Nikah#catalogue-results",
    "/create/noor",
    "/account/orders",
    "/checkout/e1000000-0000-4000-8000-000000000001",
  ])("preserves safe context %s", (path) => {
    expect(customerReturnPath(path)).toBe(path);
  });
  it.each([
    "//example.com",
    "/\\example.com",
    "/templates/../sign-in",
    "/templates?q=Noor&q=Mazha",
    "/templates?next=//example.com",
    "/%2f%2fexample.com",
    "/account/orders?next=/",
    "/templates#unexpected",
  ])("rejects unsafe or unsupported context %s", (path) => {
    expect(customerReturnPath(path)).toBeUndefined();
  });
});
