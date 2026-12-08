import { describe, expect, it } from "vitest";
import { atmospheres, easedRange, sampleLight } from "./light-score";

const scenes = [
  { top: 0, bottom: 700, atmosphere: atmospheres.hero },
  { top: 780, bottom: 1350, atmosphere: atmospheres.verse },
  { top: 1350, bottom: 2000, atmosphere: atmospheres.formal },
  { top: 2000, bottom: 2400, atmosphere: atmospheres.emerald },
];

describe("Noor light score", () => {
  it("blends between espresso and ivory across the hero-to-verse boundary", () => {
    const left = sampleLight(scenes, 450, 800);
    const crossing = sampleLight(scenes, 740, 800);
    const right = sampleLight(scenes, 1000, 800);
    expect(left.color).toEqual(atmospheres.hero.color);
    expect(crossing.color).toEqual([139, 127, 113]);
    expect(right.color).toEqual(atmospheres.verse.color);
  });

  it("keeps the verse and formal invitation ivory while moving the projected lighting", () => {
    const before = sampleLight(scenes, 1090, 800);
    const after = sampleLight(scenes, 1600, 800);
    expect(before.color).toEqual(after.color);
    expect(before.position).toBeGreaterThan(after.position);
  });

  it("recomputes the transition for absent optional scenes and reverses without state", () => {
    const withoutVerse = [scenes[0], scenes[2], scenes[3]];
    const checkpoint = sampleLight(withoutVerse, 1000, 800);
    expect(sampleLight(withoutVerse, 2250, 800).color).toEqual(
      atmospheres.emerald.color,
    );
    expect(sampleLight(withoutVerse, 1000, 800)).toEqual(checkpoint);
    expect(checkpoint.color).not.toEqual(atmospheres.hero.color);
    expect(checkpoint.color).not.toEqual(atmospheres.formal.color);
  });

  it("clamps progress at both endpoints", () => {
    expect(easedRange(-10, 0, 20)).toBe(0);
    expect(easedRange(10, 0, 20)).toBe(0.5);
    expect(easedRange(200, 0, 20)).toBe(1);
  });
});
