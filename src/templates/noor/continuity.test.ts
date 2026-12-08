import { describe, expect, it } from "vitest";
import { farewellProgress, opticalOverlap } from "./continuity";

describe("Noor cinematic progression", () => {
  it("keeps the forms separate before the farewell and reaches union at the bottom", () => {
    const early = farewellProgress(1200, 2000, 2760, 800);
    const approach = farewellProgress(1520, 2000, 2760, 800);
    const end = farewellProgress(1960, 2000, 2760, 800);
    expect(early).toEqual({ travel: 0, union: 0, gold: 0, settled: 0 });
    expect(approach.union).toBeGreaterThan(0);
    expect(approach.gold).toBe(0);
    expect(end).toEqual({ travel: 1, union: 1, gold: 1, settled: 1 });
    expect(farewellProgress(1520, 2000, 2760, 800)).toEqual(approach);
  });

  it("uses the reachable scroll extent for taller editable layouts", () => {
    expect(farewellProgress(2400, 2000, 3400, 800).settled).toBeLessThan(1);
    expect(farewellProgress(2600, 2000, 3400, 800).settled).toBe(1);
    expect(farewellProgress(2622, 2000, 3400, 778).settled).toBe(1);
  });

  it("keeps handoff phases bounded and deterministic across scroll reversals", () => {
    expect(opticalOverlap(0, 1000, 800)).toBe(0);
    const middle = opticalOverlap(500, 1000, 800);
    expect(middle).toBeGreaterThan(0);
    expect(middle).toBeLessThan(1);
    expect(opticalOverlap(900, 1000, 800)).toBe(1);
    expect(opticalOverlap(500, 1000, 800)).toBe(middle);
  });
});
