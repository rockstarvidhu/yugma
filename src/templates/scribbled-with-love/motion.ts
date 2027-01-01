"use client";

import { useEffect, type RefObject } from "react";
import {
  heroHeart,
  inkCurve,
  inkDistanceAt,
  type InkAnchor,
} from "./ink-geometry";

const sceneSelector = "[data-swl-scene]";
const revealSelector = "[data-swl-reveal]";
const ease = (progress: number) => 1 - (1 - progress) ** 3;

export function useScribbledMotion(
  rootRef: RefObject<HTMLElement | null>,
  inkRef: RefObject<SVGSVGElement | null>,
  skipOpening = false,
  waitingForGuest = false,
) {
  useEffect(() => {
    if (waitingForGuest) return;
    const root = rootRef.current;
    const svg = inkRef.current;
    const path = svg?.querySelector("path");
    const dots = svg?.querySelector("g");
    if (
      !root ||
      !svg ||
      !path ||
      !dots ||
      typeof ResizeObserver === "undefined"
    )
      return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = preference.matches;
    let measureFrame = 0;
    let paintFrame = 0;
    let opening: number | undefined;
    let openingTimer = 0;
    let settledTimer = 0;
    let disposed = false;
    let total = 0;
    let openingLength = 0;
    let stops: { scrollY: number; distance: number }[] = [];
    let dotStops: { node: SVGCircleElement; distance: number }[] = [];
    const lengthProbe = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "path",
    );

    function queuePaint() {
      if (!paintFrame) paintFrame = requestAnimationFrame(paint);
    }

    function paint(now: number) {
      paintFrame = 0;
      if (!total || !path || !svg) return;
      const heroProgress =
        opening === undefined ? 0 : Math.min(1, (now - opening) / 500);
      const scroll = window.scrollY;
      // Keep the initial stroke under the opening timeline until the guest scrolls.
      const distance = reduced
        ? total
        : Math.max(
            openingLength * ease(heroProgress),
            scroll > 4 ? inkDistanceAt(scroll, stops) : 0,
          );
      path.style.strokeDashoffset = String(Math.max(0, total - distance));
      svg.dataset.inkProgress = (distance / total).toFixed(4);
      for (const { node, distance: marker } of dotStops) {
        const radius = Math.min(
          3.1,
          Math.max(0, ((distance - marker + 8) / 8) * 3.1),
        );
        node.setAttribute("r", String(radius));
      }
      if (!reduced && opening !== undefined && heroProgress < 1) queuePaint();
    }

    function measure() {
      measureFrame = 0;
      if (!root || !svg || !path || !dots) return;
      const box = root.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const width = box.width;
      const rootTop = box.top + window.scrollY;
      const viewportHeight = window.innerHeight;
      const narrow = width < 650;
      const scenes = [...root.querySelectorAll<HTMLElement>(sceneSelector)];
      const hero = scenes.find(
        (section) => section.dataset.swlScene === "hero",
      );
      const heart = hero
        ?.querySelector(".swl-hero-heart")
        ?.getBoundingClientRect();
      if (!heart?.width) return;
      const heartSize = Math.min(
        heart.width,
        heart.height * 0.8,
        narrow ? 99 : 126,
      );
      const lead = heroHeart(
        Math.max(4, heart.left - box.left),
        heart.top - box.top + 9,
        heartSize,
      );
      const anchors: (InkAnchor & { dot?: boolean; loop?: number })[] = [
        { point: lead.end, scrollY: 0 },
      ];
      function add(x: number, y: number, dot = false, loop = 0) {
        const previous = anchors[anchors.length - 1];
        if (y < previous.point[1] + 1) return;
        const point = [Math.min(width - 5, Math.max(5, x)), y] as const;
        anchors.push({
          point,
          scrollY: Math.max(
            previous.scrollY + 1,
            rootTop + y - viewportHeight * 0.71,
          ),
          dot,
          loop,
        });
      }

      for (const scene of scenes) {
        const bounds = scene.getBoundingClientRect();
        const top = bounds.top - box.top;
        const bottom = bounds.bottom - box.top;
        const height = bounds.height;
        switch (scene.dataset.swlScene) {
          case "hero": {
            const portrait = scene
              .querySelector(".swl-portrait")!
              .getBoundingClientRect();
            add(
              portrait.left - box.left + portrait.width * 0.1,
              portrait.top - box.top + portrait.height * 0.3,
            );
            add(
              portrait.left - box.left + portrait.width * 0.04,
              portrait.top - box.top + portrait.height * 0.81,
            );
            add(
              narrow ? width * 0.14 : width * 0.36,
              bottom - (narrow ? 95 : 74),
            );
            const couple = root
              .querySelector(".yg-meet")
              ?.getBoundingClientRect();
            if (couple) {
              // Lead the illustration along the paper margin beside the family lines.
              add(width * 0.055, couple.top - box.top + 24);
              add(width * 0.055, couple.bottom - box.top - 30);
            }
            break;
          }
          case "story": {
            const photos = [...scene.querySelectorAll("figure")]
              .map((el) => el.getBoundingClientRect())
              .sort((a, b) => a.top - b.top);
            add(width * (narrow ? 0.54 : 0.55), top + 24);
            if (photos.length) {
              for (const rect of photos)
                add(
                  rect.left - box.left + rect.width * 0.46,
                  rect.top - box.top + rect.height * 0.49,
                );
            } else {
              add(width * (narrow ? 0.84 : 0.73), top + height * 0.41);
              add(width * (narrow ? 0.22 : 0.32), top + height * 0.82);
            }
            const camera = scene
              .querySelector(".swl-camera")!
              .getBoundingClientRect();
            add(
              camera.left - box.left + camera.width * 0.46,
              camera.bottom - box.top - 8,
            );
            break;
          }
          case "events": {
            const heading = scene.querySelector("h2")!.getBoundingClientRect();
            add(
              Math.max(10, heading.left - box.left - 17),
              heading.top - box.top - 10,
            );
            const rows = scene.querySelectorAll(".swl-event-art");
            for (const [index, art] of [...rows].entries()) {
              const rect = art.getBoundingClientRect(),
                left = rect.left - box.left,
                y = rect.top - box.top;
              add(left + rect.width * (index % 2 ? 0.4 : 0.48), y - 18);
              add(
                left + rect.width * (index % 2 ? 0.85 : 0.19),
                y + rect.height * 0.22,
              );
              add(
                left + rect.width * (index % 2 ? 0.19 : 0.85),
                y + rect.height * 0.77,
                true,
              );
            }
            add(width * 0.48, bottom - 12);
            break;
          }
          case "gallery": {
            const photos = [...scene.querySelectorAll("figure")]
              .map((el) => el.getBoundingClientRect())
              .sort(
                (a, b) => a.top + a.height * 0.55 - b.top - b.height * 0.55,
              );
            for (const rect of photos)
              add(
                rect.left - box.left + rect.width * 0.42,
                rect.top - box.top + rect.height * 0.55,
              );
            add(width * 0.72, bottom - 20, false, 16);
            break;
          }
          case "closing": {
            const env = scene
              .querySelector(".swl-envelope")!
              .getBoundingClientRect();
            add(
              env.left - box.left + env.width * 0.15,
              env.top - box.top + env.height * 0.21,
            );
            add(
              env.left - box.left + env.width * 0.54,
              env.top - box.top + env.height * 0.69,
            );
            break;
          }
        }
      }
      try {
        let d = lead.path;
        lengthProbe.setAttribute("d", d);
        openingLength = lengthProbe.getTotalLength();
        let distance = openingLength;
        stops = [{ scrollY: 0, distance }];
        dots.replaceChildren();
        dotStops = [];
        for (let i = 1; i < anchors.length; i++) {
          const from = anchors[i - 1].point;
          const next = anchors[i];
          const segment = inkCurve(
            from,
            next.point,
            next.loop,
            anchors[i - 2]?.point,
            anchors[i + 1]?.point,
            !!anchors[i - 1].loop,
          );
          d += segment;
          lengthProbe.setAttribute("d", `M${from[0]} ${from[1]}${segment}`);
          distance += lengthProbe.getTotalLength();
          stops.push({ scrollY: next.scrollY, distance });
          if (next.dot) {
            const node = document.createElementNS(
              "http://www.w3.org/2000/svg",
              "circle",
            );
            node.setAttribute("cx", String(next.point[0]));
            node.setAttribute("cy", String(next.point[1]));
            dots.append(node);
            dotStops.push({ node, distance });
          }
        }
        // Reserve paper around live type even when a long name wraps or a map opens.
        const holes = [
          ...root.querySelectorAll(
            "h1,h2,h3,.yg-partners dt,.yg-partners dd,.swl-story-inner > p,.swl-gallery-inner > p,.swl-hero .swl-meta,.swl-annotation,.swl-announcement,.swl-way[open],.swl-response",
          ),
        ]
          .filter((el) => !el.classList.contains("swl-visually-hidden"))
          .flatMap((el) => {
            // Block boxes span a whole column. Clip only the lines the guest reads.
            const range = document.createRange();
            range.selectNodeContents(el);
            const rects = el.matches(".swl-response,.swl-way")
              ? [el.getBoundingClientRect()]
              : [range.getBoundingClientRect()];
            return rects.map((rect) => {
              return `M${rect.left - box.left - 3} ${rect.top - box.top - 3}h${rect.width + 6}v${rect.height + 6}h${-rect.width - 6}z`;
            });
          });
        svg
          .querySelector("clipPath path")
          ?.setAttribute(
            "d",
            `M0 0h${width}v${box.height}h${-width}z ${holes.join(" ")}`,
          );
        path.setAttribute("d", d);
        total = path.getTotalLength();
        const ratio = distance ? total / distance : 1;
        const accessibleScroll = Math.max(
          1,
          document.documentElement.scrollHeight - viewportHeight,
        );
        const scrollScale = Math.min(
          1,
          accessibleScroll / stops[stops.length - 1].scrollY,
        );
        stops.forEach((stop) => {
          stop.distance *= ratio;
          stop.scrollY *= scrollScale;
        });
        dotStops.forEach((stop) => {
          stop.distance *= ratio;
        });
        openingLength *= ratio;
        svg.setAttribute("viewBox", `0 0 ${width} ${box.height}`);
        path.style.strokeDasharray = `${total} ${total}`;
        paint(performance.now());
        root.dataset.swlInk = "ready";
      } catch {
        delete root.dataset.swlInk;
      }
    }

    function queueMeasure() {
      if (!measureFrame) measureFrame = requestAnimationFrame(measure);
    }

    const seen = new WeakSet<Element>();
    const observer =
      typeof IntersectionObserver === "undefined"
        ? undefined
        : new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                (entry.target as HTMLElement).dataset.swlEntered = "";
                observer?.unobserve(entry.target);
              }
            },
            { rootMargin: "0px 0px -16% 0px" },
          );

    function register() {
      const position = window.innerHeight * 0.84;
      for (const target of root!.querySelectorAll<HTMLElement>(
        revealSelector,
      )) {
        if (seen.has(target)) continue;
        seen.add(target);
        // Deep links and restored history must show items above the viewport.
        if (reduced || target.getBoundingClientRect().bottom < 0) {
          target.dataset.swlEntered = "";
        } else if (target.getBoundingClientRect().top < position && !opening) {
          target.dataset.swlEntered = "";
        } else observer?.observe(target);
      }
      queueMeasure();
    }

    function settle() {
      if (disposed) return;
      root!.dataset.swlOpening = "done";
      // A skipped opening still leaves the complete decorative heart.
      opening = performance.now() - 500;
      queuePaint();
    }

    function start() {
      if (disposed || opening !== undefined) return;
      window.clearTimeout(openingTimer);
      if (reduced || skipOpening || document.hidden || window.scrollY >= 5) {
        settle();
        return;
      }
      opening = performance.now();
      root!.dataset.swlOpening = "playing";
      settledTimer = window.setTimeout(settle, 3200);
      queuePaint();
    }

    function onScroll() {
      if (root && window.scrollY > 12 && root.dataset.swlOpening !== "done")
        settle();
      queuePaint();
    }

    function onVisibility() {
      if (document.hidden && root?.dataset.swlOpening !== "done") settle();
    }

    function preferenceChanged(event: MediaQueryListEvent) {
      reduced = event.matches;
      if (reduced && root) {
        settle();
        for (const target of root.querySelectorAll<HTMLElement>(revealSelector))
          target.dataset.swlEntered = "";
      }
      queuePaint();
    }

    if (observer && !reduced) root.dataset.swlMotion = "ready";
    const artwork = [
      ...root.querySelectorAll<HTMLImageElement>(".swl-portrait-layers img"),
    ];
    if (
      !skipOpening &&
      !reduced &&
      !document.hidden &&
      window.scrollY < 5 &&
      artwork.length
    ) {
      root.dataset.swlOpening = "waiting";
      openingTimer = window.setTimeout(settle, 950);
      void Promise.all(
        artwork.map((image) =>
          typeof image.decode === "function"
            ? image.decode()
            : Promise.reject(),
        ),
      ).then(start, settle);
    } else settle();
    register();
    document.addEventListener("visibilitychange", onVisibility);
    document.fonts?.addEventListener("loadingdone", queueMeasure);
    const resize = new ResizeObserver(queueMeasure);
    resize.observe(root);
    if (root.parentElement) resize.observe(root.parentElement);
    const mutations = new MutationObserver((records) => {
      if (records.some(({ target }) => target !== svg && !svg.contains(target)))
        register();
    });
    mutations.observe(root, { childList: true, subtree: true });
    window.addEventListener("resize", queueMeasure);
    window.addEventListener("scroll", onScroll, { passive: true });
    preference.addEventListener("change", preferenceChanged);
    return () => {
      disposed = true;
      window.clearTimeout(openingTimer);
      window.clearTimeout(settledTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(measureFrame);
      cancelAnimationFrame(paintFrame);
      observer?.disconnect();
      resize.disconnect();
      mutations.disconnect();
      document.fonts?.removeEventListener("loadingdone", queueMeasure);
      window.removeEventListener("resize", queueMeasure);
      window.removeEventListener("scroll", onScroll);
      preference.removeEventListener("change", preferenceChanged);
      delete root.dataset.swlMotion;
      delete root.dataset.swlOpening;
      delete root.dataset.swlInk;
    };
  }, [rootRef, inkRef, skipOpening, waitingForGuest]);
}
