let cleanup;
document.addEventListener("issue-ready", () => {
  cleanup?.();
  cleanup = init();
});
document.addEventListener("issue-stop", () => {
  cleanup?.();
  cleanup = null;
});
function init() {
  const controller = new AbortController();
  const { signal } = controller;
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s));
  $("#contents").onclick = () => $("#index").showModal();
  if ($("#credits")) $("#credits").onclick = () => $("#sources").showModal();
  all(".respond").forEach((b) => (b.onclick = () => $("#rsvp").showModal()));
  all(".close").forEach((b) => (b.onclick = () => b.closest("dialog").close()));
  function fit() {
    if (signal.aborted) return;
    all("h1 span").forEach((el) => {
      el.style.fontSize = "";
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (el.scrollWidth > el.clientWidth)
        el.style.fontSize =
          ((size * el.clientWidth) / el.scrollWidth) * 0.98 + "px";
    });
    update();
  }
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = preference.matches;
  const story = $(".story"),
    stage = $(".storyStage"),
    spreads = all(".spread"),
    opening = $(".opening"),
    desk = $(".desk"),
    nav = $("nav"),
    crops = all(".crop"),
    clamp = (v) => Math.max(0, Math.min(1, v));
  const last = spreads.length - 1;
  story.style.setProperty("--pages", spreads.length * 105 + "svh");
  let busy = false,
    slide = 0;
  function draw() {
    busy = false;
    if (signal.aborted) return;
    const H = innerHeight,
      top = story.getBoundingClientRect().top;
    const p = reduced
      ? 0
      : clamp(
          (nav.offsetHeight - top) /
            Math.max(1, story.offsetHeight - stage.offsetHeight),
        );
    const progress = clamp(
      scrollY / Math.max(1, document.documentElement.scrollHeight - H),
    );
    $(".progress").style.transform = "scaleX(" + progress + ")";
    opening.style.setProperty(
      "--p",
      reduced ? 0 : clamp(scrollY / (opening.offsetHeight - desk.offsetHeight)),
    );
    spreads.forEach((el, i) => {
      const t = i === 0 ? 1 : clamp((p * last - i + 0.78) / 0.64);
      const entry = t * t * (3 - 2 * t);
      el.style.transform = "translate3d(" + 100 * (1 - entry) + "%,0,0)";
      el.inert = !reduced && i !== Math.round(p * last);
    });
    slide = Math.round(p * last);
    $("#prev").disabled = slide === 0;
    $("#next").disabled = slide === last;
    $("#count").textContent =
      String(slide + 1).padStart(2, "0") +
      " / " +
      String(last + 1).padStart(2, "0");
    if (!reduced)
      crops.forEach((c) => {
        const r = c.getBoundingClientRect();
        if (r.bottom > 0 && r.top < H)
          c.style.setProperty(
            "--move",
            ((r.top + r.height / 2 - H / 2) / (H + r.height)) * 7 + "%",
          );
      });
  }
  function update() {
    if (!busy) {
      busy = true;
      requestAnimationFrame(draw);
    }
  }
  function mode() {
    document.documentElement.classList.toggle("reduced", reduced);
    $("#motion").textContent = reduced ? "Enable motion" : "Reduce motion";
    draw();
  }
  preference.addEventListener(
    "change",
    (e) => {
      reduced = e.matches;
      mode();
    },
    { signal },
  );
  $("#motion").onclick = () => {
    reduced = !reduced;
    mode();
  };
  $("#prev").onclick = () => turn(-1);
  $("#next").onclick = () => turn(1);
  function turn(dir) {
    const to =
      story.getBoundingClientRect().top +
      scrollY -
      nav.offsetHeight +
      clamp((slide + dir) / last) * (story.offsetHeight - stage.offsetHeight);
    scrollTo({ top: to, behavior: "smooth" });
  }
  all('a[href^="#"]').forEach((link) =>
    link.addEventListener(
      "click",
      (e) => {
        e.preventDefault();
        $("#index").close();
        const to = $(link.getAttribute("href"));
        to.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
      },
      { signal },
    ),
  );
  addEventListener("scroll", update, { passive: true, signal });
  addEventListener("resize", fit, { signal });
  addEventListener("load", update, { signal });
  mode();

  fit();
  document.fonts.ready.then(fit);
  return () => controller.abort();
}
