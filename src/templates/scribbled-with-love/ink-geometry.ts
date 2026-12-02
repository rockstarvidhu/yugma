export type Point = readonly [x: number, y: number];
export type InkAnchor = { point: Point; scrollY: number };

// Use the same bounded tangent on both sides of an anchor. A loop leaves
// and rejoins its anchor in the same direction as the surrounding stroke.
function sideways(before: Point, after: Point, height: number) {
  const slope = (after[0] - before[0]) / Math.max(1, after[1] - before[1]);
  return Math.max(-1.25, Math.min(1.25, slope)) * height;
}
export function inkCurve(
  from: Point,
  to: Point,
  loop = 0,
  before?: Point,
  after?: Point,
  afterLoop = false,
) {
  const rise = (to[1] - from[1]) * 0.42;
  const leave = before && !afterLoop ? sideways(before, to, rise) : 0;
  const approach = after && !loop ? sideways(from, after, rise) : 0;
  const curve = `C${from[0] + leave} ${from[1] + rise} ${to[0] - approach} ${to[1] - rise} ${to[0]} ${to[1]}`;
  if (!loop) return curve;
  return (
    curve +
    `c0 ${loop} ${-loop * 1.8} ${loop * 1.4} ${-loop * 1.5} 0s${loop * 1.5} ${-loop} ${loop * 1.5} 0`
  );
}

export function inkDistanceAt(
  scrollY: number,
  stops: readonly { scrollY: number; distance: number }[],
) {
  if (!stops.length) return 0;
  if (scrollY <= stops[0].scrollY) return stops[0].distance;
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    if (scrollY > b.scrollY) continue;
    if (b.scrollY === a.scrollY) return b.distance;
    const fraction = (scrollY - a.scrollY) / (b.scrollY - a.scrollY);
    return a.distance + (b.distance - a.distance) * fraction;
  }
  return stops[stops.length - 1].distance;
}

export function heroHeart(
  left: number,
  top: number,
  size: number,
): { path: string; end: Point } {
  const xy = (x: number, y: number) => `${left + x * size} ${top + y * size}`;
  return {
    path: `M${xy(0, 1.15)} C${xy(0.24, 1.04)} ${xy(0.83, 0.62)} ${xy(0.89, 0.27)}
      C${xy(0.96, -0.06)} ${xy(0.69, -0.04)} ${xy(0.57, 0.25)}
      C${xy(0.43, -0.1)} ${xy(0.16, -0.04)} ${xy(0.23, 0.27)}
      C${xy(0.29, 0.6)} ${xy(0.75, 0.76)} ${xy(0.79, 1.06)}
      Q${xy(0.81, 1.21)} ${xy(0.81, 1.32)}`,
    end: [left + 0.81 * size, top + 1.32 * size],
  };
}
