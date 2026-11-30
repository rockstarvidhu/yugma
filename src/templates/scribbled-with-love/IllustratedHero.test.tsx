import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { IllustratedHero } from "./IllustratedHero";

afterEach(cleanup);

it("keeps each registered ink mask private to its portrait and the wash decorative", () => {
  const { container } = render(
    <>
      <IllustratedHero />
      <IllustratedHero />
    </>,
  );

  const figures = [...container.querySelectorAll("figure")];
  const maskIds = figures.map((figure) => {
    const mask = figure.querySelector("mask")!;
    const ink = figure.querySelector<HTMLImageElement>(".swl-portrait-ink")!;
    const wash = figure.querySelector(".swl-portrait-wash");
    expect(ink.style.maskImage).toContain(`#${mask.id}`);
    expect(mask).toHaveAttribute("maskContentUnits", "objectBoundingBox");
    expect(wash).toHaveAttribute("aria-hidden", "true");
    expect(wash?.nextElementSibling).toHaveClass("swl-portrait-layers");
    return mask.id;
  });
  expect(new Set(maskIds).size).toBe(figures.length);
  expect(
    screen.getAllByRole("img", { name: /watercolour illustration/i }),
  ).toHaveLength(2);
});
