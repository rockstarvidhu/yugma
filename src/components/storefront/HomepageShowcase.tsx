"use client";

import Image from "next/image";

import { memo, useContext, useEffect, useRef, useState } from "react";
import { HomeMotion } from "./StorefrontExperience";
import { HowItWorksVideo } from "./HowItWorksVideo";
import { TemplateCover as Cover } from "./TemplateCover";
import type { HeroDesign } from "./V4Hero";
import { V4Icon } from "./V4Icon";

const readingMs = 2900;
const slideMs = 1000;

type Card = Omit<HeroDesign, "href"> & { caption: string };

const TemplateCover = memo(Cover);

export function Signature({ cards }: { cards: Card[] }) {
  const { paused, toggle } = useContext(HomeMotion);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [hover, setHover] = useState(false);
  const [touching, setTouching] = useState(false);
  const [lastTouch, setLastTouch] = useState(0);
  const rail = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const count = cards.length;
  function move(delta: number) {
    setIndex((i) => (i + delta + count) % count);
  }
  useEffect(() => {
    const node = rail.current;
    if (
      !node ||
      paused ||
      touching ||
      busy ||
      hover ||
      count < 2 ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let timer: number | undefined;
    function sync() {
      window.clearTimeout(timer);
      if (!visible || document.hidden || reduce.matches) return;
      function advance() {
        setIndex((i) => (i + 1) % count);
        // Allow a full reading interval after the one-second slide.
        timer = window.setTimeout(advance, readingMs + slideMs);
      }
      const remaining = lastTouch ? lastTouch + 6000 - performance.now() : 0;
      timer = window.setTimeout(advance, Math.max(readingMs, remaining));
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.35;
        sync();
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", sync);
    };
  }, [paused, busy, hover, count, touching, lastTouch]);
  if (!count) return null;
  const active = cards[index];
  return (
    <div
      className="hp-reel"
      ref={rail}
      role="group"
      aria-label="Signature invitations"
      aria-roledescription="carousel"
      onFocus={(e) => setBusy(e.target.matches(":focus-visible"))}
      onTouchStart={() => {
        setBusy(false);
        setTouching(true);
      }}
      onTouchEnd={() => {
        setLastTouch(performance.now());
        setTouching(false);
      }}
      onTouchCancel={() => setTouching(false)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setBusy(false);
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setHover(true);
      }}
      onPointerLeave={() => setHover(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          move(e.key === "ArrowRight" ? 1 : -1);
          setBusy(true);
        }
      }}
    >
      <ul
        className="hp-arc"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touch.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchCancel={() => (touch.current = null)}
        onTouchEnd={(e) => {
          const t = e.changedTouches[0],
            start = touch.current;
          touch.current = null;
          if (!start) return;
          const dx = t.clientX - start.x;
          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(t.clientY - start.y))
            move(dx < 0 ? 1 : -1);
        }}
      >
        {cards.map(({ id, name, preview }, i) => {
          const raw = (i - index + count) % count;
          const d = raw > count / 2 ? raw - count : raw;
          return (
            <li key={id} data-slot={d}>
              <div className="hp-cover" aria-hidden="true">
                <TemplateCover
                  id={id}
                  preview={preview}
                  hero={id === "mazha" || id === "the-long-way"}
                  sizes="(max-width: 660px) 60vw, 24vw"
                />
              </div>
              {d !== 0 && (
                <button
                  type="button"
                  className="hp-select"
                  aria-label={"Centre " + name}
                  tabIndex={-1}
                  onClick={() => move(d)}
                />
              )}
            </li>
          );
        })}
      </ul>
      <div className="hp-reel-nav">
        <button aria-label="Previous invitation" onClick={() => move(-1)}>
          <V4Icon name="back" />
        </button>
        <div aria-live={busy || paused ? "polite" : "off"}>
          <div key={active.id} className="hp-caption">
            <h3>{active.name}</h3>
            <p>{active.caption}</p>
          </div>
        </div>
        <button
          className="hp-next"
          aria-label="Next invitation"
          onClick={() => move(1)}
        >
          <V4Icon name="arrow" />
        </button>
      </div>
      <button
        className="hp-spin"
        onClick={toggle}
        aria-label={paused ? "Resume homepage motion" : "Pause homepage motion"}
      >
        <V4Icon name={paused ? "play" : "pause"} size={16} />
      </button>
    </div>
  );
}

const steps = [
  [
    "Find the one",
    "Browse the collection and open a live demo to see how it feels.",
  ],
  [
    "Make it yours",
    "Add your names, favourite photographs and celebration details.",
  ],
  [
    "Let them know",
    "Publish your invitation and send the link to the people you love.",
  ],
];
const pictures = [
  "/all-of-us/4.webp",
  "/templates/entre-nous/mobile-hero.webp",
  "/under-the-same-sky/night.webp",
  "/the-long-way/web/nina-jai-hero.webp",
];
export function HomepageProcess() {
  const section = useRef<HTMLElement>(null);
  const [stage, setStage] = useState(0);
  const { paused } = useContext(HomeMotion);
  useEffect(() => {
    const node = section.current;
    if (!node || paused) return;
    function read() {
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const travel =
        rect.height - node.children[0].getBoundingClientRect().height;
      if (travel > 50 && rect.bottom > 0 && rect.top < window.innerHeight)
        setStage(
          Math.min(2, Math.max(0, Math.floor((-3 * rect.top) / travel))),
        );
    }
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [paused]);
  return (
    <section
      ref={section}
      className="hp-process"
      id="how-it-works"
      aria-labelledby="how-heading"
    >
      <div className="hp-walk">
        <div className="yv4-wrap hp-guide">
          <div className="hp-intro">
            <p className="yv4-eyebrow">How it works</p>
            <h2 id="how-heading">
              From your story to <em>their screens.</em>
            </h2>
            <p>
              Choose a design, add your little details and share your wedding
              with the people you love.
            </p>
          </div>
          <div className="hp-device" aria-hidden="true">
            <div className="hp-screen" data-current={stage === 0}>
              <strong>YUGMA</strong>
              <span>Wedding invitations</span>
              <div className="hp-samples">
                {pictures.map((src) => (
                  <Image
                    key={src}
                    src={src}
                    width={132}
                    height={181}
                    sizes="140px"
                    alt=""
                  />
                ))}
              </div>
              <em>All of Us</em>
            </div>
            <div className="hp-screen hp-edit" data-current={stage === 1}>
              <strong>YUGMA</strong>
              <span>Personalise</span>
              <div className="hp-polaroids">
                {[4, 1, 2].map((i) => (
                  <Image
                    key={i}
                    width={88}
                    height={116}
                    sizes="90px"
                    alt=""
                    src={"/all-of-us/" + i + ".webp"}
                  />
                ))}
              </div>
              <span>Couple’s names</span>
              <em>Devika &amp; Adil</em>
              <span>Wedding date</span>
              <em>18 December 2027</em>
            </div>
            <div className="hp-screen hp-sent" data-current={stage === 2}>
              <Image src={pictures[0]} fill sizes="310px" alt="" />
              <b>Invitation received</b>
              <span>You’re invited</span>
              <em>Devika &amp; Adil</em>
              <span>18 December 2027</span>
            </div>
          </div>
          <div className="hp-actions">
            <ol>
              {steps.map(([title, text], i) => (
                <li key={title} data-current={stage === i}>
                  <h3 aria-label={title}>
                    <button
                      data-title={title}
                      aria-label={title}
                      aria-pressed={stage === i}
                      onClick={() => {
                        const node = section.current;
                        if (!node) return;
                        const travel =
                          node.offsetHeight -
                          node.children[0].getBoundingClientRect().height;
                        if (travel > 50)
                          window.scrollBy({
                            top:
                              node.getBoundingClientRect().top +
                              (travel * (i + 0.5)) / 3,
                            behavior: "instant",
                          });
                        setStage(i);
                      }}
                    >
                      <small>0{i + 1}</small>
                      {title}
                    </button>
                  </h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
            <div className="hp-process-video">
              <HowItWorksVideo />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
