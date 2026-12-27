let dispose;
document.addEventListener("sky-ready", () => {
  dispose?.();
  dispose = init();
});
document.addEventListener("sky-stop", () => {
  dispose?.();
  dispose = undefined;
});
function init() {
  const controller = new AbortController();
  const { signal } = controller;
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s));
  const audio = $("audio"),
    music = $(".sound");
  if (audio && music) {
    const sync = () => {
      const on = !audio.paused;
      music.setAttribute("aria-pressed", String(on));
      music.setAttribute("aria-label", on ? "Pause music" : "Play music");
    };
    music.onclick = () => {
      if (audio.paused) {
        audio.volume = 0.52;
        audio.play().catch(() => {
          music.setAttribute("aria-label", "Retry music");
          music.title = "Music unavailable. Tap to retry.";
        });
      } else audio.pause();
    };
    audio.addEventListener("playing", sync, { signal });
    audio.addEventListener("pause", sync, { signal });
    sync();
  }
  if ($("#credits")) $("#credits").onclick = () => $("#sources").showModal();
  if ($("#open")) $("#open").onclick = () => $("#reply").showModal();
  all(".close").forEach((b) => (b.onclick = () => b.closest("dialog").close()));
  const timer = $(".countdown"),
    target = Date.parse(timer.dataset.start);
  function tick() {
    const n = Math.ceil((target - Date.now()) / 1000);
    timer.hidden = !(n > 0);
    if (n > 0)
      all(".countdown b").forEach((el, i) => {
        const v = [
          Math.floor(n / 86400),
          Math.floor(n / 3600) % 24,
          Math.floor(n / 60) % 60,
          n % 60,
        ][i];
        const item = String(v).padStart(2, "0");
        if (el.textContent !== item) el.textContent = item;
      });
  }
  tick();
  const interval = setInterval(tick, 1000);
  const events = $("#events"),
    rows = all("article");
  function fit() {
    if (signal.aborted) return;
    const title = $("h1");
    title.style.fontSize = "";
    const size = parseFloat(getComputedStyle(title).fontSize);
    const max = innerWidth * 0.87;
    if (title.scrollWidth > max)
      title.style.fontSize =
        Math.max(22, (size * max) / title.scrollWidth) + "px";
    title.classList.toggle("wrap", title.scrollWidth > max + 4);
  }
  document.fonts.ready.then(fit);
  const root = document.documentElement;
  const obs = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          obs.unobserve(entry.target);
        }
      }),
    { threshold: 0, rootMargin: "10% 0px" },
  );
  all(".rise").forEach((el) => obs.observe(el));
  root.classList.add("js");
  const canvas = $("canvas"),
    ctx = canvas.getContext("2d"),
    pref = matchMedia("(prefers-reduced-motion: reduce)");
  let w,
    h,
    sky = [],
    paused = pref.matches,
    frame,
    last = 0,
    progress = 0,
    seed = 38;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function size() {
    fit();
    w = innerWidth;
    h = innerHeight;
    const scale = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * scale;
    canvas.height = h * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    seed = 38;
    sky = Array.from(
      { length: Math.min(420, Math.ceil((w * h) / 2300)) },
      () => [rand() * w, rand() * h, rand() ** 3 * 1.18 + 0.28, rand() * 7],
    );
    scrollScene();
  }
  const clamp = (x) => Math.min(1, Math.max(0, x));
  function scrollScene() {
    const bottom = root.scrollHeight - h;
    progress = clamp(scrollY / Math.max(1, bottom));
    root.style.setProperty("--opening", 1 - clamp((scrollY / h) * 1.32));
    root.style.setProperty("--light", clamp((progress - 0.14) * 1.17));
    const sun = clamp(1 - (bottom - scrollY) / (h * 0.97));
    root.style.setProperty("--morning", sun * sun * (3 - 2 * sun));
    root.style.setProperty("--glow", clamp((progress - 0.36) * 1.85));
    const pos = h * 0.63;
    const box = events.getBoundingClientRect();
    events.style.setProperty("--line", clamp((pos - box.top) / box.height));
    rows.forEach((el) => {
      const r = el.getBoundingClientRect();
      el.classList.toggle("lit", r.top + r.height * 0.38 < pos);
    });
    if (paused) draw(0);
  }
  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    if (progress >= 0.999) return;
    const opening = 1 - clamp((scrollY / h) * 1.32);
    ctx.fillStyle = "#ffedc1";
    for (const [x, base, r, s] of sky) {
      const y = (base + h - (paused ? 0 : (progress * 200 + s * 6) % h)) % h;
      if (y > h * 0.64 && opening > 0.55) continue;
      ctx.globalAlpha =
        (0.58 + 0.32 * Math.sin(t * 0.0013 + s)) *
        (x > w * 0.19 && x < w * 0.81 ? 0.64 : 1);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (r > 1.39) {
        ctx.beginPath();
        ctx.moveTo(x - 4, y);
        ctx.lineTo(x + 4, y);
        ctx.moveTo(x, y - 6);
        ctx.lineTo(x, y + 6);
        ctx.strokeStyle = "#ffdf9d";
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }
    }
    const z = ((t + 1350) % 9600) / 1800;
    if (!paused && z < 1) {
      const x = w * (0.83 - 0.53 * z),
        y = h * (0.03 + 0.24 * z);
      const g = ctx.createLinearGradient(x, y, x + 90, y - 42);
      g.addColorStop(0, "#fff3ce");
      g.addColorStop(1, "#ffe0aa00");
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.35;
      ctx.globalAlpha = Math.sin(Math.PI * z);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 90, y - 42);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function animate(t) {
    if (t - last > 45) {
      draw(t);
      last = t;
    }
    frame = requestAnimationFrame(animate);
  }
  function mode() {
    cancelAnimationFrame(frame);
    root.classList.toggle("paused", paused);
    const button = $(".control");
    if (!button) return;
    button.title = paused ? "Play motion" : "Pause motion";
    button.setAttribute("aria-label", button.title);
    button
      .querySelector("path")
      .setAttribute("d", paused ? "M7 5L18 12L7 19Z" : "M9 6v12M15 6v12");
    if (!paused && !document.hidden) frame = requestAnimationFrame(animate);
    else draw(0);
  }
  $(".control").onclick = () => {
    paused = !paused;
    mode();
  };
  pref.addEventListener(
    "change",
    (e) => {
      paused = e.matches;
      mode();
    },
    { signal },
  );
  document.addEventListener("visibilitychange", mode, { signal });
  addEventListener("resize", size, { signal });
  addEventListener("scroll", scrollScene, { passive: true, signal });
  size();
  mode();
  return () => {
    controller.abort();
    obs.disconnect();
    cancelAnimationFrame(frame);
    clearInterval(interval);
    audio?.pause();
  };
}
