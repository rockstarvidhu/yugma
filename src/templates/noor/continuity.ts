import { easedRange } from "./light-score";

export function farewellProgress(
  scroll: number,
  top: number,
  bottom: number,
  viewport: number,
) {
  // Complete the narrative on the final reachable scroll position even when
  // the footer expands for long names or when mobile browser chrome changes.
  const start = top - viewport * 0.79;
  const end = Math.max(start + viewport * 0.28, bottom - viewport);
  const travel = easedRange(scroll, start, end);
  return {
    travel,
    union: easedRange(travel, 0.08, 0.9),
    gold: easedRange(travel, 0.56, 0.87),
    settled: easedRange(travel, 0.84, 0.995),
  };
}

export function opticalOverlap(
  scroll: number,
  boundary: number,
  height: number,
) {
  return easedRange(
    scroll + height * 0.63,
    boundary - height * 0.31,
    boundary + height * 0.27,
  );
}
