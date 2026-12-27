import { expect, it } from "vitest";
import { photoScale, sceneKey } from "./photo-framing";
import { focalPositionSchema } from "./invitation-schema";
it.each([
  [0, 0, "inset(0% 60% 60% 0%)"],
  [1, 1, "inset(60% 0% 0% 60%)"],
  [0.5, 0.5, "inset(30% 30% 30% 30%)"],
] as const)("keeps zoom inside the frame at %s,%s", (x, y, expected) => {
  const style = photoScale({ x, y, zoom: 2.5 });
  expect(style.objectViewBox).toBe(expected);
  expect(style.clipPath).toContain(expected);
});
it("keeps legacy photos at fit and rejects invalid zoom levels", () => {
  expect(photoScale({ x: 0.3, y: 0.6 })).toEqual({});
  for (const zoom of [0.99, 2.51, NaN, "2"])
    expect(focalPositionSchema.safeParse({ x: 0, y: 1, zoom }).success).toBe(
      false,
    );
});
it("keeps the same animation during crop changes and updates for replacements", () => {
  const original = { src: "one", focalPosition: { x: 0, y: 0 } };
  expect(sceneKey(original)).toBe(
    sceneKey({ ...original, focalPosition: { x: 1, y: 1, zoom: 2 } }),
  );
  expect(sceneKey(original)).not.toBe(sceneKey({ ...original, src: "two" }));
});
