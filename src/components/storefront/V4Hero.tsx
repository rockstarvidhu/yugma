"use client";

import { BrowseLink as Link } from "./BrowseLink";
import { TemplateCover as Cover } from "./TemplateCover";
import { memo, useRef, useState, type CSSProperties } from "react";
import { CookieBanner } from "./AnalyticsChoice";
import { V4Icon } from "./V4Icon";

export type HeroDesign = {
  id: string;
  name: string;
  href: string;
  preview: { src: string; width: number; height: number };
};

const TemplateCover = memo(Cover);

export function V4Hero({ designs }: { designs: HeroDesign[] }) {
  const [selected, setSelected] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const count = designs.length;

  function step(delta: number) {
    if (count) setSelected((index) => (index + delta + count) % count);
  }

  return (
    <section
      className="yv4-hero"
      id="home"
      data-home-scene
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
          <p>Artful, immersive and unmistakably yours.</p>
          <div className="yv4-hero-actions">
            <Link
              className="yv4-button yv4-button--ivory"
              href="/templates"
              prefetch={true}
            >
              Explore Templates <V4Icon name="external" size={16} />
            </Link>
            <a className="yv4-how-link" href="#how-it-works">
              <span>
                <V4Icon name="arrow" size={15} />
              </span>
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
              const touch = event.touches[0];
              touchStart.current = touch
                ? { x: touch.clientX, y: touch.clientY }
                : null;
            }}
            onTouchEnd={(event) => {
              const start = touchStart.current;
              const touch = event.changedTouches[0];
              if (start && touch) {
                const horizontal = touch.clientX - start.x;
                const vertical = touch.clientY - start.y;
                if (
                  Math.abs(horizontal) > 48 &&
                  Math.abs(horizontal) > Math.abs(vertical)
                )
                  step(horizontal > 0 ? -1 : 1);
              }
              touchStart.current = null;
            }}
            onTouchCancel={() => {
              touchStart.current = null;
            }}
          >
            {designs.map((design, index) => {
              const offset = (index - selected + count) % count;
              return (
                <Link
                  prefetch={offset === 0}
                  className="yv4-hero-card"
                  data-design={design.id}
                  data-place={
                    offset === 0 ? "center" : offset === 1 ? "right" : "left"
                  }
                  key={design.href}
                  href={design.href}
                  aria-label={`${offset ? "Show" : "Explore"} ${design.name}${design.id === "mazha" ? " മഴ" : ""}`}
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
                  <TemplateCover
                    id={design.id}
                    preview={design.preview}
                    sizes="(max-width: 740px) 54vw, 26vw"
                    hero
                    priority={index === 0}
                  />
                </Link>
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
        <CookieBanner />
      </div>
    </section>
  );
}
