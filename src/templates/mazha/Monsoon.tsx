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
    const formal = scroll.querySelector<HTMLElement>(".lake-formal")!;
    let dateBox: DOMRect | undefined;
    let ripples: { x: number; y: number; phase: number; radius: number }[] = [];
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
      waterStart = 0,
      scale = 1,
      heroTop = 0;
    function measure() {
      if (!el || !scroll || !ctx || !el.clientWidth) return;
      const bounds = scroll.getBoundingClientRect();
      if (!bounds.width) return;
      scale = width / bounds.width;
      const resolution = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(el.clientWidth * resolution);
      el.height = Math.round(el.clientHeight * resolution);
      // Keep the canvas pixel density independent of the preview's rendered scale.
      const pixels = el.width / width;
      height = el.height / pixels;
      ctx.setTransform(pixels, 0, 0, pixels, 0, 0);
      dateBox = scroll.querySelector(".lake-date")?.getBoundingClientRect();
      if (dateBox) {
        dateBox.x -= bounds.x;
        dateBox.y -= bounds.y;
      }
      heroTop = (hero.getBoundingClientRect().top - bounds.top) * scale - 491;
      waterStart = (formal.getBoundingClientRect().top - bounds.top) * scale;

      // Anchor the rings to the painting, leaving clear space for text and photos.
      const protectedAreas = Array.from(
        scroll.querySelectorAll(
          ".lake-copy, .lake-steps header, .lake-steps li > div, .river-art",
        ),
        (node) => node.getBoundingClientRect(),
      );
      ripples = [];
      for (let y = waterStart + 44; y < bounds.height * scale; y += 78) {
        const radius = 38 + Math.random() * 52;
        for (let attempt = 0; attempt < 4; attempt++) {
          const x = Math.random() * width;
          const blocked = protectedAreas.some(
            (rect) =>
              x + radius > (rect.left - bounds.left) * scale &&
              x - radius < (rect.right - bounds.left) * scale &&
              y + 32 > (rect.top - bounds.top) * scale &&
              y - 32 < (rect.bottom - bounds.top) * scale,
          );
          if (!blocked) {
            ripples.push({ x, y, radius, phase: Math.random() });
            break;
          }
        }
      }
      update();
    }
    function update() {
      if (!el || !scroll) return;
      offset =
        (el.getBoundingClientRect().top - scroll.getBoundingClientRect().top) *
        scale;
      cancelAnimationFrame(animation);
      if (reduced.matches || document.hidden || !visible) {
        ctx?.clearRect(0, 0, width, height);
        return;
      }
      animation = requestAnimationFrame(draw);
    }
    function draw(ms: number) {
      if (!ctx || !height) return;
      const t = ms * 0.001 * speed;
      ctx.clearRect(0, 0, width, height);
      const edge = waterStart - offset;
      if (edge > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, width, edge);
        ctx.clip();
        drawRain(ctx, t);
        ctx.restore();
      }
      if (edge < height) {
        ctx.strokeStyle = "#c2f5e5";
        ctx.fillStyle = "#e2fff9";
        for (const ring of ripples) {
          const y = ring.y - offset;
          if (y < -32 || y > height + 32) continue;
          const age = (t / 5.8 + ring.phase) % 1;
          if (age >= 0.38) continue;
          const progress = age / 0.38;
          // A small rebound, followed by two expanding, fading wave fronts.
          if (progress < 0.18) {
            const bounce = progress / 0.18;
            ctx.globalAlpha = 0.62 * (1 - bounce);
            ctx.beginPath();
            ctx.arc(
              ring.x,
              y - 54 * bounce * (1 - bounce),
              3.5,
              0,
              Math.PI * 2,
            );
            ctx.fill();
          }
          for (const delay of [0, 0.14]) {
            const f = progress - delay;
            if (f <= 0) continue;
            const radius = ring.radius * (1 - (1 - f) ** 2);
            ctx.globalAlpha = (delay ? 0.2 : 0.39) * (1 - progress) ** 1.5;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(ring.x, y, radius, radius * 0.28, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
      animation = requestAnimationFrame(draw);
    }
    function drawRain(ctx: CanvasRenderingContext2D, t: number) {
      const wind = 0.22 + 0.027 * Math.sin((t * Math.PI) / 4);
      ctx.lineCap = "round";
      for (const d of drops) {
        const y = (d.phase * (height + 120) + t * d.v) % (height + 120);
        const h = offset + y - heroTop;
        const x = (((d.x - y * wind + width * 4) % width) + width) % width;
        if (h > 780 && h < 1400 && x > 95 && x < 755 && h > canopy(x)) continue;
        const alpha = h < 620 ? 0.33 : 0.92;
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
      if (dateBox)
        ctx.clearRect(
          dateBox.x * scale,
          dateBox.y * scale - offset,
          dateBox.width * scale,
          dateBox.height * scale,
        );
    }
    const resize = new ResizeObserver(measure);
    resize.observe(scroll);
    resize.observe(el);
    resize.observe(hero);
    resize.observe(hero.parentElement!);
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
