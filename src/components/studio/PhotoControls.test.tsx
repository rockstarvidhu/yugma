import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { PhotoControls, dragCrop } from "./PhotoControls";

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

afterEach(cleanup);
it.each([
  [1200, 600, "200%", "100%"],
  [600, 1200, "100%", "200%"],
  [500, 500, "100%", "100%"],
] as const)(
  "keeps the crop square for a %i by %i upload",
  (naturalWidth, naturalHeight, width, height) => {
    const change = vi.fn();
    const { container } = render(
      <PhotoControls src="/sample.jpg" onChange={change} />,
    );
    fireEvent.click(screen.getByText("Crop"));
    const img = container.querySelector("img")!;
    Object.defineProperties(img, {
      naturalWidth: { value: naturalWidth },
      naturalHeight: { value: naturalHeight },
    });
    fireEvent.load(img);
    expect(img).toHaveStyle({ width, height });
    expect(container.querySelector(".crop-box")).toHaveStyle({
      width: "100%",
      height: "100%",
    });
    fireEvent.keyDown(screen.getByLabelText("Crop area"), {
      key: "+",
      shiftKey: true,
    });
    fireEvent.click(screen.getByText("Reset"));
    expect(change).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Apply crop"));
    expect(change).toHaveBeenCalledWith({ x: 0.5, y: 0.5, zoom: 1 });
  },
);
it("does not apply a crop when the source fails to load", () => {
  const { container } = render(
    <PhotoControls src="/missing.jpg" onChange={vi.fn()} />,
  );
  fireEvent.click(screen.getByText("Crop"));
  fireEvent.error(container.querySelector("img")!);
  expect(screen.getByText("Apply crop")).toBeDisabled();
  expect(screen.getByRole("alert")).toBeVisible();
});
