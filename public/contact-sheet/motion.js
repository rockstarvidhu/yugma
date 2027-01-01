let stop;
document.addEventListener("sheet-ready", () => {
  stop?.();
  stop = mountSheet();
});
document.addEventListener("sheet-stop", () => {
  stop?.();
  stop = null;
});
function mountSheet() {
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s));
  const roll = $("#roll"),
    stage = $(".stage"),
    header = $("#start"),
    motion = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = motion.matches;

  const sources = all("#sources span");
  const state = {
    first: $("#first").textContent,
    second: $("#second").textContent,
    photos: sources.map((el) => el.dataset.src),
    cover: Number(roll.dataset.cover),
  };
  const film = $("#film"),
    canvas = $("canvas"),
    ctx = canvas.getContext("2d");
  let idx = state.cover,
    drag = 0,
    origin,
    anchor,
    version = 0,
    tiles = [],
    eventsPhotos = all(".little");
  const node = (tag, text = "") => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  const pair = () => state.first + " & " + state.second;
  const mod = (v, n) => ((v % n) + n) % n;
  for (let i = 0; i < 13; i++) {
    const cell = node("div");
    cell.className = "cell";
    cell.append(node("sup"), node("img"), node("sub"));
    if (i === 6)
      cell.insertAdjacentHTML(
        "beforeend",
        '<svg viewBox="0 0 100 43" class="loop"><path d="M77 5C48 -2 0 8 4 26S105 45 96 17C91 -1 29 2 10 16"/></svg>',
      );
    roll.append(cell);
  }
  const selected = roll.children[6],
    cells = all(".cell"),
    overlays = all(".mast,h1,.date,#scroll,#swipe");
  function showFrame() {
    const photos = state.photos;
    cells.forEach((cell, i) => {
      const j = mod(idx + i - 6, photos.length),
        number = String(j + 1).padStart(2, "0");
      cell.firstChild.textContent = "YUGMA 400  ▸ " + number;
      cell.querySelector("sub").textContent = number + " A  ▸  35MM";
      const img = cell.querySelector("img");
      if (img.getAttribute("src") !== photos[j]) img.src = photos[j];
      img.style.transformOrigin = sources[j].dataset.focus || "";
      img.style.objectViewBox = sources[j].dataset.crop || "";
      img.style.scale = sources[j].dataset.scale || "";
      img.style.clipPath = sources[j].dataset.clip || "";
      img.toggleAttribute("data-current-frame", i === 6);
      img.style.objectPosition = sources[j].dataset.focus || "";
      img.alt = i === 6 ? pair() + " · frame " + number : "";
    });
    roll.setAttribute(
      "aria-label",
      "Filmstrip, frame " +
        (idx + 1) +
        " of " +
        photos.length +
        ". Swipe or use arrow keys to select.",
    );
  }
  function focusFrame(event) {
    const next = state.photos.indexOf(event.detail);
    if (next < 0) return;
    if (idx !== next) {
      idx = next;
      showFrame();
    }
  }
  document.addEventListener("sheet-focus", focusFrame);
  const framing = new MutationObserver(() => showFrame());
  for (const source of sources)
    framing.observe(source, {
      attributes: true,
      attributeFilter: ["data-focus", "data-scale", "data-clip"],
    });
  function shiftFrame(dir) {
    idx = mod(idx + dir, state.photos.length);
    showFrame();
    if (!paused)
      cells.forEach((c) =>
        c
          .querySelector("img")
          .animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 190 }),
      );
  }
  roll.onpointerdown = (e) => {
    if (scrollY > H * 0.15 || !e.isPrimary) return;
    if (!sources.length) return;
    roll.setPointerCapture(e.pointerId);
    origin = e.clientX;
    anchor = e.clientY;
    start = performance.now() - 2000;
  };
  roll.onpointermove = (e) => {
    if (origin == null || !e.isPrimary) return;
    if (Math.abs(e.clientY - anchor) > Math.abs(e.clientX - origin)) return;
    drag = Math.max(-w, Math.min(w, e.clientX - origin));
    tick();
  };
  roll.onlostpointercapture = () => {
    origin = null;
    drag = 0;
    tick();
  };
  roll.onpointerup = (e) => {
    if (origin == null || !e.isPrimary) return;
    const dx = e.clientX - origin;
    if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(e.clientY - anchor))
      shiftFrame(-Math.sign(dx));
    else if (Math.abs(dx) < 8 && Math.abs(e.clientX - W / 2) > w / 2)
      shiftFrame(Math.sign(e.clientX - W / 2));
    origin = null;
    drag = 0;
    tick();
  };
  roll.onkeydown = (e) => {
    if (!sources.length) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      shiftFrame(e.key === "ArrowRight" ? 1 : -1);
    }
  };
  async function makeMosaic() {
    const token = ++version;
    const initials = [state.first, state.second].map((name) =>
      [
        ...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
          name.trim(),
        ),
      ][0].segment.toLocaleUpperCase(),
    );
    film.setAttribute("aria-label", initials.join(" and ") + " in photographs");
    film.querySelectorAll("img").forEach((el) => el.remove());
    tiles = [];
    ctx.clearRect(0, 0, 1200, 600);
    const photos = await Promise.all(
      state.photos.map(async (src) => {
        let im = new Image();
        im.src = src;
        try {
          await im.decode();
          return im;
        } catch {
          return null;
        }
      }),
    );
    if (token !== version) return;
    const usable = photos.filter(Boolean);
    if (!usable.length) return;
    ctx.save();
    ctx.fillStyle = "#473624";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    initials.forEach((letter, i) => {
      ctx.font = "bold 690px Georgia,serif";
      const metrics = ctx.measureText(letter);
      const size = Math.min(
        690,
        (690 * 510) /
          (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent),
      );
      ctx.font = "bold " + size + "px Georgia,serif";
      const m = ctx.measureText(letter);
      ctx.fillText(
        letter,
        310 + i * 580,
        300 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
        550,
      );
    });
    ctx.globalCompositeOperation = "source-in";
    const grid = node("canvas");
    grid.width = 1200;
    grid.height = 600;
    const g = grid.getContext("2d");
    g.fillStyle = "#f3e8d3";
    g.fillRect(0, 0, 1200, 600);
    for (let i = 0; i < 18; i++) {
      const img = usable[(i + state.cover) % usable.length],
        side = Math.min(img.width, img.height);
      const x = (i % 6) * 200,
        y = Math.floor(i / 6) * 200;
      g.drawImage(
        img,
        (img.width - side) / 2,
        (img.height - side) * 0.36,
        side,
        side,
        x,
        y,
        196,
        196,
      );
      const tile = node("img");
      tile.src = img.src;
      tile.alt = "";
      tile.style.left = x / 12 + "%";
      tile.style.top = y / 6 + "%";
      film.append(tile);
      tiles.push(tile);
    }
    ctx.drawImage(grid, 0, 0);
    ctx.restore();
    tick();
  }
  function assemble() {
    const p = paused
      ? 1
      : clamp(
          (H - $("#initials").getBoundingClientRect().top) /
            Math.min(H * 0.56, 360),
        );
    canvas.style.opacity = ease((p - 0.45) / 0.5);
    tiles.forEach((tile, i) => {
      const left = 1 - ease((p - ((i * 7) % 18) * 0.009) / 0.84);
      tile.style.opacity = 1 - ease((p - 0.52) / 0.43);
      tile.style.transform =
        "translate(" +
        Math.sin(4 * i + 1) * left * 135 +
        "%," +
        Math.cos(i * 3.8) * left * 160 +
        "%) rotate(" +
        left * (i % 2 ? 1 : -1) * (((i * 9) % 42) + 9) +
        "deg)";
    });
  }
  const clamp = (x) => Math.min(1, Math.max(0, x)),
    ease = (x) => {
      x = clamp(x);
      return x * x * (3 - 2 * x);
    };
  const prints = all("figure"),
    loop = $(".loop");
  let frame = 0,
    start = performance.now(),
    W,
    H,
    w,
    h,
    edge,
    top;
  function layout() {
    stage.style.display = "";
    W = stage.clientWidth;
    H = stage.clientHeight;
    const title = $("h1");
    title.style.fontSize = "";
    title.style.width = "max-content";
    const measured = title.offsetWidth;
    title.style.width = "";
    if (measured > W * 0.9)
      title.style.fontSize =
        (parseFloat(getComputedStyle(title).fontSize) * W * 0.9) / measured +
        "px";
    roll.style.height = "";
    selected.style.width = "";
    w = parseFloat(getComputedStyle(cells[5]).width);
    // Keep the moving strip between the names and the measured wedding details.
    // The opening film border occupies the space later used by the shortcuts.
    const date = $(".date");
    const swipe = $("#swipe");
    const clearance = Math.ceil(W * 0.045) + 5;
    const above = title.offsetTop + title.offsetHeight / 2 + clearance;
    const below = date.offsetTop - clearance - swipe.offsetHeight;
    h = Math.min(roll.offsetHeight, Math.max(72, below - above));
    roll.style.top = (above + below) / 2 + "px";
    swipe.style.top = date.offsetTop - swipe.offsetHeight - 2 + "px";
    edge = parseFloat(getComputedStyle(selected).paddingTop);
    top = parseFloat(getComputedStyle(roll).top);
    tick();
  }
  function tick() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    const p =
        header.offsetHeight > H
          ? clamp(scrollY / (header.offsetHeight - H))
          : 0,
      z = paused ? 0 : ease((p - 0.12) / 0.72),
      t = paused ? 1 : ease((now - start) / 1450);
    if (t < 1) tick();
    stage.style.visibility =
      scrollY > header.offsetHeight ? "hidden" : "visible";
    const shift = drag + (paused ? 0 : w * 1.15 * (1 - t) * (1 - z));
    const spin = (W > 670 ? -3 : -5) * (1 - z);
    const height = h + (H + 2 * edge + 4 - h) * z;
    roll.style.height = height + "px";
    selected.style.width = w + (W + 12 - w) * z + "px";
    roll.style.transform =
      "translate(-50%,-50%) translate3d(" +
      shift +
      "px," +
      (H / 2 - top) * z +
      "px,0) rotate(" +
      spin +
      "deg)";
    for (const el of overlays) {
      el.style.opacity = 1 - ease(p / 0.31);
      el.inert = p > 0.31;
    }
    loop.style.opacity = 1 - ease(p / 0.36);
    $(".reveal").style.opacity = ease((p - 0.58) / 0.36);
    roll.style.opacity = 0.54 + 0.46 * t;
    const travel = (el) =>
      paused
        ? 0
        : clamp((H - el.getBoundingClientRect().top) / (H + el.offsetHeight)) -
          0.5;
    if (prints.length) {
      const pair = $(".prints");
      const f = travel(pair);
      // Longer captions need clear inner edges throughout the scroll.
      const tilt = pair.hasAttribute("data-family") ? 0.25 : 1;
      prints[0].style.transform =
        "translateY(" + f * 82 + "px) rotate(" + (-8 + f * 9) * tilt + "deg)";
      prints[1].style.transform =
        "translateY(" +
        (14 - f * 82) +
        "px) rotate(" +
        (6 - f * 9) * tilt +
        "deg)";
    }
    eventsPhotos.forEach((el, i) =>
      el.style.setProperty(
        "--tilt",
        (i % 2 ? 1 : -1) * (2 + travel(el) * 7) + "deg",
      ),
    );
    if (sources.length) assemble();
  }
  function control() {
    stage.classList.toggle("paused", paused);
    $("#pause").textContent = paused ? "▷" : "Ⅱ";
    $("#pause").setAttribute(
      "aria-label",
      paused ? "Play motion" : "Pause motion",
    );
    tick();
  }
  $("#pause").onclick = () => {
    paused = !paused;
    start = performance.now() - 2000;
    control();
  };
  motion.onchange = () => {
    paused = motion.matches;
    control();
  };
  $("#scroll").onclick = () =>
    scrollTo({
      top: header.offsetHeight > H ? header.offsetHeight - H : H,
      behavior: paused ? "instant" : "smooth",
    });
  addEventListener("scroll", tick, { passive: true });
  const detailsSize = new ResizeObserver(layout);
  detailsSize.observe($(".date"));
  addEventListener("resize", layout);
  addEventListener("load", layout);

  let active = true;
  if (sources.length) {
    showFrame();
    makeMosaic();
  }
  layout();
  control();
  document.fonts.ready.then(() => {
    if (active) layout();
  });
  return () => {
    document.removeEventListener("sheet-focus", focusFrame);
    detailsSize.disconnect();
    framing.disconnect();
    active = false;
    version++;
    cancelAnimationFrame(frame);
    motion.onchange = null;
    removeEventListener("scroll", tick);
    removeEventListener("resize", layout);
    removeEventListener("load", layout);
    roll.replaceChildren();
    film.querySelectorAll("img").forEach((el) => el.remove());
  };
}
