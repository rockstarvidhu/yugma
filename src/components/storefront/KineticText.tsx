"use client";
import { useEffect, useRef, Fragment, type CSSProperties } from "react";

// One semantic sentence, with a separate visual rendering that never changes its line metrics.
export function KineticText({
  text,
  emphasis = [],
  delay = 0,
}: {
  text: string;
  emphasis?: string[];
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (
      !el ||
      !window.IntersectionObserver ||
      matchMedia("(prefers-reduced-motion:reduce)").matches
    )
      return;
    el.dataset.revealed = "pending";
    const chapter =
      el.closest(".home-hero,.home-purpose,.home-collection") || el;
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries.some(
            (e) =>
              e.isIntersecting &&
              e.intersectionRect.height >=
                0.48 * Math.min(e.boundingClientRect.height, innerHeight),
          )
        ) {
          el.dataset.revealed = "true";
          observer.disconnect();
        }
      },
      { threshold: Array.from({ length: 51 }, (_, i) => i / 50) },
    );
    observer.observe(chapter);
    return () => {
      observer.disconnect();
      delete el.dataset.revealed;
    };
  }, []);
  return (
    <span className="kinetic" ref={ref}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(" ").map((word, i) => (
          <Fragment key={i}>
            {i > 0 ? " " : ""}
            <span
              className="ink-word"
              style={{ "--word-delay": delay + i * 85 + "ms" } as CSSProperties}
            >
              {emphasis.includes(word) ? <em>{word}</em> : word}
            </span>
          </Fragment>
        ))}
      </span>
    </span>
  );
}
