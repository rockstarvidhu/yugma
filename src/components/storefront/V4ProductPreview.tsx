"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { StorefrontTemplate } from "@/templates/storefront-listing";

type Scene = { src: string; label: string; video?: string };
const photographs: Record<string, Scene[]> = {
  mazha: [
    { src: "/invitations/mazha/mehendi.webp", label: "Mehendi illustration" },
    {
      src: "/invitations/mazha/wedding-nilavilakku-kasavu.webp",
      label: "Wedding ceremony illustration",
    },
    {
      src: "/invitations/mazha/canoe-jasmine.webp",
      label: "Jasmine canoe farewell",
    },
  ],
  "scribbled-with-love": [
    {
      src: "/invitations/scribbled-with-love/v3.1/photos/gallery-01-portrait.webp",
      label: "Fictional portrait from the gallery",
    },
    {
      src: "/invitations/scribbled-with-love/v3.1/photos/gallery-02-travel.webp",
      label: "Fictional travel photograph",
    },
  ],
  noor: [
    {
      src: "/templates/noor/films/hero-mobile.webp",
      label: "Noor opening film",
      video: "/templates/noor/films/hero-mobile.mp4",
    },
    { src: "/templates/noor/hero-compact.webp", label: "Champagne light" },
  ],
  "vow-in-velvet": [
    {
      src: "/templates/vow-in-velvet/photobooth.webp",
      label: "Photobooth scene",
    },
    {
      src: "/templates/vow-in-velvet/photography/foreheads.webp",
      label: "Couple portrait",
    },
  ],
  "the-terrace": [
    {
      src: "/templates/the-terrace/opening-poster.webp",
      label: "Opening film",
      video: "/templates/the-terrace/opening.mp4",
    },
    {
      src: "/templates/the-terrace/kochi-portrait.webp",
      label: "Couple portrait",
    },
  ],
  "temple-vows": [
    {
      src: "/templates/temple-vows/moments-jasmine.webp",
      label: "Jasmine photograph",
    },
    {
      src: "/templates/temple-vows/moments-courtyard.webp",
      label: "Courtyard photograph",
    },
  ],
};

export function V4ProductPreview({
  id,
  preview,
}: {
  id: string;
  preview: StorefrontTemplate["preview"];
}) {
  const scenes = [
    { src: preview.src, label: "Invitation cover" },
    ...(photographs[id] ?? []),
  ];
  const [active, setActive] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const scene = scenes[active];
  useEffect(() => {
    const node = video.current;
    if (!node) return;
    const pause = () => {
      if (document.hidden) node.pause();
    };
    const observer =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) node.pause();
          })
        : undefined;
    observer?.observe(node);
    document.addEventListener("visibilitychange", pause);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", pause);
    };
  }, [active]);

  return (
    <div className="yv4-product-visual">
      <figure
        className="yv4-product-phone"
        style={{ viewTransitionName: "invitation-" + id }}
      >
        {scene.video ? (
          <video
            ref={video}
            muted
            playsInline
            controls
            preload="none"
            poster={scene.src}
            src={scene.video}
            aria-label={scene.label}
          />
        ) : (
          <Image
            src={scene.src}
            alt={active === 0 ? preview.alt : scene.label}
            fill
            sizes="(max-width: 680px) 74vw, 340px"
            priority={active === 0}
          />
        )}
        <span className="yv4-preview-mark">YUGMA · DEMO</span>
      </figure>
      {scenes.length > 1 && (
        <div
          className="yv4-product-thumbs"
          aria-label="Invitation scenes"
          role="group"
        >
          {scenes.map(({ src, label }, index) => (
            <button
              type="button"
              key={src}
              aria-label={label}
              aria-pressed={active === index}
              onClick={() => setActive(index)}
            >
              <Image src={src} alt="" fill sizes="64px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
