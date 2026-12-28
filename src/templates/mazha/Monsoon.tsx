"use client";
import { useEffect, useRef } from "react";

// Positions use the original 941px wide painting as the coordinate system.
const width = 941;
const speed = 0.8;
function canopy(x: number) {
  const u = (x - 440) / 352;
  return 787 + 220 * u * u - 38 * u;
}
export function Monsoon() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const scroll = el?.parentElement;
    if (!el || !scroll || !window.ResizeObserver || !window.matchMedia) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const hero = scroll.querySelector<HTMLElement>(".lake-vista")!;
    const finale = scroll.querySelector<HTMLElement>(".lake-reply,.lake-end")!;
    const drops = Array.from({ length: 820 }, (_, i) => {
      const layer = i % 3;
      const v = [910, 1490, 2180][layer] * (0.74 + Math.random() * 0.57);
      return {
        x: Math.random() * width,
        phase: Math.random(),
        v,
        length: v * (0.017 + Math.random() * 0.014),
        w: [1.5, 2.4, 3.4][layer],
        a: 0.4 + Math.random() * 0.54,
      };
    });
    const hits = Array.from({ length: 122 }, (_, i) => {
      const roof = i < 46;
      const x = roof ? 115 + Math.random() * 625 : Math.random() * width;
      return {
        x,
        y: roof ? canopy(x) : 1430 + Math.random() * 380,
        roof,
        phase: Math.random(),
      };
    });
    let animation = 0,
      visible = true,
      offset = 0,
      height = 0,
      landing = 0,
      night = 0,
      scale = 1,
      heroTop = 0;
    function measure() {
      if (!el || !scroll || !ctx || !el.clientWidth) return;
      scale = width / el.clientWidth;
      const resolution = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(el.clientWidth * resolution);
      el.height = Math.round(el.clientHeight * resolution);
      height = el.clientHeight * scale;
      ctx.setTransform(resolution / scale, 0, 0, resolution / scale, 0, 0);
      heroTop =
        (hero.getBoundingClientRect().top -
          scroll.getBoundingClientRect().top) *
          scale -
        491;
      landing =
        (scroll.querySelector<HTMLElement>(".lake-story,.lake-count")
          ?.offsetTop ?? finale.offsetTop) * scale;
      night = finale.offsetTop * scale;
      update();
    }
    function update() {
      if (!el || !scroll) return;
      offset =
        (el.getBoundingClientRect().top - scroll.getBoundingClientRect().top) *
        scale;
      cancelAnimationFrame(animation);
      if (
        reduced.matches ||
        document.hidden ||
        !visible ||
        (offset >= landing && offset + height <= night)
      ) {
        ctx?.clearRect(0, 0, width, height);
        return;
      }
      animation = requestAnimationFrame(draw);
    }
    function draw(ms: number) {
      if (!ctx || !height) return;
      const t = ms * 0.001 * speed;
      const wind = 0.22 + 0.027 * Math.sin((t * Math.PI) / 4);
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = "round";
      for (const d of drops) {
        const y = (d.phase * (height + 120) + t * d.v) % (height + 120);
        const world = offset + y;
        const end = world >= night;
        if (world >= landing && !end) continue;
        const h = world - heroTop;
        const x = (((d.x - y * wind + width * 4) % width) + width) % width;
        if (h > 780 && h < 1400 && x > 95 && x < 755 && h > canopy(x)) continue;
        const alpha = end
          ? 0.26
          : h < 620
            ? 0.33
            : h < 1672
              ? 0.92
              : x > 120 && x < 820
                ? 0.15
                : 0.56;
        ctx.globalAlpha = d.a * alpha;
        ctx.strokeStyle = h < 615 ? "#146c5e" : "#edfff9";
        ctx.lineWidth = d.w;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + d.length * wind * 0.48, y - d.length * 0.48);
        ctx.stroke();
        ctx.globalAlpha *= 0.48;
        ctx.lineWidth = d.w * 0.68;
        ctx.beginPath();
        ctx.moveTo(x + d.length * wind * 0.48, y - d.length * 0.48);
        ctx.lineTo(x + d.length * wind, y - d.length);
        ctx.stroke();
      }
      ctx.strokeStyle = "#e2fff9";
      for (const hit of hits) {
        const y = hit.y + heroTop - offset;
        if (y < 0 || y > height) continue;
        const f = (t + hit.phase) % 1;
        if (hit.roof) {
          if (f > 0.22) continue;
          ctx.globalAlpha = 1 - f / 0.22;
          ctx.lineWidth = 3;
          for (const sign of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(hit.x + sign * f * 52, y - 12 * Math.sin(f * 13));
            ctx.lineTo(hit.x + sign * f * 60, y - 14 * Math.sin(f * 13));
            ctx.stroke();
          }
        } else {
          ctx.globalAlpha = 0.63 * (1 - f) ** 2;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(hit.x, y, 3 + 40 * f, 1 + 9 * f, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      animation = requestAnimationFrame(draw);
    }
    const resize = new ResizeObserver(measure);
    resize.observe(scroll);
    resize.observe(el);
    resize.observe(hero);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(el);
    window.addEventListener("scroll", update, true);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    measure();
    return () => {
      cancelAnimationFrame(animation);
      resize.disconnect();
      observer.disconnect();
      window.removeEventListener("scroll", update, true);
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
    };
  }, []);
  return <canvas aria-hidden="true" className="lake-rain" ref={canvas} />;
}
