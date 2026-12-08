"use client";

import { useEffect, useRef, type ReactNode } from "react";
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

export function StorefrontExperience({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const dismiss = () => root.current?.removeAttribute("data-arrival");
    for (const event of dismissEvents)
      window.addEventListener(event, dismiss, { once: true, passive: true });
    return () => {
      for (const event of dismissEvents)
        window.removeEventListener(event, dismiss);
    };
  }, []);
  return (
    <div
      ref={root}
      suppressHydrationWarning
      className="yugma-v4 yv4-home"
      data-art="review"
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
          <p>Wedding invitations, reimagined</p>
          <i />
        </div>
      </div>
      {children}
    </div>
  );
}
