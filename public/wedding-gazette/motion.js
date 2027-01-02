document.addEventListener("gazette-ready", () => {
  const root = document.querySelector("main");
  if (!root) return;
  const pictures = Array.from(root.querySelectorAll(".photo"));
  const viewer = document.getElementById("viewer");
  const signal = new AbortController();
  const on = (el, name, fn) =>
    el?.addEventListener(name, fn, { signal: signal.signal });
  let index = 0;
  function show(i) {
    index = (i + pictures.length) % pictures.length;
    const image = pictures[index].querySelector("img"),
      target = viewer.querySelector("img");
    target.src = image.src;
    target.alt = image.alt;
    viewer.querySelector("span").textContent =
      index + 1 + " / " + pictures.length;
  }
  pictures.forEach((button, i) => {
    on(button, "click", () => {
      show(i);
      viewer.showModal();
    });
  });
  on(viewer.querySelector("#prev"), "click", () => show(index - 1));
  on(viewer.querySelector("#next"), "click", () => show(index + 1));
  on(viewer, "keydown", (e) => {
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });
  let x;
  on(viewer, "touchstart", (e) => (x = e.touches[0].clientX));
  on(viewer, "touchend", (e) => {
    const dx = e.changedTouches[0].clientX - x;
    if (Math.abs(dx) > 48) show(index - Math.sign(dx));
  });
  document
    .querySelectorAll(".close")
    .forEach((b) => on(b, "click", () => b.closest("dialog").close()));
  on(document.querySelector("#rsvp"), "click", () =>
    document.querySelector("#card").showModal(),
  );
  const clock = document.getElementById("clock");
  function tick() {
    if (!clock || document.hidden) return;
    const t = Math.max(
      0,
      Math.floor((Date.parse(clock.dataset.start) - Date.now()) / 1000),
    );
    if (!t) {
      clock.textContent = "The big day has arrived!";
      return;
    }
    clock.querySelectorAll("strong").forEach((n, i) => {
      const s = String(
        [
          Math.floor(t / 86400),
          Math.floor(t / 3600) % 24,
          Math.floor(t / 60) % 60,
          t % 60,
        ][i],
      ).padStart(2, "0");
      if (n.textContent !== s) n.textContent = s;
    });
  }
  tick();
  const timer = clock ? setInterval(tick, 1000) : null;
  document.addEventListener(
    "gazette-stop",
    () => {
      signal.abort();
      clearInterval(timer);
      viewer.close();
      viewer.querySelector("img").removeAttribute("src");
    },
    { once: true },
  );
});
