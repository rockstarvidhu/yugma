"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { V4Icon } from "./V4Icon";

export type HeroDesign = {
  name: string;
  href: string;
  preview: { src: string; width: number; height: number };
};

export function V4Hero({ designs }: { designs: HeroDesign[] }) {
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLElement>(null);
  const touchStart = useRef<number | null>(null);
  const count = designs.length;

  useEffect(() => {
    const node = root.current;
    if (!node || typeof IntersectionObserver !== "function") return;
    let visible = true;
    const sync = () =>
      node.toggleAttribute("data-idle", document.hidden || !visible);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(node);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  function step(delta: number) {
    if (count) setSelected((index) => (index + delta + count) % count);
  }

  return (
    <section
      className="yv4-hero"
      id="home"
      ref={root}
      data-paused={paused ? "" : undefined}
      data-selection={selected}
    >
      <div className="yv4-atmosphere" aria-hidden="true" />
      <div className="yv4-wrap yv4-hero-inner">
        <div className="yv4-hero-copy">
          <p className="yv4-eyebrow">Digital wedding invitations</p>
          <h1 aria-label="Every love story deserves its own world.">
            <span aria-hidden="true">
              {["Every love story", "deserves its own", "world."].map(
                (line, lineIndex) => (
                  <span className="yv4-hero-line" key={line}>
                    {line.split(" ").map((word, index) => (
                      <span
                        className="yv4-hero-word"
                        key={word}
                        style={
                          { "--word": lineIndex * 3 + index } as CSSProperties
                        }
                      >
                        {lineIndex === 2 ? <em>{word}</em> : word}{" "}
                      </span>
                    ))}
                  </span>
                ),
              )}
            </span>
          </h1>
          <p>
            Immersive wedding invitations that feel personal, cinematic and
            unmistakably yours.
          </p>
          <div className="yv4-hero-actions">
            <a className="yv4-button yv4-button--ivory" href="#templates">
              Explore Templates <V4Icon name="external" size={16} />
            </a>
            <a className="yv4-how-link" href="#how-it-works">
              <span>
                <V4Icon name="play" size={15} />
              </span>{" "}
              See How It Works
            </a>
          </div>
        </div>
        {count > 0 && (
          <div
            className="yv4-hero-stage"
            role="group"
            aria-label="Featured invitations"
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                event.preventDefault();
                step(event.key === "ArrowLeft" ? -1 : 1);
              }
            }}
            onTouchStart={(event) => {
              touchStart.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              const delta =
                (event.changedTouches[0]?.clientX ?? 0) -
                (touchStart.current ?? 0);
              if (touchStart.current !== null && Math.abs(delta) > 48)
                step(delta > 0 ? -1 : 1);
              touchStart.current = null;
            }}
          >
            {designs.map((design, index) => {
              const offset = (index - selected + count) % count;
              return (
                <a
                  className="yv4-hero-card"
                  data-place={
                    offset === 0 ? "center" : offset === 1 ? "right" : "left"
                  }
                  key={design.href}
                  href={design.href}
                  aria-label={`${offset ? "Show" : "Explore"} ${design.name}`}
                  onClick={(event) => {
                    if (
                      offset &&
                      !event.metaKey &&
                      !event.ctrlKey &&
                      !event.shiftKey &&
                      !event.altKey
                    ) {
                      event.preventDefault();
                      setSelected(index);
                    }
                  }}
                >
                  <Image
                    {...design.preview}
                    alt=""
                    sizes="(max-width: 680px) 48vw, (max-width: 1050px) 26vw, 23vw"
                    loading={index === 0 ? "eager" : "lazy"}
                    fetchPriority={index === 0 ? "high" : "auto"}
                  />
                </a>
              );
            })}
          </div>
        )}
        <div className="yv4-hero-progress">
          <span aria-live="polite">
            <span className="sr-only">
              {designs[selected]?.name ?? "Featured"} ·{" "}
            </span>
            {String(selected + 1).padStart(2, "0")} /{" "}
            {String(count).padStart(2, "0")}
          </span>
          <div>
            {designs.map((design, index) => (
              <button
                key={design.href}
                type="button"
                aria-label={`Show ${design.name}`}
                aria-pressed={index === selected}
                onClick={() => setSelected(index)}
              />
            ))}
          </div>
        </div>
        <div className="yv4-hero-controls">
          <button
            type="button"
            className="yv4-round yv4-motion"
            aria-label={paused ? "Resume atmosphere" : "Pause atmosphere"}
            onClick={() => setPaused(!paused)}
          >
            <V4Icon name={paused ? "play" : "pause"} size={17} />
          </button>
          {count > 1 && (
            <>
              <button
                type="button"
                className="yv4-round"
                aria-label="Previous invitation"
                onClick={() => step(-1)}
              >
                <V4Icon name="back" />
              </button>
              <button
                type="button"
                className="yv4-round"
                aria-label="Next invitation"
                onClick={() => step(1)}
              >
                <V4Icon name="arrow" />
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
