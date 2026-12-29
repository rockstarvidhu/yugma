import { it, expect } from "vitest";
import { dragCrop } from "./PhotoControls";

it("pans a portrait crop across a landscape original without leaving the image", () => {
  const start = { x: 0.5, y: 0.5 };
  expect(dragCrop(start, 0.5, "", 0.25, -1)).toEqual({ x: 1, y: 0.5, zoom: 1 });
  expect(dragCrop(start, 0.5, "", -0.8, 0.5)).toEqual({
    x: 0,
    y: 0.5,
    zoom: 1,
  });
});
it("holds the opposite corner still and respects the saved zoom limits", () => {
  const start = { x: 0.5, y: 0.5 };
  expect(dragCrop(start, 1, "nw", 0.5, 0.5)).toEqual({ x: 1, y: 1, zoom: 2 });
  expect(dragCrop(start, 1, "se", -1, -1)).toEqual({ x: 0, y: 0, zoom: 2.5 });
  expect(dragCrop(start, 1, "e", 1, 0)).toEqual({ ...start, zoom: 1 });
});
