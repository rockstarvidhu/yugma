"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import "./storefront-arrival.css";

// The published V3 arrival script (cdc236b) runs before the hero can paint.
const arrivalScript = `try {
  if (!sessionStorage.getItem("yugma-arrival") && !location.hash && !scrollY &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      performance.getEntriesByType("navigation")[0]?.type !== "back_forward") {
    document.currentScript.parentElement.dataset.arrival = "play";
  }
  sessionStorage.setItem("yugma-arrival", "seen");
} catch {}`;

const dismissEvents = ["pointerdown", "keydown", "scroll", "pagehide"] as const;

export const HomeMotion = createContext({ paused: false, toggle: () => {} });

export function HomepageMotionToggle() {
  const { paused, toggle } = useContext(HomeMotion);
  return (
    <button type="button" className="hp-motion-toggle" onClick={toggle}>
      {paused ? "Resume motion" : "Pause motion"}
    </button>
  );
}

export function StorefrontExperience({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const dismiss = () => root.current?.removeAttribute("data-arrival");
    for (const event of dismissEvents)
      window.addEventListener(event, dismiss, { once: true, passive: true });
    return () => {
      for (const event of dismissEvents)
        window.removeEventListener(event, dismiss);
    };
  }, []);
  useEffect(() => {
    const home = root.current;
    if (!home) return;
    const scenes = [...home.querySelectorAll<HTMLElement>("[data-home-scene]")];
    const visible = new Set<Element>();
    function sync() {
      for (const scene of scenes) {
        scene.toggleAttribute(
          "data-idle",
          document.hidden || !visible.has(scene),
        );
        if (!document.hidden && visible.has(scene)) scene.dataset.entered = "";
      }
    }
    const observer =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.isIntersecting) visible.add(entry.target);
                else visible.delete(entry.target);
              }
              sync();
            },
            { threshold: 0.12 },
          )
        : undefined;
    for (const scene of scenes) observer?.observe(scene);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return (
    <div
      ref={root}
      suppressHydrationWarning
      className="yugma-v4 yv4-home"
      data-art="review"
      data-motion-paused={paused || undefined}
    >
      <script dangerouslySetInnerHTML={{ __html: arrivalScript }} />
      <div
        className="home-arrival forest-arrival"
        aria-hidden="true"
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget)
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
          <p>The joy of letting them know.</p>
          <i />
        </div>
      </div>
      <HomeMotion.Provider
        value={{ paused, toggle: () => setPaused((value) => !value) }}
      >
        {children}
      </HomeMotion.Provider>
    </div>
  );
}
