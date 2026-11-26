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
    const track = page.querySelector<HTMLElement>(".signature-track");
    const group = track?.firstElementChild as HTMLElement | null;
    let frame = 0,
      heroHeight = 1,
      period = 0,
      purposeTop = 0,
      collectionTop = 0;
    function measure() {
      heroHeight = hero?.offsetHeight || 1;
      purposeTop = purpose?.offsetTop || 0;
      collectionTop = collection?.offsetTop || 0;
      period = group?.offsetWidth || 0;
      schedule();
    }
    function paint() {
      frame = 0;
      const y = window.scrollY;
      const range = innerWidth <= 680 ? 20 : 48;
      const delta = (top: number) =>
        reduced.matches ? 0 : Math.max(-1, Math.min(1, (y - top) / heroHeight));
      hero?.style.setProperty("--drift", delta(0) * range + "px");
      purpose?.style.setProperty(
        "--drift",
        delta(purposeTop) * range * 0.5 + "px",
      );
      collection?.style.setProperty(
        "--drift",
        delta(collectionTop) * range + "px",
      );
      if (track)
        track.style.transform =
          "translateX(" +
          (period && !reduced.matches ? -((y * 0.72) % period) : 0) +
          "px)";
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function dismiss() {
      page?.removeAttribute("data-arrival");
    }
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries)
                if (entry.isIntersecting) {
                  entry.target.classList.add("in-view");
                  observer?.unobserve(entry.target);
                }
            },
            { threshold: 0.14 },
          )
        : null;
    page
      .querySelectorAll("[data-reveal]")
      .forEach((node) => observer?.observe(node));
    const sizes =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measure)
        : null;
    for (const el of [page, hero, purpose, collection, group])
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

export function SignatureMarquee() {
  return (
    <div className="signature">
      <div className="signature-ribbon" aria-hidden="true">
        <div className="signature-track">
          {Array.from({ length: 10 }, (_, index) => (
            <div className="signature-pair" key={index}>
              <BrandLogo decorative className="ribbon-word" />
              <BrandLogo decorative variant="emblem" className="ribbon-mark" />
            </div>
          ))}
        </div>
      </div>
      <p>Two lives. One journey.</p>
    </div>
  );
}
