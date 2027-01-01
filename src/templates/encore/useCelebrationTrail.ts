import { useEffect, useRef } from "react";
import type { WeddingEvent } from "@/lib/invitation-schema";

// Studio may render inside a different window. Track the visible page there,
// keeping scroll-driven updates out of React and the media player.
export function useCelebrationTrail(opened: boolean, events: WeddingEvent[]) {
  const trail = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const list = trail.current;
    const view = list?.ownerDocument.defaultView;
    if (!opened || !list || !view?.matchMedia || !view.requestAnimationFrame)
      return;
    const motion = view.matchMedia("(prefers-reduced-motion: reduce)");
    const items = Array.from(list.children);
    let frame = 0;
    let active = -1;
    function paint() {
      frame = 0;
      if (!list || !view || motion.matches) return;
      const bounds = list.getBoundingClientRect();
      const progress = Math.min(
        bounds.height,
        Math.max(0, view.innerHeight * 0.56 - bounds.top),
      );
      let next = -1;
      for (const [i, item] of items.entries()) {
        const rect = item.getBoundingClientRect();
        if (progress > 0 && rect.top + rect.height / 2 <= bounds.top + progress)
          next = i;
      }
      list.style.setProperty("--path", String(progress / (bounds.height || 1)));
      if (active !== next) {
        items[active]?.removeAttribute("data-lit");
        items[next]?.setAttribute("data-lit", "");
        active = next;
      }
    }
    function queue() {
      if (!frame && view && !motion.matches)
        frame = view.requestAnimationFrame(paint);
    }
    function reset() {
      list?.style.removeProperty("--path");
      items[active]?.removeAttribute("data-lit");
      active = -1;
      queue();
    }
    const observer = view.ResizeObserver && new view.ResizeObserver(queue);
    observer?.observe(list);
    view.addEventListener("scroll", queue, { capture: true, passive: true });
    view.addEventListener("resize", queue);
    motion.addEventListener?.("change", reset);
    queue();
    return () => {
      observer?.disconnect();
      view.removeEventListener("scroll", queue, true);
      view.removeEventListener("resize", queue);
      motion.removeEventListener?.("change", reset);
      view.cancelAnimationFrame(frame);
      list.style.removeProperty("--path");
      items[active]?.removeAttribute("data-lit");
    };
  }, [opened, events]);
  return trail;
}
