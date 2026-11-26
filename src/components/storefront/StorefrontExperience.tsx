"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";

// Run while parsing the initial HTML, before the hero can paint. Without JS the overlay is absent.
const arrivalScript = `try {
  if (!sessionStorage.getItem("yugma-arrival") && !location.hash && !scrollY &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      performance.getEntriesByType("navigation")[0]?.type !== "back_forward") {
    document.currentScript.parentElement.dataset.arrival = "play";
  }
  sessionStorage.setItem("yugma-arrival", "seen");
} catch {}`;

export function StorefrontExperience({
  children,
  review,
}: {
  children: ReactNode;
  review: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const page = root.current;
    if (!page || !window.matchMedia) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const hero = page.querySelector<HTMLElement>(".home-hero");
    const purpose = page.querySelector<HTMLElement>(".home-purpose");
    const collection = page.querySelector<HTMLElement>(".home-collection");
    const scene = page.querySelector<HTMLElement>(".chapter-sequence");
    if (!scene || !hero || !purpose || !collection) return;
    let frame = 0,
      first = 0,
      second = 0,
      third = 0;
    function measure() {
      if (!scene || !hero || !purpose || !collection) return;
      first = scene.getBoundingClientRect().top + scrollY;
      second = first + purpose.offsetTop;
      third = first + collection.offsetTop;
      schedule();
    }
    function fraction(y: number, start: number, end: number) {
      const t = Math.max(
        0,
        Math.min(1, ((y - start) / Math.max(1, end - start) - 0.2) / 0.62),
      );
      return t * t * (3 - 2 * t);
    }
    function paint() {
      frame = 0;
      if (!scene) return;
      const y = scrollY;
      scene.toggleAttribute("data-motion", !reduced.matches);
      scene.style.setProperty("--a", String(fraction(y, first, second)));
      scene.style.setProperty("--b", String(fraction(y, second, third)));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function dismiss() {
      page?.removeAttribute("data-arrival");
    }
    let gardenVisible = false;
    function ambient() {
      scene?.toggleAttribute(
        "data-ambient",
        gardenVisible && !document.hidden && !reduced.matches,
      );
    }
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            gardenVisible = entry.isIntersecting;
            ambient();
          });
    if (collection) observer?.observe(collection);
    document.addEventListener("visibilitychange", ambient);
    reduced.addEventListener("change", ambient);
    const sizes =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measure)
        : null;
    for (const el of [page, hero, purpose, collection])
      if (el) sizes?.observe(el);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    for (const type of ["pointerdown", "keydown", "scroll", "pagehide"])
      window.addEventListener(type, dismiss, { once: true, passive: true });
    reduced.addEventListener("change", schedule);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      sizes?.disconnect();
      reduced.removeEventListener("change", ambient);
      document.removeEventListener("visibilitychange", ambient);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      for (const type of ["pointerdown", "keydown", "scroll", "pagehide"])
        window.removeEventListener(type, dismiss);
      reduced.removeEventListener("change", schedule);
    };
  }, []);
  return (
    <div
      ref={root}
      suppressHydrationWarning
      className="yugma-brand home-editorial"
      data-art={review ? "review" : "brand"}
    >
      <script dangerouslySetInnerHTML={{ __html: arrivalScript }} />
      <div
        className="home-arrival forest-arrival"
        aria-hidden="true"
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget)
            root.current?.removeAttribute("data-arrival");
        }}
      >
        <div>
          <BrandLogo
            variant="emblem"
            tone="sand"
            decorative
            className="arrival-emblem"
          />
          <BrandLogo tone="sand" decorative className="arrival-name" />
          <p>Wedding invitations, reimagined</p>
          <i />
        </div>
      </div>
      <a className="home-skip" href="#home">
        Skip to content
      </a>
      {children}
    </div>
  );
}
