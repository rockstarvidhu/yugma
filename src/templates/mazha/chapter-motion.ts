"use client";

import { useEffect, type RefObject } from "react";

export function useChapterMotion(
  open: boolean,
  root: RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    const parent = root.current;
    if (!open || !parent || !("IntersectionObserver" in window)) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const layered = new Set<HTMLElement>();
    let frame = 0;
    function paint() {
      frame = 0;
      const positions = [...layered].map((section) => ({
        section,
        offset: Math.max(
          -38,
          Math.min(
            38,
            (section.getBoundingClientRect().top - innerHeight * 0.32) * 0.077,
          ),
        ),
      }));
      for (const { section, offset } of positions)
        section.style.setProperty(
          "--mazha-drift",
          `${reduced.matches ? 0 : offset}px`,
        );
    }
    function request() {
      if (!frame && layered.size && !document.hidden)
        frame = requestAnimationFrame(paint);
    }
    const visibility = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const section = entry.target as HTMLElement;
        section.toggleAttribute("data-visible", entry.isIntersecting);
        if (!entry.isIntersecting) layered.delete(section);
        else if (section.hasAttribute("data-mazha-layered"))
          layered.add(section);
      }
      request();
    });
    // Run the entrances once, just ahead of the viewport. The final HTML is
    // the default if motion is unavailable or the observer never runs.
    const entrances = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-revealed", "");
          entrances.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px 5% 0px" },
    );
    parent
      .querySelectorAll("[data-mazha-motion]")
      .forEach((section) => visibility.observe(section));
    parent
      .querySelectorAll("[data-mazha-reveal]")
      .forEach((item) => entrances.observe(item));

    function onVisibility() {
      parent?.toggleAttribute("data-paused", document.hidden);
      if (!document.hidden) request();
    }
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    reduced.addEventListener("change", request);
    onVisibility();
    return () => {
      visibility.disconnect();
      entrances.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      reduced.removeEventListener("change", request);
    };
  }, [open, root]);
}
