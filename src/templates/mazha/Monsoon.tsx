"use client";
import { useEffect, useRef } from "react";
import { drawRipples, placeRipples } from "./ripples";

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
    let dateBox: DOMRect | undefined;
    let ripples: ReturnType<typeof placeRipples> = [];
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
      const vista = hero.getBoundingClientRect();
      heroTop = (vista.top - bounds.top) * scale - 491;
      waterStart = (vista.bottom - bounds.top) * scale;

      const protectedAreas = Array.from(
        scroll.querySelectorAll(
          ".lake-copy > :not(dialog), .lake-steps header, .lake-steps li > div, .river-art",
        ),
        (node) => {
          const rect = node.getBoundingClientRect();
          // The ceremony illustrations have transparent borders.
          const inset = node.matches(".river-art") ? rect.width * 0.1 : 0;
          return {
            left: (rect.left - bounds.left + inset) * scale,
            right: (rect.right - bounds.left - inset) * scale,
            top: (rect.top - bounds.top) * scale,
            bottom: (rect.bottom - bounds.top) * scale,
          };
        },
      );
      // Reserve the central artwork in the painted backgrounds, which has
      // no DOM box of its own. The calendar and night scene scale with height.
      for (const scene of scroll.querySelectorAll(
        ".lake-count, .lake-reply, .lake-end, .lake-venue, .lake-story",
      )) {
        const rect = scene.getBoundingClientRect();
        const top = (rect.top - bounds.top) * scale;
        const bottom = (rect.bottom - bounds.top) * scale;
        const h = bottom - top;
        if (scene.matches(".lake-count")) {
          protectedAreas.push({
            left: 58,
            right: width - 58,
            top: top + h * 0.16,
            bottom: bottom - h * 0.14,
          });
        } else if (scene.matches(".lake-venue")) {
          protectedAreas.push({
            left: 190,
            right: width - 190,
            top: bottom - 490,
            bottom,
          });
        } else if (scene.matches(".lake-story")) {
          protectedAreas.push({
            left: 230,
            right: width - 230,
            top,
            bottom: top + h * 0.19,
          });
        } else {
          protectedAreas.push({
            left: 170,
            right: width - 170,
            top: top + h * 0.54,
            bottom,
          });
        }
      }
      // Place the first impact in the channel between the painted lilies.
      ripples = placeRipples(
        waterStart + 65,
        bounds.height * scale,
        protectedAreas,
      );
      ripples.unshift({ x: 412, y: waterStart - 41, radius: 66, phase: 0.64 });
      update();
    }
    function update() {
      if (!el || !scroll) return;
      offset =
        (el.getBoundingClientRect().top - scroll.getBoundingClientRect().top) *
        scale;
      if (reduced.matches || document.hidden || !visible) {
        cancelAnimationFrame(animation);
        animation = 0;
        ctx?.clearRect(0, 0, width, height);
        return;
      }
      if (!animation) animation = requestAnimationFrame(draw);
    }
    function draw(ms: number) {
      animation = 0;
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
      if (edge < height + 130) {
        drawRipples(ctx, ripples, ms / 1000, offset, height);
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
        ctx.globalAlpha =
          d.a *
          alpha *
          Math.min(1, Math.max(0, (waterStart - offset - y) / 240));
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
