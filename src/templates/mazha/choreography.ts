export const openingDuration = 3200;

function progress(time: number, from: number, to: number) {
  return Math.max(0, Math.min(1, (time - from) / (to - from)));
}

function ease(value: number) {
  return value * value * (3 - 2 * value);
}

export function openingFrame(time: number) {
  const turn = ease(progress(time, 55, 620));
  const release = ease(progress(time, 200, 950));
  const settle = progress(time, 950, 1200);
  const recoil = Math.sin(settle * Math.PI) * (1 - settle) * 0.032;

  return {
    turn,
    release: release + recoil,
    rig: ease(progress(time, 240, 470)),
    approach: ease(progress(time, 1200, 2120)),
    landscape: ease(progress(time, 1900, 2500)),
    title: ease(progress(time, 2490, 2970)),
    names: ease(progress(time, 2675, openingDuration)),
    cue: 1 - ease(progress(time, 0, 180)),
  };
}

export const sealedFrame = { ...openingFrame(0), cue: 1 };
export const revealedFrame = openingFrame(openingDuration);
export type OpeningFrame = ReturnType<typeof openingFrame>;
