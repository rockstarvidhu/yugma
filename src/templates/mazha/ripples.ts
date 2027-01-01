// Coordinates are relative to the original 941px-wide backwater painting.
type Area = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

type Ripple = { x: number; y: number; radius: number; phase: number };

export function placeRipples(start: number, bottom: number, areas: Area[]) {
  const rings: Ripple[] = [];
  // Stagger adjacent impacts so even solid blocks of copy have moving water
  // in the margins. Choose a free gap instead of discarding blocked drops.
  for (let y = start; y < bottom; y += 118 + Math.random() * 56) {
    const occupied = areas
      .filter((area) => area.top < y + 42 && area.bottom > y - 68)
      .sort((a, b) => a.left - b.left);
    let left = 0;
    const gaps = [];
    for (const area of occupied) {
      if (area.left > left) gaps.push([left, area.left]);
      left = Math.max(left, area.right);
    }
    if (left < 941) gaps.push([left, 941]);
    const open = gaps.filter(([a, b]) => b - a >= 44);
    if (!open.length) continue;
    const wide = open.filter(([a, b]) => b - a >= 125);
    const choices = wide.length ? wide : open;
    const index = rings.length;
    const [a, b] = choices[index % choices.length];
    // Outer arcs can run off the painting, but never into the copy.
    const outerLeft = a === 0;
    const outerRight = b === 941;
    const radius = Math.min(
      76 + Math.random() * 18,
      (b - a - 8) * (outerLeft || outerRight ? 0.62 : 0.5),
    );
    const min = a + (outerLeft ? Math.min(0.5 * radius, 42) : radius + 4);
    const max = b - (outerRight ? Math.min(0.5 * radius, 42) : radius + 4);
    const x = min + Math.random() * (max - min);
    rings.push({
      x,
      y,
      radius,
      phase: (index * 0.382 + Math.random() * 0.1) % 1,
    });
  }
  return rings;
}

export function drawRipples(
  ctx: CanvasRenderingContext2D,
  rings: Ripple[],
  seconds: number,
  offset: number,
  height: number,
) {
  ctx.save();
  ctx.lineCap = "round";
  for (const ring of rings) {
    const { x, radius } = ring;
    const y = ring.y - offset;
    if (y < -40 || y > height + 60) continue;
    const age = (seconds / 3.65 + ring.phase) % 1;
    if (age >= 0.82) continue;
    const progress = age / 0.82;

    // A bright bead rebounds at impact, then falls back between two sprays.
    if (progress < 0.27) {
      const bounce = progress / 0.27;
      const lift = 4 * bounce * (1 - bounce);
      for (const side of [-1, 0, 1]) {
        const dx = x + side * bounce * Math.min(32, radius * 0.58);
        const dy = y - lift * (side ? 24 : 54);
        const r = side ? 4 : 8;
        ctx.globalAlpha = Math.min(1, lift * 2);
        ctx.fillStyle = "#bbfff5";
        ctx.beginPath();
        ctx.ellipse(dx, dy, r, r * 1.28, 0, 0, Math.PI * 2);
        ctx.strokeStyle = "#06443f";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(dx - r * 0.28, dy - r * 0.45, r * 0.46, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // A darker trough and a broken highlight give each wave depth even
    // against the grain in the illustrated water.
    for (const delay of [0, 0.15, 0.31]) {
      const f = (progress - delay) / (1 - delay);
      if (f <= 0) continue;
      const w = radius * (1 - delay) * (1 - (1 - f) ** 2);
      // Hold the crest through mid-expansion, then fade out at the rim.
      const opacity = (1 - delay) * (1 - f ** 3) ** 2;
      ctx.beginPath();
      ctx.ellipse(x, y + 2, w, w * 0.28, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#002c2d";
      ctx.lineWidth = 5;
      ctx.globalAlpha = 0.82 * opacity;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y, w, w * 0.28, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#b5f7ea";
      ctx.lineWidth = 3.8;
      ctx.globalAlpha = 0.92 * opacity;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y, w, w * 0.28, 0, 0.65, 2.25);
      ctx.strokeStyle = "#fffbe1";
      ctx.globalAlpha = opacity;
      ctx.stroke();
    }
  }
  ctx.restore();
}
