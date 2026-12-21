let cleanup = () => {};
document.addEventListener("hours-stop", () => cleanup());
document.addEventListener("hours-ready", () => {
  cleanup();
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s));
  const root = document.documentElement,
    programme = $("#programme"),
    stage = $(".stage"),
    hero = $("#start"),
    final = $(".encore"),
    pref = matchMedia("(prefers-reduced-motion: reduce)");

  let still = pref.matches,
    flashed = false,
    raf;
  const slides = all("article"),
    markers = all(".markers button"),
    last = slides.length - 1;
  markers.forEach((b, i) => (b.onclick = () => go(i)));
  const timer = $("#timer"),
    start = Date.parse(timer?.dataset.start);
  const pad = (n) => String(n).padStart(2, "0");
  function tick() {
    if (!timer) return;
    const n = Math.ceil((start - Date.now()) / 1000);
    timer.hidden = n <= 0;
    if (n <= 0) return;
    const parts = [
      Math.floor(n / 86400),
      Math.floor(n / 3600) % 24,
      Math.floor(n / 60) % 60,
      n % 60,
    ];
    all("#timer strong").forEach((el, i) => {
      if (el.textContent !== pad(parts[i])) el.textContent = pad(parts[i]);
    });
  }

  tick();
  const interval = timer ? setInterval(tick, 1000) : null;
  const music = $("audio"),
    sound = $("#music");
  if (music && sound) {
    function sync() {
      sound.setAttribute("aria-pressed", String(!music.paused));
      sound.setAttribute(
        "aria-label",
        music.paused ? "Play music" : "Pause music",
      );
    }
    music.onplaying = sync;
    music.onpause = sync;
    sound.onclick = () => {
      if (music.paused) {
        music.volume = 0.5;
        music
          .play()
          .catch(() => sound.setAttribute("aria-label", "Retry music"));
      } else music.pause();
    };
  }
  for (const [trigger, id] of [
    ["menu", "index"],
    ["credits", "details"],
    ["respond", "rsvp"],
  ]) {
    const button = $("#" + trigger);
    if (button) button.onclick = () => $("#" + id).showModal();
  }
  all(".close").forEach(
    (el) => (el.onclick = () => el.closest("dialog").close()),
  );
  all('a[href^="#"]').forEach(
    (a) =>
      (a.onclick = (e) => {
        e.preventDefault();
        $("#index").close();
        $(a.getAttribute("href")).scrollIntoView({
          behavior: still ? "instant" : "smooth",
        });
      }),
  );
  const obs = new IntersectionObserver(
    (list) =>
      list.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("seen");
          obs.unobserve(e.target);
        }
      }),
    { rootMargin: "6% 0px" },
  );
  all(".reveal").forEach((el) => obs.observe(el));
  root.classList.add("js");
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => x * x * (3 - 2 * x);
  let current = -1,
    queued = false;
  const crops = all(".veil,.portrait");
  function draw() {
    queued = false;
    const H = innerHeight;
    root.style.setProperty(
      "--read",
      clamp(scrollY / Math.max(1, root.scrollHeight - H)),
    );
    root.classList.toggle("past", scrollY > H * 0.7);
    const prog = programme.getBoundingClientRect(),
      fin = final.getBoundingClientRect();
    const stacked = still || programme.matches(".expanded,.overflowing");
    const p = stacked
      ? 0
      : clamp(-prog.top / Math.max(1, prog.height - stage.offsetHeight)) * last;
    const now = Math.round(p);
    if (current !== now) {
      current = now;
      if (
        !stacked &&
        !flashed &&
        slides[now].dataset.party &&
        prog.top <= 0 &&
        prog.bottom >= H * 0.8
      ) {
        flashed = true;
        stage.animate(
          [{ opacity: 0 }, { opacity: 0.23, offset: 0.2 }, { opacity: 0 }],
          { duration: 460, pseudoElement: "::after" },
        );
      }
      markers.forEach((el, i) =>
        el.setAttribute("aria-current", i === current ? "true" : "false"),
      );
      $("#prev").disabled = current === 0;
      $("#next").disabled = current === last;
    }
    slides.forEach((el, i) => {
      const d = p - i;
      el.inert = !stacked && i !== current;
      el.style.setProperty(
        "--show",
        stacked || i === 0 ? 1 : ease(clamp((d + 0.75) / 0.5)),
      );
      el.style.setProperty("--offset", stacked ? "0px" : -d * 11 + "vh");
      el.style.setProperty("--zoom", still ? 0 : clamp((d + 0.75) / 1.5));
    });
    hero.style.setProperty("--exit", still ? 0 : clamp(scrollY / (H * 0.86)));
    const end = still ? 0 : clamp((H * 0.55 - fin.top) / H);
    final.style.setProperty("--end", end);

    for (const el of crops) {
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < H)
        el.style.setProperty(
          "--dy",
          still
            ? "0%"
            : ((r.top + r.height / 2 - H / 2) / (H + r.height)) * 10 + "%",
        );
    }
  }
  function refresh() {
    if (!queued) {
      queued = true;
      raf = requestAnimationFrame(draw);
    }
  }
  function go(i) {
    const top =
      scrollY +
      programme.getBoundingClientRect().top +
      clamp(i / (last || 1)) * (programme.offsetHeight - stage.offsetHeight);
    scrollTo({ top, behavior: still ? "instant" : "smooth" });
  }
  $("#prev").onclick = () => go(current - 1);
  $("#next").onclick = () => go(current + 1);
  function motion() {
    root.classList.toggle("still", still);
    root.classList.toggle("play", !still);
    $("#motion").textContent = still ? "Enable motion" : "Reduce motion";
    fit();
    draw();
  }
  $("#motion").onclick = () => {
    still = !still;
    motion();
  };
  pref.addEventListener(
    "change",
    (e) => {
      still = e.matches;
      motion();
    },
    options,
  );
  function fit() {
    const names = $("h1");
    names.style.fontSize = "";
    const size = parseFloat(getComputedStyle(names).fontSize);
    const longest = Math.max(...all("h1 span").map((el) => el.scrollWidth));
    if (longest > names.clientWidth * 0.77)
      names.style.fontSize = (size * names.clientWidth * 0.77) / longest + "px";
    programme.classList.remove("overflowing");
    if (
      !still &&
      slides.some(
        (el) => el.querySelector(".credit").offsetHeight > innerHeight * 0.8,
      )
    )
      programme.classList.add("overflowing");
    refresh();
  }
  addEventListener("resize", fit, options);
  addEventListener("scroll", refresh, { passive: true, ...options });
  document.fonts.ready.then(() => {
    if (!controller.signal.aborted) fit();
  });
  cleanup = () => {
    controller.abort();
    obs.disconnect();
    clearInterval(interval);
    cancelAnimationFrame(raf);
    music?.pause();
  };

  motion();
});
