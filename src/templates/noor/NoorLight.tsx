"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import {
  atmospheres,
  easedRange,
  sampleLight,
  type Scene,
} from "./light-score";
import { farewellProgress, opticalOverlap } from "./continuity";
import { createOpticalFilm, noorFilmAllowed } from "./optical-film";
import "./living-light.css";

const sceneNames = [
  "hero",
  "verse",
  "formal",
  "gallery",
  "count",
  "venue",
  "rsvp",
  "farewell",
] as const;
const names = { ...atmospheres, count: atmospheres.countdown };
const limit = (value: number) => Math.min(1, Math.max(0, value));
const plates = [
  "/templates/noor/ribbon-a.webp",
  "/templates/noor/ribbon-b.webp",
] as const;
function sceneAtmosphere(node: HTMLElement) {
  const name = sceneNames.find((key) => node.classList.contains("nr-" + key));
  return name
    ? names[name]
    : node.classList.contains("nr-emerald")
      ? atmospheres.emerald
      : node.classList.contains("nr-ivory")
        ? atmospheres.ivory
        : atmospheres.espresso;
}

export function GlassStage() {
  return (
    <div className="nr-ribbon-stage" aria-hidden="true">
      <i />
      <i />
    </div>
  );
}

export function NoorLight({
  root,
  lightweight = false,
  cinematic = true,
}: {
  root: RefObject<HTMLElement | null>;
  lightweight?: boolean;
  cinematic?: boolean;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const [paused, setPaused] = useState(false);
  const motion = useRef(false);
  const update = useRef<() => void>(undefined);
  useEffect(() => {
    const host = root.current;
    const environment = layer.current;
    if (!host || !environment || typeof ResizeObserver === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let sections = Array.from(host.querySelectorAll<HTMLElement>(".nr-scene"));
    const stages = Array.from(
      host.querySelectorAll<HTMLElement>(".nr-ribbon-stage"),
    );
    const material = host.querySelector<HTMLElement>(".nr-awake-material");
    const hero = host.querySelector<HTMLImageElement>(".nr-hero-art img");
    let gallery = host.querySelector<HTMLElement>(".nr-gallery");
    let venue = host.querySelector<HTMLElement>(".nr-venue");
    let events = Array.from(host.querySelectorAll<HTMLElement>(".nr-event"));
    const canvas = document.createElement("canvas");
    const film =
      cinematic && !lightweight && noorFilmAllowed()
        ? createOpticalFilm(host, schedule)
        : undefined;
    let filmZones: { node: HTMLElement; top: number; bottom: number }[] = [];
    let currentFilm: HTMLElement | undefined;
    let formFocused = false;
    let ceremony = host.querySelector(".nr-rsvp");
    let renderer: ReturnType<typeof import("./optics").makeNoorGlass>;
    let atlas: HTMLCanvasElement | undefined;
    let frame = 0;
    let previousDraw = 0;
    let lastScroll = NaN;
    let drawnStage: HTMLElement | undefined;
    const lastApproach = new WeakMap<HTMLElement, number>();
    let stopped = false;
    const started = performance.now();
    let dormantAt: number | undefined;
    let pausedTime = 0;
    let heroSource = "";
    let needsMeasure = true;
    let mobile = false;
    const memory = (navigator as Navigator & { deviceMemory?: number })
      .deviceMemory;
    const preferLightweight =
      lightweight || (memory !== undefined && memory <= 2);
    let inView = true;
    let allowArt = false;
    let openingStage: HTMLElement | undefined;
    let farewellStage: HTMLElement | undefined;
    let activeStage: HTMLElement | undefined;
    let sizes = new Map<HTMLElement, [number, number]>();
    let scenes: Scene[] = [];
    let height = 0;
    let origin = 0;
    let x = 0;
    let y = 0;

    function measure() {
      origin = host!.getBoundingClientRect().top + window.scrollY;
      height = window.innerHeight;
      mobile = host!.clientWidth < 650;
      scenes = sections.map((node) => {
        const bounds = node.getBoundingClientRect();
        const top = bounds.top + window.scrollY - origin;
        return {
          top,
          bottom: top + bounds.height,
          atmosphere: sceneAtmosphere(node),
        };
      });
      [openingStage, farewellStage] = stages;
      sizes = new Map(
        [...stages, ...(material ? [material] : [])].map((node) => [
          node,
          [node.offsetWidth, node.offsetHeight],
        ]),
      );
      if (film) {
        filmZones = Array.from(
          host!.querySelectorAll<HTMLElement>("[data-optical-film]"),
        ).map((node) => {
          const area = node.parentElement!.getBoundingClientRect();
          const top = area.top + window.scrollY - origin;
          return { node, top, bottom: top + area.height };
        });
      }
      needsMeasure = false;
    }
    function paint(now: number) {
      frame = 0;
      if (
        stopped ||
        document.hidden ||
        !inView ||
        (!scenes.length && !needsMeasure) ||
        reduced.matches ||
        motion.current
      )
        return;
      const layoutChanged = needsMeasure;
      if (needsMeasure) measure();
      if (!scenes.length) return;
      const elapsed = Math.max(0, now - started - pausedTime);
      const scroll = window.scrollY - origin;
      const position = scroll + height * 0.56;
      const data = sampleLight(scenes, position, height);
      const end = scenes.at(-1)!;
      const bridge = easedRange(
        scroll + height * 0.71,
        scenes[0].bottom - height * 0.38,
        scenes[0].bottom + height * 0.39,
      );
      const previousConvergence = easedRange(
        position,
        end.top - height * 0.36,
        Math.min(end.bottom - height * 0.39, end.top + height * 0.75),
      );
      const ending = farewellProgress(scroll, end.top, end.bottom, height);
      const converge = cinematic ? ending.union : previousConvergence;
      if (layoutChanged || lastScroll !== scroll) {
        lastScroll = scroll;
        environment!.style.setProperty(
          "--nr-world",
          `rgb(${data.color.join(" ")})`,
        );
        environment!.style.setProperty("--nr-light", data.light.toFixed(3));
        environment!.style.setProperty("--nr-prism", data.prism.toFixed(3));
        environment!.style.setProperty("--nr-lattice", data.lattice.toFixed(3));
        environment!.style.setProperty(
          "--nr-direction",
          `${data.position.toFixed(1)}%`,
        );
        host!.style.setProperty("--nr-dawn-progress", bridge.toFixed(3));
        host!.style.setProperty("--nr-converge", converge.toFixed(3));
        if (cinematic) {
          host!.style.setProperty("--nr-union", ending.settled.toFixed(3));
          host!.style.setProperty("--nr-gold", ending.gold.toFixed(3));
          for (const [i, section] of sections.entries()) {
            const shape = scenes[i];
            const next = scenes[i + 1];
            const prev = scenes[i - 1];
            const min = Math.min(shape.top, prev?.bottom ?? shape.top);
            const max = Math.max(shape.bottom, next?.top ?? shape.bottom);
            if (scroll + height < min || scroll > max) continue;
            section.style.setProperty(
              "--nr-arrive",
              opticalOverlap(scroll, shape.top, height).toFixed(3),
            );
            section.style.setProperty(
              "--nr-depart",
              opticalOverlap(scroll, shape.bottom, height).toFixed(3),
            );
          }
        }
        for (const node of [gallery, venue, ...events]) {
          if (!node) continue;
          const scene = scenes[sections.indexOf(node)];
          if (!scene) continue;
          const parallax =
            limit(
              (position - scene.top + height * 0.34) /
                (scene.bottom - scene.top + height * 0.68),
            ) - 0.5;
          node.style.setProperty(
            "--nr-depth",
            `${(parallax * (mobile ? 32 : 67)).toFixed(1)}px`,
          );
          node.style.setProperty(
            "--nr-reveal",
            easedRange(
              position,
              scene.top - height * 0.32,
              scene.top + height * 0.24,
            ).toFixed(3),
          );
        }
      }
      if (film && allowArt && (layoutChanged || filmZones.length)) {
        // Default to one slot at the reading line. At the farewell, the live
        // animation owns the stage until the two forms finish converging.
        const selection = filmZones.find(({ node, top, bottom }) =>
          node.dataset.opticalFilm === "farewell"
            ? ending.settled > 0.96 && scroll + height > top && scroll < bottom
            : position >= top && position < bottom,
        );
        currentFilm = selection?.node;
        film.set(currentFilm, !quietFilm(), elapsed / 1000);
      }
      const opening = scroll < Math.min(scenes[0].bottom, height * 1.12);
      const farewell = scroll + height > end.top + height * 0.19;
      const heroOnFilm =
        opening &&
        film?.playingIn(currentFilm) &&
        currentFilm?.dataset.opticalFilm === "hero";
      host!.toggleAttribute("data-hero-film", Boolean(heroOnFilm));
      const stage =
        opening && !heroOnFilm
          ? openingStage
          : farewell && (!cinematic || ending.settled < 0.99)
            ? farewellStage
            : undefined;
      const heroReady = opening && Boolean(renderer && heroSource && material);
      const rim = easedRange(elapsed, 150, 1500);
      const openingProgress = Math.min(0.76, 0.22 + rim * 0.37 + bridge * 0.22);
      const alive = opening ? openingProgress : converge;
      if (stage && allowArt) {
        if (lastApproach.get(stage) !== alive) {
          stage.style.setProperty("--nr-approach", alive.toFixed(3));
          lastApproach.set(stage, alive);
        }
        const target = heroReady ? material! : stage;
        if (
          renderer &&
          (heroReady || atlas) &&
          now - previousDraw >= (heroReady && mobile ? 47 : 32) &&
          (opening || alive < 0.995 || activeStage !== stage || layoutChanged)
        ) {
          if (activeStage !== target) {
            activeStage?.removeAttribute("data-geometry");
            target.append(canvas);
            activeStage = target;
          }
          const [w, h] = sizes.get(target) ?? [0, 0];
          renderer.draw(
            elapsed / 1000,
            heroReady ? bridge : alive,
            !opening,
            x,
            y,
            w,
            h,
            heroReady,
            cinematic && !opening,
          );
          if (w && h) target.setAttribute("data-geometry", "");
          drawnStage = stage;
          previousDraw = now;
        }
      } else if (activeStage) {
        activeStage.removeAttribute("data-geometry");
        activeStage = undefined;
        canvas.remove();
      }
      if (
        allowArt &&
        stage &&
        ((drawnStage === stage && (opening || alive < 0.995)) ||
          (opening && rim < 1))
      )
        schedule();
    }
    function schedule() {
      if (!frame && !stopped) frame = requestAnimationFrame(paint);
    }
    function resize() {
      needsMeasure = true;
      schedule();
    }
    function pointer(event: PointerEvent) {
      if (!fine.matches || event.pointerType !== "mouse") return;
      x = (event.clientX / window.innerWidth) * 2 - 1;
      y = (event.clientY / window.innerHeight) * 2 - 1;
      environment!.style.setProperty(
        "--nr-pointer-x",
        `${(x * 13).toFixed(1)}px`,
      );
      environment!.style.setProperty(
        "--nr-pointer-y",
        `${(y * 9).toFixed(1)}px`,
      );
      schedule();
    }
    function resetPointer() {
      x = 0;
      y = 0;
      environment!.style.removeProperty("--nr-pointer-x");
      environment!.style.removeProperty("--nr-pointer-y");
      schedule();
    }
    function sync() {
      const staticView = motion.current || reduced.matches;
      host!.dataset.lighting = staticView
        ? "static"
        : renderer && (heroSource || atlas)
          ? "enhanced"
          : "lightweight";
      const dormant = document.hidden || !inView || staticView;
      const now = performance.now();
      if (dormant) dormantAt ??= now;
      else if (dormantAt !== undefined) {
        pausedTime += now - dormantAt;
        dormantAt = undefined;
      }
      host!.toggleAttribute("data-dormant", dormant);
      if (dormant) film?.set(currentFilm, false);
      if (action.current) action.current.hidden = reduced.matches;
      if (!staticView) schedule();
    }
    function syncHeroTexture() {
      if (
        !renderer ||
        !hero?.complete ||
        !hero.naturalWidth ||
        heroSource === hero.currentSrc
      )
        return;
      renderer.photographHero(hero);
      heroSource = hero.currentSrc;
      sync();
    }
    function activate() {
      if (stopped || reduced.matches || motion.current || allowArt) return;
      // The CSS atmosphere is already moving. Begin the optical pass as soon as
      // the hero has decoded, so loading it never competes with the initial art.
      if (!hero?.complete || !hero.naturalWidth) return;
      allowArt = true;
      host!.setAttribute("data-optical-assets", "");
      resize();
      if (preferLightweight) return;
      void import("./optics")
        .then(async ({ makeNoorGlass }) => {
          if (stopped || canvas.dataset.lost) return;
          renderer = makeNoorGlass(canvas);
          if (!renderer) return;
          syncHeroTexture();
          const images = plates.map((src) => {
            const image = new Image();
            image.src = src;
            return image;
          });
          await Promise.all(images.map((image) => image.decode()));
          if (stopped || !renderer) return;
          const strip = document.createElement("canvas");
          strip.width = images[0].width * 2;
          strip.height = images[0].height;
          const context = strip.getContext("2d");
          if (!context) return;
          images.forEach((image, i) =>
            context.drawImage(image, i * image.width, 0),
          );
          renderer.photograph(strip, true);
          atlas = strip;
          sync();
        })
        .catch(() => sync());
    }
    function readyHero() {
      syncHeroTexture();
      activate();
    }
    function quietFilm() {
      return (
        formFocused &&
        Boolean(ceremony && currentFilm?.parentElement?.contains(ceremony))
      );
    }
    function formFocus() {
      formFocused = Boolean(ceremony?.contains(document.activeElement));
      if (quietFilm()) film?.set(currentFilm, false);
      else schedule();
    }
    function refresh() {
      sync();
      activate();
    }
    function lost(event: Event) {
      event.preventDefault();
      canvas.dataset.lost = "true";
      activeStage?.removeAttribute("data-geometry");
      activeStage = undefined;
      renderer?.dispose();
      renderer = undefined;
      heroSource = "";
      drawnStage = undefined;
      canvas.remove();
      sync();
    }
    update.current = refresh;
    canvas.addEventListener("webglcontextlost", lost);
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    sections.forEach((section) => observer.observe(section));
    stages.forEach((stage) => observer.observe(stage));
    const structure = new MutationObserver((records) => {
      const touchesScene = (node: Node) =>
        node instanceof HTMLElement &&
        (node.matches(".nr-scene, .nr-ivory-band") ||
          Boolean(node.querySelector(".nr-scene")));
      if (
        !records.some(({ addedNodes, removedNodes }) =>
          [...addedNodes, ...removedNodes].some(touchesScene),
        )
      )
        return;
      sections.forEach((section) => observer.unobserve(section));
      sections = Array.from(host.querySelectorAll<HTMLElement>(".nr-scene"));
      gallery = host.querySelector<HTMLElement>(".nr-gallery");
      venue = host.querySelector<HTMLElement>(".nr-venue");
      events = Array.from(host.querySelectorAll<HTMLElement>(".nr-event"));
      ceremony = host.querySelector(".nr-rsvp");
      sections.forEach((section) => observer.observe(section));
      resize();
    });
    structure.observe(host, { childList: true, subtree: true });
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    visibility.observe(host);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", resize);
    host.addEventListener("pointermove", pointer, { passive: true });
    host.addEventListener("pointerleave", resetPointer);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", refresh);
    hero?.addEventListener("load", readyHero);
    host.addEventListener("focusin", formFocus);
    host.addEventListener("focusout", formFocus);
    sync();
    readyHero();
    return () => {
      stopped = true;
      hero?.removeEventListener("load", readyHero);
      host.removeEventListener("focusin", formFocus);
      host.removeEventListener("focusout", formFocus);
      film?.dispose();
      cancelAnimationFrame(frame);
      observer.disconnect();
      structure.disconnect();
      visibility.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resize);
      host.removeEventListener("pointermove", pointer);
      host.removeEventListener("pointerleave", resetPointer);
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", refresh);
      renderer?.dispose();
      canvas.remove();

      delete host.dataset.lighting;
      update.current = undefined;
    };
  }, [root, lightweight, cinematic]);

  return (
    <>
      <div className="nr-environment" aria-hidden="true">
        <div ref={layer} className="nr-world">
          <i />
          <i />
          <i />
        </div>
      </div>
      <button
        ref={action}
        hidden
        className="nr-motion-control"
        type="button"
        aria-pressed={paused}
        onClick={() => {
          motion.current = !paused;
          setPaused(!paused);
          update.current?.();
        }}
      >
        <span className="sr-only">Pause decorative motion</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {paused ? <path d="m9 5 11 7-11 7z" /> : <path d="M9 5v14m6-14v14" />}
        </svg>
      </button>
    </>
  );
}
