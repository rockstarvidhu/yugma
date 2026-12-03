import { mazhaAssets } from "./assets";
import type { OpeningFrame } from "./choreography";

type Dimensions = { width: number; height: number };
type Point = { x: number; y: number };
type Context = CanvasRenderingContext2D;
type RigImages = {
  folded: HTMLImageElement;
  fabric: HTMLImageElement;
  handle: HTMLImageElement;
};

export function loadRig(): Promise<RigImages> {
  async function load(src: string) {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  }

  return Promise.all([
    load(mazhaAssets.folded),
    load(mazhaAssets.fabric),
    load(mazhaAssets.handle),
  ]).then(([folded, fabric, handle]) => ({ folded, fabric, handle }));
}

function mix(from: number, to: number, fraction: number) {
  return from + (to - from) * fraction;
}

function dome(
  ctx: Context,
  crown: number,
  outer: Point,
  inner: Point,
  radius: number,
  release: number,
) {
  ctx.beginPath();
  ctx.moveTo(outer.x, outer.y);
  ctx.bezierCurveTo(
    radius * 0.78,
    mix(outer.y, crown, release * 0.92),
    radius * 0.4,
    crown,
    0,
    crown,
  );
  ctx.bezierCurveTo(
    -radius * 0.4,
    crown,
    -radius * 0.78,
    mix(inner.y, crown, release * 0.92),
    inner.x,
    inner.y,
  );
}

function rim(ctx: Context, tips: Point[], scallop: number) {
  for (let index = 1; index < tips.length; index++) {
    const previous = tips[index - 1];
    const tip = tips[index];
    ctx.quadraticCurveTo(
      (previous.x + tip.x) / 2,
      (previous.y + tip.y) / 2 - scallop * Math.abs(previous.x - tip.x),
      tip.x,
      tip.y,
    );
  }
}

export function paintUmbrella(
  ctx: Context,
  { width, height }: Dimensions,
  frame: OpeningFrame,
  images: RigImages,
  fabric: CanvasPattern | null,
  time: number,
  scroll: number,
) {
  const length = Math.min(height * (width >= 850 ? 0.545 : 0.431), 540);
  const approach = frame.approach;
  const open = Math.min(1, frame.release);
  const crown = -0.49;
  const radius = mix(0.073, 0.477, open);
  const zoom = mix(
    1,
    Math.max(1.55, (width * 0.68) / (length * 0.477)),
    approach,
  );
  const altitude = mix(height * 0.46, height * 0.218, approach);
  const shake = Math.sin(time / 1650) * 0.024 * (1 - frame.turn);
  const rotation = shake - 0.11 * frame.turn + 0.11 * open - 0.055 * approach;
  const curvature = mix(1, 0.81, approach);
  ctx.save();
  ctx.translate(
    width * mix(0.5, 0.49, approach),
    altitude - scroll * 0.21 * approach,
  );
  ctx.rotate(rotation);
  ctx.scale(length * zoom, length * zoom * curvature);

  const tail = mix(0.271, -0.17, open);
  const dip = mix(0.005, 0.205, open);
  const front = Array.from({ length: 9 }, (_, index) => {
    const theta = (Math.PI * index) / 8;
    return {
      x: -radius * Math.cos(theta),
      y: tail + dip * Math.sin(theta),
    };
  });
  const back = front.map(({ x, y }) => ({ x, y: tail - (y - tail) * 0.53 }));
  const hub = mix(0.16, -0.275, open);
  const shaftLength = mix(1.015, 0.483, approach);
  const hook = 0.115;
  const grip = crown + shaftLength - hook;
  const wood = 0.024;
  ctx.drawImage(
    images.handle,
    96,
    7,
    29,
    318,
    -wood / 2,
    crown + 0.012,
    wood,
    grip - crown,
  );
  ctx.drawImage(
    images.handle,
    0,
    335,
    137,
    140,
    -hook * 0.82,
    grip,
    hook,
    hook * (140 / 137),
  );

  if (frame.rig < 1) {
    ctx.globalAlpha = 1 - frame.rig;
    ctx.save();
    ctx.rotate(Math.PI);
    // Only use the original folded textile; the shaft and hook remain registered.
    ctx.drawImage(
      images.folded,
      0,
      158,
      167,
      598,
      -72 / 812,
      -260 / 812,
      167 / 812,
      598 / 812,
    );
    ctx.restore();
  }

  if (frame.rig > 0) {
    ctx.globalAlpha = frame.rig;

    dome(ctx, crown, front[8], front[0], radius, open);
    rim(ctx, front, 0.26);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#222720";
    ctx.fillRect(-1, -1, 2, 2);
    if (fabric) {
      ctx.fillStyle = fabric;
      ctx.fillRect(-1, -1, 2, 2);
    }

    ctx.beginPath();
    ctx.moveTo(back[0].x, back[0].y);
    rim(ctx, back, 0.12);
    rim(ctx, [...front].reverse(), 0.26);
    ctx.fillStyle = "rgba(10, 17, 15, 0.55)";
    ctx.fill();

    for (const [index, tip] of [...back, ...front].entries()) {
      ctx.beginPath();
      ctx.moveTo(0, index < back.length ? crown : hub);
      ctx.quadraticCurveTo(tip.x * 0.65, mix(crown, tip.y, 0.31), tip.x, tip.y);
      ctx.lineWidth =
        index < back.length ? 0.0025 : mix(0.0035, 0.002, approach);
      ctx.strokeStyle =
        index < back.length
          ? "rgba(231, 219, 178, 0.24)"
          : "rgba(185, 147, 91, 0.48)";
      ctx.stroke();
    }
    ctx.restore();

    for (const [index, edge] of [back, front].entries()) {
      ctx.beginPath();
      ctx.moveTo(edge[0].x, edge[0].y);
      rim(ctx, edge, index === 0 ? 0.12 : 0.26);
      ctx.strokeStyle = "rgba(210, 188, 143, 0.54)";
      ctx.lineWidth = mix(0.0028, 0.0017, approach);
      ctx.stroke();
    }

    for (const tip of front) {
      ctx.beginPath();
      ctx.ellipse(
        tip.x,
        tip.y,
        mix(0.0035, 0.0022, approach),
        0.0037,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = "#937b56";
      ctx.fill();
    }
  }
  ctx.restore();
}

function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 47.3) * 43758.5453;
  return value - Math.floor(value);
}

const rain = Array.from({ length: 126 }, (_, index) => ({
  x: noise(index),
  y: noise(index + 158),
  depth: noise(index + 300),
}));
const ripples = Array.from({ length: 10 }, (_, index) => ({
  x: noise(index + 512),
  y: noise(index + 900),
  cycle: 1.8 + noise(index + 336) * 2.1,
  phase: noise(index + 1137),
}));

export function paintRain(
  ctx: Context,
  { width, height }: Dimensions,
  seconds: number,
  elapsed: number,
  frame: OpeningFrame,
) {
  ctx.save();
  ctx.strokeStyle = "#e5e6cd";
  const count = width >= 800 ? rain.length : 74;

  for (let index = 0; index < count; index++) {
    const drop = rain[index];
    const length = 6 + 23 * drop.depth;
    const winding = width + 140;
    const x =
      ((((drop.x * winding - seconds * (23 + drop.depth * 42)) % winding) +
        winding) %
        winding) -
      15;
    const y =
      ((drop.y * (height + 40) + seconds * (270 + drop.depth * 425)) %
        (height + 40)) -
      20;
    const shelter = frame.approach > 0.45 && y < height * 0.29;
    ctx.globalAlpha = (0.075 + drop.depth * 0.34) * (shelter ? 0.27 : 1);
    ctx.lineWidth = 0.55 + 0.5 * drop.depth;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - length * 0.23, y + length);
    ctx.stroke();
  }

  ctx.lineWidth = 0.8;
  const horizon = mix(0.48, 0.63, frame.landscape);
  for (const ripple of ripples) {
    const age = (seconds / ripple.cycle + ripple.phase) % 1;
    if (age > 0.76) continue;
    const radius = 2 + age * (17 + 28 * ripple.y);
    ctx.globalAlpha = (1 - age / 0.76) * (0.18 + ripple.y * 0.25);
    ctx.beginPath();
    ctx.ellipse(
      width * ripple.x,
      height * (horizon + ripple.y * (0.97 - horizon)),
      radius,
      radius * (0.12 + ripple.y * 0.1),
      0,
      0,
      2 * Math.PI,
    );
    ctx.stroke();
  }

  // Water sheds from the tips when the fabrics pull taut, then from the low edge.
  for (let index = 0; index < 9; index++) {
    const edge = index / 8 - 0.5;
    const impulse = (elapsed - 0.83 - noise(index + 927) * 0.24) / 0.55;
    const drift =
      (seconds / (2.1 + noise(index + 357)) + noise(index + 61)) % 1;
    const shed = impulse >= 0 && impulse < 1;
    if (!shed && (drift > 0.17 || (frame.approach < 0.95 && index > 1)))
      continue;
    const travel = shed ? impulse : drift * 5.4;
    const span =
      frame.approach > 0.95
        ? width * 0.92
        : Math.min(width * 0.82, height * 0.42);
    const x =
      width * 0.5 +
      (shed || frame.approach > 0.95 ? edge * span : 1) +
      edge * travel * 20;
    const rimHeight = shed ? 0.48 : frame.approach > 0.95 ? 0.23 : 0.66;
    const y =
      height * rimHeight +
      (frame.approach > 0.95 ? Math.cos(edge * Math.PI) * 22 : 0) +
      travel ** 2 * 67;
    ctx.globalAlpha = (1 - travel) * 0.57;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 0.86, y + 4 + travel * 6);
    ctx.stroke();
  }
  ctx.restore();
}

export function fabricPattern(ctx: Context, image: HTMLImageElement) {
  // Sample inside the approved texture's irregular transparent edge.
  const tile = document.createElement("canvas");
  tile.width = tile.height = 316;
  tile.getContext("2d")?.drawImage(image, 53, 47, 316, 316, 0, 0, 316, 316);
  const pattern = ctx.createPattern(tile, "repeat");
  pattern?.setTransform(new DOMMatrix().scale(0.00124));
  return pattern;
}
