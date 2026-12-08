import { farewellProgress } from "./continuity";
import { createOpticalFilm, noorFilmAllowed } from "./optical-film";

const fields = {
  dark: { color: "#21150e", art: "/templates/noor/caustic-ripples.webp" },
  ivory: { color: "#f4e8d4", art: "/templates/noor/champagne.webp" },
  emerald: { color: "#163328", art: "/templates/noor/emerald.webp" },
} as const;
type Field = keyof typeof fields;

function fieldFor(node: HTMLElement): Field {
  return node.classList.contains("nr-ivory")
    ? "ivory"
    : node.classList.contains("nr-emerald")
      ? "emerald"
      : "dark";
}

export function stabiliseNoorLight(
  host: HTMLElement,
  world: HTMLElement,
  lightweight: boolean,
  isPaused: () => boolean,
) {
  const environment = world.parentElement!;
  const plates = document.createElement("div");
  plates.className = "nr-world-plates";
  environment.prepend(plates);
  const hero = host.querySelector<HTMLElement>(".nr-hero")!;
  const poster = hero.querySelector<HTMLImageElement>("img")!;
  const slot = hero.querySelector<HTMLElement>(".nr-film-slot");
  const farewell = host.querySelector<HTMLElement>(".nr-farewell")!;
  const stage = farewell.querySelector<HTMLElement>(".nr-ribbon-stage")!;
  const control = host.querySelector<HTMLButtonElement>(".nr-motion-control");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const portrait = window.matchMedia("(max-aspect-ratio: 4/5)");
  const film =
    slot && !lightweight && noorFilmAllowed()
      ? createOpticalFilm(host, slot)
      : undefined;
  let sections: HTMLElement[] = [];
  let geometryDirty = true;
  let frame = 0;
  let origin = 0;
  let viewport = 0;
  let finalTop = 0;
  let finalBottom = 0;
  let heroInView = false;
  let farewellInView = false;
  let rootInView = false;
  let lastApproach = "";

  function measuredGeometry() {
    const bounds = host.getBoundingClientRect();
    origin = bounds.top + window.scrollY;
    viewport = window.innerHeight;
    const bands: { tone: Field; top: number; bottom: number }[] = [];
    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      const top = rect.top - bounds.top;
      const bottom = rect.bottom - bounds.top;
      if (section === farewell) {
        finalTop = top;
        finalBottom = bottom;
      }
      const tone = fieldFor(section);
      const last = bands.at(-1);
      if (last?.tone === tone) last.bottom = bottom;
      else bands.push({ tone, top, bottom });
    }
    if (!bands.length) return;
    // Rotate the palette edge slightly so it follows the existing diagonal glass.
    const angle = Math.PI / 30;
    const paletteStop = (y: number) =>
      Math.round(y * Math.cos(angle) + bounds.width * 0.5 * Math.sin(angle));
    const colors = [fields[bands[0].tone].color + " 0px"];
    for (let index = 1; index < bands.length; index++) {
      const from = bands[index - 1];
      const to = bands[index];
      const edge = (from.bottom + to.top) / 2;
      const overlap = Math.min(
        viewport * 0.18,
        (from.bottom - from.top) * 0.32,
        (to.bottom - to.top) * 0.32,
      );
      colors.push(
        `${fields[from.tone].color} ${paletteStop(edge - overlap)}px`,
        `${fields[to.tone].color} ${paletteStop(edge + overlap)}px`,
      );
    }
    environment.style.backgroundImage = `linear-gradient(174deg, ${colors.join(", ")})`;
    const fragments = bands.flatMap(({ tone, top, bottom }, index) => {
      if (tone === "dark" && (index === 0 || index === bands.length - 1))
        return [];
      const plate = document.createElement("i");
      plate.dataset.field = tone;
      plate.style.top = `${top - viewport * 0.09}px`;
      plate.style.height = `${bottom - top + viewport * 0.18}px`;
      plate.style.backgroundImage = `url("${fields[tone].art}")`;
      return [plate];
    });
    plates.replaceChildren(...fragments);
    geometryDirty = false;
    host.dataset.stableWorld = "";
  }

  function paint() {
    frame = 0;
    if (geometryDirty) measuredGeometry();
    if (!farewellInView || reduced.matches || isPaused()) return;
    const ending = farewellProgress(
      window.scrollY - origin,
      finalTop,
      finalBottom,
      viewport,
    );
    const approach = ending.union.toFixed(3);
    if (lastApproach === approach) return;
    lastApproach = approach;
    stage.style.setProperty("--nr-approach", approach);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function resize() {
    geometryDirty = true;
    schedule();
  }
  function refresh() {
    const stopped = reduced.matches || isPaused();
    const dormant = document.hidden || stopped || !rootInView;
    host.dataset.lighting = stopped ? "static" : "lightweight";
    host.toggleAttribute("data-dormant", dormant);
    host.toggleAttribute("data-hero-visible", heroInView);
    host.toggleAttribute("data-farewell-visible", farewellInView);
    if (control) control.hidden = reduced.matches;
    if (film && poster.complete && poster.naturalWidth)
      film.set(!dormant && heroInView);
    schedule();
  }
  function scroll() {
    if (farewellInView && !isPaused() && !reduced.matches) schedule();
  }
  const size = new ResizeObserver(resize);
  size.observe(host);
  function findScenes() {
    sections.forEach((section) => size.unobserve(section));
    sections = Array.from(host.querySelectorAll<HTMLElement>(".nr-scene"));
    sections.forEach((section) => size.observe(section));
    resize();
  }
  const structure = new MutationObserver((records) => {
    if (
      records.some(({ addedNodes, removedNodes }) =>
        [...addedNodes, ...removedNodes].some(
          (node) =>
            node instanceof HTMLElement &&
            (node.matches(".nr-scene") || node.querySelector(".nr-scene")),
        ),
      )
    )
      findScenes();
  });
  const sight = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === host) rootInView = entry.isIntersecting;
      if (entry.target === hero) heroInView = entry.isIntersecting;
      if (entry.target === farewell) farewellInView = entry.isIntersecting;
    }
    refresh();
  });
  findScenes();
  structure.observe(host, { subtree: true, childList: true });
  sight.observe(host);
  sight.observe(hero);
  sight.observe(farewell);
  reduced.addEventListener("change", refresh);
  portrait.addEventListener("change", refresh);
  poster.addEventListener("load", refresh);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("resize", resize);
  window.addEventListener("scroll", scroll, { passive: true });
  refresh();

  return {
    refresh,
    dispose() {
      film?.dispose();
      cancelAnimationFrame(frame);
      size.disconnect();
      sight.disconnect();
      structure.disconnect();
      reduced.removeEventListener("change", refresh);
      portrait.removeEventListener("change", refresh);
      poster.removeEventListener("load", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", scroll);
      plates.remove();
      environment.style.removeProperty("background-image");
      for (const attr of [
        "stable-world",
        "hero-visible",
        "farewell-visible",
        "lighting",
        "dormant",
      ])
        host.removeAttribute(`data-${attr}`);
    },
  };
}
