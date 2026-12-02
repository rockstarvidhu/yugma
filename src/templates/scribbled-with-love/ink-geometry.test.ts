import { describe, expect, it } from "vitest";
import { heroHeart, inkCurve, inkDistanceAt } from "./ink-geometry";

describe("Scribbled ink journey", () => {
  const stops = [
    { scrollY: 0, distance: 120 },
    { scrollY: 380, distance: 540 },
    { scrollY: 900, distance: 1020 },
    { scrollY: 2160, distance: 2570 },
  ];

  it("maps scroll to arc length in each chapter, including reversals and pauses", () => {
    const distances = [0, 190, 500, 900, 1500, 2160].map((y) =>
      inkDistanceAt(y, stops),
    );
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
    expect(inkDistanceAt(190, stops)).toBe(330);
    expect(inkDistanceAt(500, stops)).toBe(inkDistanceAt(500, stops));
    expect(inkDistanceAt(-1, stops)).toBe(120);
    expect(inkDistanceAt(9999, stops)).toBe(2570);
  });

  it("draws successive cubics with shared anchors and vertical tangents", () => {
    expect(inkCurve([20, 0], [100, 50])).toBe("C20 21 100 29 100 50");
    expect(inkCurve([100, 50], [30, 100])).toBe("C100 71 30 79 30 100");
    const heart = heroHeart(10, 40, 80);
    expect(heart.path.trim().endsWith(heart.end.join(" "))).toBe(true);
  });
});
