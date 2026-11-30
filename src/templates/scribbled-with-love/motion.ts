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
) {
  useEffect(() => {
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
        opening === undefined ? 0 : Math.min(1, (now - opening) / 650);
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
      const gutter = Math.min(56, Math.max(9, width * 0.03));
      const scenes = [...root.querySelectorAll<HTMLElement>(sceneSelector)];
      const hero = scenes.find(
        (section) => section.dataset.swlScene === "hero",
      );
      const firstRow = root
        .querySelector(".swl-itinerary li")
        ?.getBoundingClientRect();
      const eventLane = firstRow
        ? Math.max(7, firstRow.left - box.left - (narrow ? 9 : 28))
        : gutter;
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
      const anchors: (InkAnchor & { dot?: boolean })[] = [
        { point: lead.end, scrollY: 0 },
      ];
      function add(x: number, y: number, dot = false) {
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
        });
      }

      for (const scene of scenes) {
        const bounds = scene.getBoundingClientRect();
        const top = bounds.top - box.top;
        const bottom = bounds.bottom - box.top;
        const height = bounds.height;
        switch (scene.dataset.swlScene) {
          case "hero":
            add(gutter, top + height * 0.48);
            if (!narrow) add(width * 0.29, top + height * 0.87);
            add(narrow ? gutter * 0.76 : width * 0.41, bottom - 14);
            break;
          case "story":
            if (narrow) {
              add(gutter, top + height * 0.19);
              add(gutter * 0.72, top + height * 0.43);
              add(width * 0.15, top + height * 0.77);
              add(gutter, bottom - 12);
            } else {
              const spread = scene
                .querySelector(".swl-story-inner")
                ?.getBoundingClientRect();
              const center = spread
                ? spread.left - box.left + spread.width * 0.51
                : width * 0.5;
              add(center, top + 21);
              add(center + width * 0.06, top + height * 0.25);
              add(center - width * 0.035, top + height * 0.48);
              add(center + width * 0.035, top + height * 0.72);
              add(eventLane, bottom - 15);
            }
            break;
          case "events": {
            add(eventLane, top + 14);
            const rows = [
              ...scene.querySelectorAll<HTMLElement>("li[data-swl-reveal]"),
            ];
            for (const row of rows) {
              const rect = row.getBoundingClientRect();
              const centerY = rect.top - box.top + rect.height * 0.44;
              const lane = rect.left - box.left - (narrow ? 7 : 19);
              add(Math.max(gutter * 0.7, lane), centerY, true);
              add(
                Math.max(6, lane - (narrow ? 8 : 23)),
                rect.bottom - box.top + 4,
              );
            }
            add(gutter * 1.05, bottom - 11);
            break;
          }
          case "gallery": {
            const caption = scene
              .querySelector(".swl-gallery-inner > p")
              ?.getBoundingClientRect();
            const clearY = caption
              ? Math.max(top + height * 0.79, caption.bottom - box.top + 8)
              : top + height * 0.79;
            add(gutter * 0.75, top + height * 0.15);
            add(narrow ? width * 0.1 : width * 0.21, top + height * 0.51);
            add(narrow ? 6 : gutter, Math.min(bottom - 21, clearY));
            // Carry the sweep into the empty upper margin of the closing scene.
            add(width * 0.41, bottom + (narrow ? 9 : 22));
            add(width * 0.79, bottom + (narrow ? 29 : 67));
            add(width - gutter, bottom + (narrow ? 53 : 126));
            break;
          }
          case "closing": {
            const flower = scene
              .querySelector(".swl-flowers")
              ?.getBoundingClientRect();
            const y = Math.min(
              bottom - 14,
              flower ? flower.bottom - box.top - 4 : top + height * 0.8,
            );
            add(width - gutter, top + (y - top) * 0.53);
            add(
              flower
                ? flower.left - box.left + flower.width * 0.46
                : width * 0.75,
              y,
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
          const segment = inkCurve(from, next.point);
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

    function start() {
      if (disposed || opening !== undefined) return;
      opening = performance.now();
      if (!reduced && root && window.scrollY < 5)
        root.dataset.swlOpening = "playing";
      else if (root) root.dataset.swlOpening = "done";
      queuePaint();
    }

    function onScroll() {
      if (root && window.scrollY > 12 && root.dataset.swlOpening !== "done") {
        root.dataset.swlOpening = "done";
        start();
      }
      queuePaint();
    }

    function preferenceChanged(event: MediaQueryListEvent) {
      reduced = event.matches;
      if (reduced && root) {
        root.dataset.swlOpening = "done";
        for (const target of root.querySelectorAll<HTMLElement>(revealSelector))
          target.dataset.swlEntered = "";
      }
      queuePaint();
    }

    if (observer && !reduced) root.dataset.swlMotion = "ready";
    if (!reduced && window.scrollY < 5) root.dataset.swlOpening = "waiting";
    register();
    openingTimer = window.setTimeout(start, 360);
    void document.fonts?.ready.then(start, start);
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
  }, [rootRef, inkRef]);
}
