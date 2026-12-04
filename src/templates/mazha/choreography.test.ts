import { describe, expect, it } from "vitest";
import {
  openingDuration,
  openingFrame,
  revealedFrame,
  sealedFrame,
} from "./choreography";

describe("the Mazha umbrella choreography", () => {
  it("holds the folded canopy at rest and responds before it releases", () => {
    expect(openingFrame(-1)).toEqual(sealedFrame);
    expect(openingFrame(140).cue).toBeLessThan(0.25);
    expect(openingFrame(140).turn).toBeGreaterThan(0);
    expect(openingFrame(140).release).toBe(0);
  });

  it("unfolds the canopy before coming underneath it", () => {
    const midway = openingFrame(580);
    expect(midway.rig).toBe(1);
    expect(midway.release).toBeGreaterThan(0.4);
    expect(midway.release).toBeLessThan(0.65);
    expect(midway.approach).toBe(0);
    expect(openingFrame(1050).release).toBeCloseTo(1, 1);
    expect(openingFrame(1630).approach).toBeGreaterThan(0.35);
    expect(openingFrame(1630).landscape).toBe(0);
  });

  it("reveals the landscape first, then the Malayalam title and names", () => {
    expect(openingFrame(2220).landscape).toBeGreaterThan(0.5);
    expect(openingFrame(2220).title).toBe(0);
    expect(openingFrame(2600).landscape).toBe(1);
    expect(openingFrame(2600).title).toBeGreaterThan(0);
    expect(openingFrame(2600).names).toBe(0);
    expect(openingFrame(openingDuration + 250)).toEqual(revealedFrame);
    expect(revealedFrame).toMatchObject({
      approach: 1,
      landscape: 1,
      title: 1,
      names: 1,
    });
  });
});
