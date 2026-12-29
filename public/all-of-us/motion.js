// The parent renders the programme in this isolated frame before starting motion.
let stop;
document.addEventListener("album-ready", () => {
  stop?.();
  // Preserve empty tiles so every source retains its template index.
  stop = animate(
    [...document.querySelectorAll("#sources > span")].map(
      (slot) => slot.firstElementChild ?? slot,
    ),
  );
});
document.addEventListener("album-stop", () => {
  stop?.();
  stop = undefined;
});
function animate(photos) {
  const order = [4, 9, 0, 2, 13, 7, 12, 1, 6, 11, 5, 17, 8, 10, 14, 3, 16, 15];

  const $ = (s) => document.querySelector(s),
    clamp = (x) => Math.min(1, Math.max(0, x)),
    ease = (x) => {
      x = clamp(x);
      return x * x * (3 - 2 * x);
    },
    mix = (x, y, f) => x + (y - x) * f;
  const editing = $("#wall").hasAttribute("data-editing");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduced.matches,
    phase = 0,
    last = 0,
    raf = 0,
    W,
    H,
    cols,
    rows,
    tiles = [],
    hero;
  const create = (el, id) => {
    const pic = photos[id].cloneNode();
    pic.dataset.sourceIndex = String(id);
    pic.alt = "";
    el.append(pic);
    return pic;
  };
  function applyCrop(pic) {
    const style = photos[Number(pic.dataset.sourceIndex)].style;
    pic.style.objectPosition = style.objectPosition;
    if (style.scale) {
      pic.style.objectViewBox = style.objectViewBox;
      pic.style.transformOrigin = style.transformOrigin;
      pic.style.clipPath = style.clipPath;
      pic.style.transform += " scale(" + style.scale + ")";
    }
  }
  const crops = new MutationObserver(() => tick());
  photos.forEach((photo) =>
    crops.observe(photo, { attributes: true, attributeFilter: ["style"] }),
  );
  const ending = Array.from({ length: 18 }, (_, i) => create($("#heart"), i));
  function resize() {
    W = $(".screen").clientWidth;
    H = $(".screen").clientHeight;
    if (!W || !H) return;
    cols = W < 700 ? 3 : W / H > 1.9 ? 7 : 5;
    rows = 2 * Math.ceil(H / ((W / cols) * 1.45) / 2) + 3;
    $("#wall").replaceChildren();
    tiles = [];
    let count = 0;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        let x = i - (cols - 1) / 2,
          y = j - (rows - 1) / 2;
        tiles.push({ x, y });
      }
    tiles.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    for (const t of tiles) {
      t.pic = create($("#wall"), order[count++ % 18]);
      if (!t.x && !t.y) {
        hero = t.pic;
        hero.style.zIndex = 1;
      }
    }
    tick();
  }
  function controls() {
    $("#pause").innerHTML =
      '<svg viewBox="0 0 20 20"><path d="' +
      (paused ? "M5 2L18 10 5 18Z" : "M4 3H8V17H4ZM12 3H16V17H12Z") +
      '"/></svg>';
    $("#pause").setAttribute(
      "aria-label",
      paused ? "Play photo motion" : "Pause photo motion",
    );
  }
  $("#pause").onclick = () => {
    paused = !paused;
    controls();
    tick();
  };
  function tick() {
    if (!raf) raf = requestAnimationFrame(draw);
  }
  function draw(now) {
    raf = 0;
    let y = scrollY,
      progress = clamp(y / Math.max(1, $("#start").offsetHeight - H)),
      end = clamp(
        (H - $("#finish").getBoundingClientRect().top - H) /
          Math.max(1, $("#finish").offsetHeight - H),
      );
    let cw = W / cols,
      ch = Math.min(cw * 1.46, H * 0.42),
      gap = W < 700 ? 3 : 5;
    if (!editing && !paused && W && H && y < H * 1.24 && !document.hidden) {
      phase += Math.min(50, now - last) * 0.00038;
      tick();
    }
    last = now;
    const zoom = paused ? 0 : ease(progress / 0.94),
      fade = ease(progress / 0.43);
    if (y < H * 2.3) {
      for (const { x, y: row, pic } of tiles) {
        const shift = editing
          ? 0
          : (Math.sin(phase + x * 0.12) * 0.19 + 0.17) *
            (Math.abs(x) % 2 ? 1 : -1) *
            ch *
            (1 - zoom);
        const w = mix(cw - gap, W, zoom),
          h = mix(ch - gap, H, zoom);
        if (
          Math.abs(x) * (w + gap) > (W + w) / 2 ||
          Math.abs(row * (h + gap) + shift) > (H + h) / 2
        ) {
          if (!pic.hidden) {
            pic.hidden = true;
            pic.style.display = "none";
          }
          continue;
        }
        pic.hidden = false;
        const px = (W - w) / 2 + x * (w + gap),
          py = (H - h) / 2 + row * (h + gap) + shift;
        pic.style.cssText =
          "width:" +
          w +
          "px;height:" +
          h +
          "px;transform:translate3d(" +
          px +
          "px," +
          py +
          "px,0);left:0;top:0;z-index:" +
          (pic === hero ? 1 : 0);
        applyCrop(pic);
      }
      $("#cover").style.opacity = 1 - fade;
      $("#cover").style.visibility = fade === 1 ? "hidden" : "visible";
      $(".screen").style.setProperty("--shade", paused ? 1 : 1 - zoom * 0.9);
      $("#letter").style.opacity = ease((progress - 0.62) / 0.33);
    }
    $("#pause").hidden = editing || y > H * 1.32;
    $("#pause").style.display = editing || y > H * 1.32 ? "none" : "grid";
    for (const [i, img] of [
      ...document.querySelectorAll(".pair img"),
    ].entries()) {
      const f = clamp(
        (H - $(".pair").getBoundingClientRect().top) /
          (H + $(".pair").offsetHeight),
      );
      img.style.transform =
        "translateY(" +
        (i === 1 ? -1 : 1) * (paused ? 0 : f - 0.5) * 120 +
        "px)";
    }
    if ($("#finish").getBoundingClientRect().top > H) return;
    const f = paused ? 1 : ease(end / 0.85),
      s = Math.min(W / 7.55, (H * 0.59) / 5.7),
      grid = W > H ? 6 : 3;
    const points = [
      [-1.48, 0],
      [1.48, 0],
      [-2.5, 0.78],
      [-1.5, 1],
      [-0.5, 1.16],
      [0.5, 1.16],
      [1.5, 1],
      [2.5, 0.78],
      [-2, 1.86],
      [-1, 2.15],
      [0, 2.24],
      [1, 2.15],
      [2, 1.86],
      [-1, 3.18],
      [0, 3.29],
      [1, 3.18],
      [0, 4.22],
      [0, 1.65],
    ];
    ending.forEach((pic, i) => {
      let [a, b] = points[i],
        w = mix(W / grid, s * 1.08, f),
        h = mix(H / (18 / grid), s * 1.34, f),
        x = mix(((i % grid) * W) / grid, W / 2 + a * s - w / 2, f),
        yy = mix(
          (Math.floor(i / grid) * H) / (18 / grid),
          Math.max(H * 0.055, (H * 0.68 - 5.6 * s) / 2) + b * s,
          f,
        );
      pic.style.cssText =
        "left:0;top:0;width:" +
        w +
        "px;height:" +
        h +
        "px;border:" +
        f * 3 +
        "px solid #fff6e9;box-shadow:0 2px 12px #13060355;transform:translate3d(" +
        x +
        "px," +
        yy +
        "px,0) rotate(" +
        f * (((i * 13) % 23) - 11) +
        "deg)";
      applyCrop(pic);
    });
    $("#reply").style.opacity = ease((f - 0.55) / 0.45);
    $("#reply").inert = f < 0.6;
  }
  controls();
  resize();
  addEventListener("resize", resize);
  addEventListener("scroll", tick, { passive: true });
  document.addEventListener("visibilitychange", tick);
  return () => {
    crops.disconnect();
    cancelAnimationFrame(raf);
    removeEventListener("resize", resize);
    removeEventListener("scroll", tick);
    document.removeEventListener("visibilitychange", tick);
    $("#wall")?.replaceChildren();
    $("#heart")?.replaceChildren();
  };
}
