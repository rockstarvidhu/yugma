"use client";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function CrossingRibbons() {
  const stage = useRef<HTMLElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const node = stage.current;
    if (!node || !window.IntersectionObserver) return;
    const tracks = Array.from(
      node.querySelectorAll<HTMLElement>(".signature-track"),
    );
    const unit = tracks[0].firstElementChild as HTMLElement;
    const reduced = matchMedia("(prefers-reduced-motion:reduce)");
    let period = 0,
      position = 0,
      lastTime = 0,
      lastY = scrollY,
      speed = 35,
      frame = 0,
      visible = false;
    function measure() {
      const next = parseFloat(getComputedStyle(unit).width);
      if (next > 0) {
        position = period ? (position / period) * next : 0;
        period = next;
      }
      lastY = scrollY;
      draw();
    }
    function draw() {
      tracks[0].style.transform = `translate3d(${-position}px,0,0)`;
      tracks[1].style.transform = `translate3d(${position - period}px,0,0)`;
    }
    function tick(time: number) {
      const dt = lastTime ? Math.min(0.064, (time - lastTime) / 1000) : 0;
      const y = scrollY,
        velocity = dt ? Math.abs(y - lastY) / dt : 0;
      const target = 35 + Math.min(130, velocity * 0.16);
      speed +=
        (target - speed) * (1 - Math.exp(-dt * (target > speed ? 7 : 3)));
      if (period) position = (position + speed * dt) % period;
      draw();
      lastTime = time;
      lastY = y;
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      lastTime = 0;
      lastY = scrollY;
      speed = 35;
      if (
        visible &&
        !document.hidden &&
        !reduced.matches &&
        node?.dataset.paused !== "true"
      )
        frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    const resize = new ResizeObserver(measure);
    const changes = new MutationObserver(sync);
    changes.observe(node, {
      attributes: true,
      attributeFilter: ["data-paused"],
    });
    observer.observe(node);
    resize.observe(unit);
    measure();
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      changes.disconnect();
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, []);
  return (
    <section
      className="signature"
      ref={stage}
      data-paused={paused}
      aria-label="YUGMA brand ribbons"
    >
      {(["forest", "ivory"] as const).map((tone) => (
        <div
          className={"signature-ribbon ribbon-" + tone}
          key={tone}
          aria-hidden="true"
        >
          <div className="signature-track">
            {Array.from({ length: 10 }, (_, i) => (
              <div className="signature-pair" key={i}>
                <BrandLogo
                  tone={tone === "forest" ? "sand" : "forest"}
                  decorative
                  className="ribbon-word"
                />
                <BrandLogo
                  tone={tone === "forest" ? "sand" : "forest"}
                  variant="emblem"
                  decorative
                  className="ribbon-mark"
                />
              </div>
            ))}
          </div>
        </div>
      ))}
      <button
        type="button"
        className="ribbon-control"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Play ribbons" : "Pause ribbons"}
      </button>
    </section>
  );
}
