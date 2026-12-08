type Atmosphere = {
  color: readonly [number, number, number];
  light: number;
  lattice: number;
  prism: number;
  position: number;
  overlap: number;
};

export const atmospheres = {
  hero: {
    color: [33, 21, 14],
    light: 0.4,
    lattice: 0.24,
    prism: 0.17,
    position: 74,
    overlap: 0.38,
  },
  verse: {
    color: [244, 232, 212],
    light: 0.24,
    lattice: 0.18,
    prism: 0.06,
    position: 76,
    overlap: 0.47,
  },
  formal: {
    color: [244, 232, 212],
    light: 0.31,
    lattice: 0.26,
    prism: 0.1,
    position: 58,
    overlap: 0.33,
  },
  gallery: {
    color: [39, 22, 15],
    light: 0.33,
    lattice: 0.13,
    prism: 0.29,
    position: 63,
    overlap: 0.41,
  },
  emerald: {
    color: [22, 51, 40],
    light: 0.31,
    lattice: 0.2,
    prism: 0.18,
    position: 22,
    overlap: 0.33,
  },
  ivory: {
    color: [244, 232, 212],
    light: 0.29,
    lattice: 0.17,
    prism: 0.14,
    position: 37,
    overlap: 0.3,
  },
  espresso: {
    color: [36, 21, 13],
    light: 0.35,
    lattice: 0.13,
    prism: 0.17,
    position: 26,
    overlap: 0.38,
  },
  countdown: {
    color: [33, 21, 14],
    light: 0.17,
    lattice: 0.11,
    prism: 0.07,
    position: 70,
    overlap: 0.3,
  },
  venue: {
    color: [244, 232, 212],
    light: 0.35,
    lattice: 0.2,
    prism: 0.13,
    position: 68,
    overlap: 0.43,
  },
  rsvp: {
    color: [244, 232, 212],
    light: 0.09,
    lattice: 0.1,
    prism: 0.025,
    position: 78,
    overlap: 0.33,
  },
  farewell: {
    color: [33, 21, 14],
    light: 0.39,
    lattice: 0.23,
    prism: 0.17,
    position: 53,
    overlap: 0.46,
  },
} as const satisfies Record<string, Atmosphere>;

export type Scene = { top: number; bottom: number; atmosphere: Atmosphere };

export function easedRange(value: number, start: number, end: number) {
  const x = Math.min(
    1,
    Math.max(0, (value - start) / Math.max(1e-5, end - start)),
  );
  return x * x * (3 - 2 * x);
}

function mix(a: number, b: number, p: number) {
  return a + (b - a) * p;
}

export function sampleLight(scenes: Scene[], position: number, height: number) {
  let a = scenes[0].atmosphere;
  for (let i = 1; i < scenes.length; i++) {
    const current = scenes[i];
    const edge = (scenes[i - 1].bottom + current.top) / 2;
    const b = current.atmosphere;
    const overlap = Math.min(
      height * b.overlap,
      (current.bottom - current.top) * 0.48,
      (scenes[i - 1].bottom - scenes[i - 1].top) * 0.48,
    );
    if (position < edge + overlap) {
      const t = easedRange(position, edge - overlap, edge + overlap);
      return {
        color: a.color.map((channel, index) =>
          Math.round(mix(channel, b.color[index], t)),
        ),
        light: mix(a.light, b.light, t),
        lattice: mix(a.lattice, b.lattice, t),
        prism: mix(a.prism, b.prism, t),
        position: mix(a.position, b.position, t),
      };
    }
    a = b;
  }
  return a;
}
