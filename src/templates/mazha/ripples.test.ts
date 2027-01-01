import { expect, it, vi } from "vitest";
import { drawRipples, placeRipples } from "./ripples";

it("keeps moving water in both margins beside a full screen of ceremony details", () => {
  const areas = [
    { top: 0, bottom: 1800, left: 47, right: 420 },
    { top: 0, bottom: 1800, left: 435, right: 894 },
  ];
  const rings = placeRipples(0, 1800, areas);
  expect(rings.length).toBeGreaterThanOrEqual(10);
  expect(rings.some((r) => r.x < 47)).toBe(true);
  expect(rings.some((r) => r.x > 894)).toBe(true);
  for (const { x, radius } of rings) {
    expect(x + radius < 47 || x - radius > 894).toBe(true);
  }
});

it("keeps open-water ripples between 16% and 20% of the painting width", () => {
  const rings = placeRipples(0, 1800, []);
  expect(rings.length).toBeGreaterThan(10);
  for (const { radius } of rings) {
    expect((2 * radius) / 941).toBeGreaterThanOrEqual(0.16);
    expect((2 * radius) / 941).toBeLessThanOrEqual(0.2);
  }
});

it("draws a rebounding droplet and spreading rings at the scrolled position", () => {
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    ellipse: vi.fn(),
    arc: vi.fn(),
  };
  const paint = (seconds: number, offset: number) =>
    drawRipples(
      ctx as unknown as CanvasRenderingContext2D,
      [{ x: 400, y: 2250, phase: 0, radius: 87 }],
      seconds,
      offset,
      850,
    );
  paint(0.3, 0);
  expect(ctx.ellipse).not.toHaveBeenCalled();
  paint(0.3, 2000);
  expect(ctx.arc).toHaveBeenCalled();
  const first = ctx.ellipse.mock.calls.find(([, , w]) => w > 8)!;
  ctx.ellipse.mockClear();
  paint(1.5, 2100);
  const [x, y, w] = ctx.ellipse.mock.calls[0];
  expect(x).toBe(400);
  expect(y).toBe(first[1] - 100);
  expect(w).toBeGreaterThan(first[2]);
  expect(ctx.stroke).toHaveBeenCalled();
});
